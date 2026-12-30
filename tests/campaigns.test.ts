/**
 * Invitations, owner activation, campaign categories and tenant separation.
 * Needs a running server and the same throwaway local database (see docs/NGO.md).
 */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "../src/db/schema";
import { CAMPAIGN_KINDS } from "../src/lib/campaigns";
import { authorizeOwner, issueInvitation } from "../src/lib/invitation-service";
import { hashPassword } from "../src/lib/password";
import { toInputValue } from "../src/lib/time";

const BASE = process.env.TEST_BASE_URL ?? "http://127.0.0.1:3000";
const dbUrl = new URL(process.env.DATABASE_URL ?? "postgres://unset/unset");
if (!["127.0.0.1", "localhost"].includes(dbUrl.hostname) || !/test|check/.test(dbUrl.pathname)) throw new Error("Refusing to run outside a throwaway local database.");

const { users, invitations, ngoMemberships, auditLogs } = schema;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema });
const run = Date.now().toString(36);
const mail = (name: string) => `camp-${name}-${run}@example.com`;
const PASSWORD = "first-pass-4200";
let ip = 1;

class Client {
  cookie = "";
  ip = `10.8.${Math.floor(ip / 250)}.${(ip++ % 250) + 1}`;
  async call(method: string, path: string, body?: unknown) {
    const res = await fetch(new URL(path, BASE), {
      method, redirect: "manual",
      headers: { cookie: this.cookie, "x-forwarded-for": this.ip, ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const cookie = res.headers.getSetCookie().find((c) => c.startsWith("ecocare_session="));
    if (cookie) this.cookie = cookie.split(";")[0];
    const text = (await res.text()).replaceAll("<!-- -->", ""); // React separates pieces of text with these
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let data: any = null;
    try { data = JSON.parse(text); } catch {}
    return { status: res.status, data, text, headers: res.headers };
  }
  login = (email: string, password = PASSWORD, portal = "standard") => this.call("POST", "/api/auth/login", { email, password, portal });
}

const admin = new Client(), visitor = new Client();
let ngoA = "", ngoB = "", slugA = "", campaignA = "", hash = "";
const ngoBody = (name: string, extra = {}) => ({ name: `${name} ${run}`, summary: "Fictional organisation for automated checks.", city: `City ${run}`, website: "", ...extra });
const at = (hours: number) => toInputValue(new Date(Date.now() + hours * 3_600_000));
const campaign = (ngoId: string, extra = {}) => ({
  ngoId, kind: "blood_donation", status: "published", title: `Camp ${run}`, description: "Fictional campaign for automated checks.", venue: "Test hall", address: "12 Test Street",
  city: `City ${run}`, mapUrl: "https://maps.google.com/", accepts: "Bring photo ID", startsAt: at(24), endsAt: at(28), ...extra,
});
const tokenOf = (link: string) => new URL(link).searchParams.get("token")!;
const addUser = async (name: string, role: "volunteer" | "super_admin" = "volunteer") => (await db.insert(users).values({ name, email: mail(name), passwordHash: hash, role }).returning())[0];
const account = async (email: string) => (await db.select().from(users).where(eq(users.email, email)))[0];
const accept = (client: Client, token: string, extra = {}) => client.call("POST", "/api/invitations/accept", { token, ...extra });

before(async () => {
  hash = await hashPassword(PASSWORD);
  await addUser("admin", "super_admin");
  assert.equal((await admin.login(mail("admin"), PASSWORD, "admin")).status, 200);
});
after(() => pool.end());

test("an NGO can wait for approval, then be approved by an admin", async () => {
  const made = await admin.call("POST", "/api/ngos", ngoBody("Pending", { status: "pending" }));
  assert.equal(made.status, 201, made.text);
  const { id, slug } = made.data.ngo;
  assert.equal((await visitor.call("GET", `/ngos/${slug}`)).status, 404);
  assert.equal((await visitor.call("PATCH", `/api/ngos/${id}`, { status: "active" })).status, 401);
  assert.equal((await admin.call("PATCH", `/api/ngos/${id}`, { status: "active" })).status, 200);
  assert.equal((await visitor.call("GET", `/ngos/${slug}`)).status, 200);
  assert.ok(await db.$count(auditLogs, and(eq(auditLogs.entityId, id), eq(auditLogs.action, "approve"))));
});

test("a manager without an account sets one up through a single-use link", async () => {
  const email = mail("new");
  const made = await admin.call("POST", "/api/ngos", ngoBody("Alpha", { managerEmail: email.toUpperCase() }));
  assert.equal(made.status, 201, made.text);
  assert.equal(made.headers.get("cache-control"), "no-store");
  ngoA = made.data.ngo.id; slugA = made.data.ngo.slug;
  const token = tokenOf(made.data.link);

  const [row] = await db.select().from(invitations).where(eq(invitations.email, email));
  assert.ok(!JSON.stringify(row).includes(token), "the token itself is not stored");
  const hours = (row.expiresAt.getTime() - Date.now()) / 3_600_000;
  assert.ok(hours > 71 && hours <= 72, `expires in ${hours} hours`);
  assert.equal(await account(email), undefined, "no account exists before the link is used");

  const page = await visitor.call("GET", `/invitation?token=${token}`);
  assert.match(page.text, /Choose a password/);
  assert.match(page.text, /<meta name="referrer" content="no-referrer"/);
  assert.match((await admin.call("GET", "/admin/ngos")).text, /1 invited/);

  const person = new Client();
  assert.equal((await accept(person, token)).status, 422, "name and password are needed");
  assert.equal((await accept(person, token, { name: "New Manager", password: "short" })).status, 422);
  const both = await Promise.all([1, 2].map(() => accept(person, token, { name: "New Manager", password: PASSWORD })));
  assert.deepEqual(both.map((r) => r.status).sort(), [200, 410], "two clicks create one account");
  assert.equal((await account(email)).role, "volunteer", "NGO access never raises the site role");
  assert.equal((await person.call("GET", `/ngo/${ngoA}`)).status, 200);
  assert.equal((await person.call("GET", "/admin/ngos")).status, 307);
  assert.equal((await accept(new Client(), token, { name: "Someone", password: PASSWORD })).status, 410);
  assert.match((await visitor.call("GET", `/invitation?token=${token}`)).text, /already been used/);
});

test("an existing account gets access at once and keeps its password", async () => {
  const user = await addUser("existing");
  const made = await admin.call("POST", "/api/ngos", ngoBody("Beta", { managerEmail: user.email }));
  assert.equal(made.status, 201, made.text);
  assert.equal(made.data.link, undefined);
  ngoB = made.data.ngo.id;
  assert.equal((await account(user.email)).passwordHash, user.passwordHash);
  const person = new Client();
  assert.equal((await person.login(user.email)).status, 200);
  assert.equal((await person.call("GET", `/ngo/${ngoB}`)).status, 200);
});

test("a link never resets a password, and only works for the invited account", async () => {
  const email = mail("late");
  const { data } = await admin.call("POST", `/api/ngos/${ngoA}/members`, { email, isActive: true });
  const token = tokenOf(data.link);
  const user = await addUser("late"); // registers after being invited
  assert.equal((await accept(new Client(), token, { name: "Thief", password: "stolen-pass-1" })).status, 409);
  assert.match((await visitor.call("GET", `/invitation?token=${token}`)).text, /Sign in to accept/);
  const other = new Client(); await other.login(mail("existing"));
  assert.equal((await accept(other, token)).status, 409);
  assert.match((await other.call("GET", `/invitation?token=${token}`)).text, /Sign out and continue/);
  const person = new Client(); await person.login(email);
  assert.equal((await accept(person, token, { name: "Renamed", password: "changed-pass-9" })).status, 200);
  const now = await account(email);
  assert.equal(now.passwordHash, user.passwordHash);
  assert.equal(now.name, user.name);
  assert.equal((await person.call("GET", `/ngo/${ngoA}`)).status, 200);
});

test("expired, replaced and cancelled links stop working", async () => {
  const details = { name: "Late Person", password: PASSWORD };
  const invite = async (name: string) => tokenOf((await admin.call("POST", `/api/ngos/${ngoA}/members`, { email: mail(name), isActive: true })).data.link);
  const expired = await db.transaction((tx) => issueInvitation(tx, { purpose: "ngo_manager", ngoId: ngoA, email: mail("expired"), hours: -1 }));
  assert.equal((await accept(new Client(), expired.token, details)).status, 410);
  const first = await invite("twice"), second = await invite("twice");
  assert.equal((await accept(new Client(), first, details)).status, 410);
  assert.equal((await accept(new Client(), second, details)).status, 200);

  const cancelled = await invite("cancelled");
  const [row] = await db.select().from(invitations).where(eq(invitations.email, mail("cancelled")));
  const manager = new Client(); await manager.login(mail("new"));
  assert.equal((await manager.call("DELETE", `/api/ngos/${ngoA}/invitations/${row.id}`)).status, 403);
  assert.equal((await admin.call("DELETE", `/api/ngos/${ngoB}/invitations/${row.id}`)).status, 404);
  assert.equal((await admin.call("DELETE", `/api/ngos/${ngoA}/invitations/${row.id}`)).status, 200);
  assert.equal((await accept(new Client(), cancelled, details)).status, 410);
  assert.equal((await accept(new Client(), "a".repeat(43), details)).status, 404);
});

test("the owner is activated only through their own link", async () => {
  const email = mail("owner");
  const result = await authorizeOwner(db, email);
  assert.equal(result.status, "invited");
  if (result.status !== "invited") return;
  const claim = await visitor.call("POST", "/api/auth/register", { name: "Impostor", email, phone: "9876543210", password: PASSWORD });
  assert.ok(claim.status >= 400, "public sign-up cannot claim the owner's address");
  assert.equal(await account(email), undefined);

  const owner = new Client();
  const done = await accept(owner, result.token, { name: "Owner", password: PASSWORD });
  assert.equal(done.status, 200, done.text);
  assert.equal(done.data.redirectTo, "/admin");
  assert.equal((await account(email)).role, "super_admin");
  assert.equal((await owner.call("GET", "/admin")).status, 200);
  assert.equal((await authorizeOwner(db, email)).status, "already");
});

test("an existing account is promoted by exact email without touching its password", async () => {
  const user = await addUser("promote"), similar = await addUser("promote.x");
  assert.equal((await authorizeOwner(db, user.email)).status, "promoted");
  const now = await account(user.email);
  assert.equal(now.role, "super_admin");
  assert.equal(now.passwordHash, user.passwordHash);
  assert.equal((await account(similar.email)).role, "volunteer");
});

test("every category can be published and filtered; drafts stay private", async () => {
  const manager = new Client(); await manager.login(mail("new"));
  for (const kind of CAMPAIGN_KINDS) {
    const made = await manager.call("POST", "/api/ngo-programmes", campaign(ngoA, { kind, title: `${kind} ${run}` }));
    assert.equal(made.status, 201, `${kind}: ${made.text}`);
    if (kind === "blood_donation") campaignA = made.data.programme.id;
    const list = await visitor.call("GET", `/campaigns?kind=${kind}&q=${run}`);
    assert.ok(list.text.includes(`${kind} ${run}`), `${kind} is listed`);
    if (kind !== "other") assert.ok(!list.text.includes(`other ${run}`));
  }
  assert.equal(CAMPAIGN_KINDS.length, 12);
  assert.equal((await manager.call("POST", "/api/ngo-programmes", campaign(ngoA, { kind: "made_up" }))).status, 422);
  assert.equal((await manager.call("POST", "/api/ngo-programmes", campaign(ngoA, { mapUrl: "javascript:alert(1)" }))).status, 422);

  const draft = await manager.call("POST", "/api/ngo-programmes", campaign(ngoA, { status: "draft", title: `Secret ${run}` }));
  assert.equal((await visitor.call("GET", `/campaigns/${draft.data.programme.id}`)).status, 404);
  assert.ok(!(await visitor.call("GET", `/campaigns?q=${run}`)).text.includes(`Secret ${run}`));
});

test("the public page shows the address, map, guidance and updates", async () => {
  const manager = new Client(); await manager.login(mail("new"));
  assert.equal((await manager.call("POST", `/api/ngo-programmes/${campaignA}/updates`, { text: `Doors are open ${run}` })).status, 201);
  const page = await visitor.call("GET", `/campaigns/${campaignA}`);
  assert.equal(page.status, 200);
  for (const text of ["12 Test Street", "https://maps.google.com/", "Bring photo ID", "Who can donate and what to bring", `Doors are open ${run}`]) assert.ok(page.text.includes(text), text);
  assert.ok((await visitor.call("GET", `/campaigns?city=${encodeURIComponent(`City ${run}`)}`)).text.includes(`blood_donation ${run}`));
  assert.ok(!(await visitor.call("GET", "/campaigns?city=Nowhere")).text.includes(`blood_donation ${run}`));
  for (const path of ["/campaigns", "/campaigns?when=past", "/campaigns?kind=nonsense&city=a&city=b", "/competitions", "/donation-drives", "/organisation/login"]) assert.equal((await visitor.call("GET", path)).status, 200, path);
  assert.equal((await visitor.call("GET", `/competitions/${campaignA}`)).status, 404, "old addresses still check the category");
  assert.match((await visitor.call("GET", "/ngos")).text, /<b[^>]*>12<\/b> open/);
});

test("one organisation cannot read or change another", async () => {
  const beta = new Client(); await beta.login(mail("existing"));
  const [mine] = await db.select().from(invitations).where(eq(invitations.ngoId, ngoA));
  const tries: [string, string, unknown?][] = [
    ["POST", "/api/ngo-programmes", campaign(ngoA)],
    ["PATCH", `/api/ngo-programmes/${campaignA}`, { status: "cancelled" }],
    ["POST", `/api/ngo-programmes/${campaignA}/updates`, { text: "Not allowed" }],
    ["POST", `/api/ngo-programmes/${campaignA}/certificates`, { email: mail("new"), participated: true }],
    ["PATCH", `/api/ngos/${ngoA}`, { name: "Taken over" }],
    ["POST", `/api/ngos/${ngoA}/members`, { email: mail("existing"), isActive: true }],
    ["POST", `/api/ngos/${ngoB}/members`, { email: mail("friend"), isActive: true }],
    ["DELETE", `/api/ngos/${ngoA}/invitations/${mine.id}`],
  ];
  for (const [method, path, body] of tries) assert.equal((await beta.call(method, path, body)).status, 403, `${method} ${path}`);
  assert.equal((await beta.call("GET", `/ngo/${ngoA}`)).status, 404);
  assert.equal((await beta.call("GET", `/ngo/programme/${campaignA}`)).status, 404);
  assert.ok(!(await beta.call("GET", "/ngo")).text.includes(`Alpha ${run}`));
  assert.equal((await visitor.call("GET", `/ngo/${ngoA}`)).status, 307, "signed-out visitors are sent to log in");
});

test("removing a manager or an organisation takes effect at once", async () => {
  const email = mail("new"), manager = new Client(); await manager.login(email);
  assert.equal((await manager.call("GET", `/ngo/${ngoA}`)).status, 200);
  assert.equal((await admin.call("POST", `/api/ngos/${ngoA}/members`, { email, isActive: false })).status, 200);
  assert.equal((await manager.call("GET", `/ngo/${ngoA}`)).status, 404);
  assert.equal((await manager.call("PATCH", `/api/ngo-programmes/${campaignA}`, { title: "Too late" })).status, 403);
  assert.equal((await account(email)).isActive, true, "their own account stays");
  const [row] = await db.select().from(ngoMemberships).innerJoin(users, eq(users.id, ngoMemberships.userId)).where(eq(users.email, email));
  assert.equal(row.ngo_memberships.isActive, false);

  const { data } = await admin.call("POST", `/api/ngos/${ngoA}/members`, { email: mail("waiting"), isActive: true });
  assert.equal((await admin.call("PATCH", `/api/ngos/${ngoA}`, { status: "inactive" })).status, 200);
  assert.equal((await visitor.call("GET", `/campaigns/${campaignA}`)).status, 404);
  assert.equal((await visitor.call("GET", `/ngos/${slugA}`)).status, 404);
  assert.equal((await accept(new Client(), tokenOf(data.link), { name: "Waiting", password: PASSWORD })).status, 409);
});
