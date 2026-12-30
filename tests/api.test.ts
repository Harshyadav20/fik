/**
 * End-to-end API checks against a running server and a real database.
 *
 *   TEST_BASE_URL   the running app (default http://localhost:3000)
 *   DATABASE_URL    the same database that app uses. Use a throwaway one: this writes test data.
 */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "../src/db/schema";
import { hashPassword } from "../src/lib/password";
import { hashToken, newToken } from "../src/lib/crypto";
import { toInputValue } from "../src/lib/time";

const BASE = process.env.TEST_BASE_URL ?? "http://localhost:3000";
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema });
const run = Date.now().toString(36);
const PASSWORD = "monsoon-42";
let ipCounter = Math.floor(Math.random() * 1e6);

/** A browser stand-in: keeps its cookie and has its own address for rate limiting. */
class Client {
  cookie = "";
  ip = `10.${(ipCounter >> 16) & 255}.${(ipCounter >> 8) & 255}.${ipCounter++ & 255}`;
  async call(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
    const isForm = body instanceof FormData;
    const res = await fetch(new URL(path, BASE), {
      method,
      redirect: "manual",
      headers: {
        ...(body && !isForm ? { "Content-Type": "application/json" } : {}),
        cookie: this.cookie,
        "x-forwarded-for": this.ip,
        ...headers,
      },
      body: isForm ? body : body ? JSON.stringify(body) : undefined,
    });
    const set = res.headers.getSetCookie().find((c) => c.startsWith("ecocare_session="));
    if (set) this.cookie = set.split(";")[0];
    const raw = Buffer.from(await res.arrayBuffer());
    let data: any = null; // eslint-disable-line @typescript-eslint/no-explicit-any
    try {
      data = JSON.parse(raw.toString());
    } catch {}
    return { status: res.status, data, raw, headers: res.headers, setCookie: set };
  }
  async signUp(name: string, extra: object = {}) {
    const email = `${name.toLowerCase().replace(/\W+/g, ".")}.${run}@example.com`;
    const res = await this.call("POST", "/api/auth/register", { name, email, phone: "+91 98200 00000", password: PASSWORD, ...extra });
    assert.equal(res.status, 201, res.raw.toString());
    return { id: res.data.user.id as string, email, res };
  }
}

const admin = new Client();
const coordinator = new Client();
const otherCoordinator = new Client();
const asha = new Client();
const guest = new Client();
let ashaId = "", ashaEmail = "", coordinatorId = "", otherCoordinatorId = "", adminId = "";
const activityId: Record<string, string> = {};

const inHours = (h: number) => toInputValue(new Date(Date.now() + h * 3_600_000));
const newEvent = (kind: string, over: object = {}) => ({
  title: `Test ${kind} ${run}`, description: "An event created by the test suite.", activityId: activityId[kind],
  venue: "Test venue", location: "Test address", startsAt: inHours(48), endsAt: inHours(51), capacity: 10, status: "published", ...over,
});
/** Moves an event into the past, since attendance cannot be recorded beforehand. */
const startEvent = (id: string) =>
  db.update(schema.events).set({ startsAt: new Date(Date.now() - 4 * 3_600_000), endsAt: new Date(Date.now() - 3_600_000) }).where(eq(schema.events.id, id));
const total = async (metric: string) => (await guest.call("GET", "/api/impact")).data.totals[metric] as number;

before(async () => {
  const [row] = await db
    .insert(schema.users)
    .values({ name: "Test Admin", email: `admin.${run}@example.com`, passwordHash: await hashPassword(PASSWORD), role: "super_admin" })
    .returning();
  adminId = row.id;
  const login = await admin.call("POST", "/api/auth/login", { email: row.email, password: PASSWORD, portal: "admin" });
  assert.equal(login.status, 200, login.raw.toString());
  for (const a of (await guest.call("GET", "/api/activities")).data.activities) activityId[a.kind] = a.id;
  assert.ok(activityId.blood_donation, "Run npm run db:seed first");
});
after(() => pool.end());

test("sign-up creates a volunteer even when a role is requested", async () => {
  const { id, email, res } = await asha.signUp("Asha Patil", { role: "super_admin", isActive: true });
  [ashaId, ashaEmail] = [id, email];
  assert.equal(res.data.user.role, "volunteer");
  assert.ok(!res.raw.toString().includes("passwordHash"));
  assert.match(res.setCookie!, /HttpOnly/i);
  assert.match(res.setCookie!, /SameSite=lax/i);
  const [row] = await db.select().from(schema.users).where(eq(schema.users.id, id));
  assert.match(row.passwordHash, /^\$2[aby]\$12\$/);
  const sessions = await db.select().from(schema.sessions).where(eq(schema.sessions.userId, id));
  assert.ok(!asha.cookie.includes(sessions[0].tokenHash), "only a hash of the token is stored");
});

test("duplicate, invalid and malformed sign-ups are rejected", async () => {
  const c = new Client();
  assert.equal((await c.call("POST", "/api/auth/register", { name: "Asha", email: ashaEmail.toUpperCase(), phone: "9820000000", password: PASSWORD })).status, 409);
  const bad = await c.call("POST", "/api/auth/register", { name: "A", email: "nope", phone: "x", password: "short" });
  assert.equal(bad.status, 422);
  assert.deepEqual(Object.keys(bad.data.fields).sort(), ["email", "name", "password", "phone"]);
  assert.equal((await c.call("POST", "/api/auth/register", "not an object")).status, 422);
});

test("writes from another site are refused", async () => {
  const res = await asha.call("PATCH", "/api/users/me", { name: "Hacked" }, { origin: "https://evil.example" });
  assert.equal(res.status, 403);
});

test("repeated wrong passwords are rate limited", async () => {
  const c = new Client();
  const codes = [];
  for (let i = 0; i < 9; i++) codes.push((await c.call("POST", "/api/auth/login", { email: ashaEmail, password: "wrong-pass-1" })).status);
  assert.deepEqual(codes, [...Array(8).fill(401), 429]);
  assert.equal((await new Client().call("POST", "/api/auth/login", { email: ashaEmail, password: PASSWORD })).status, 200, "others are unaffected");
});

test("anonymous and volunteer callers cannot reach privileged endpoints", async () => {
  const privileged: [string, string, object?][] = [
    ["GET", "/api/users"], ["POST", "/api/users", {}], ["PATCH", `/api/users/${ashaId}`, { role: "super_admin" }],
    ["POST", `/api/users/${adminId}/reset-link`], ["POST", "/api/activities", {}], ["DELETE", `/api/activities/${activityId.other ?? activityId.blood_donation}`],
    ["POST", "/api/events", {}], ["POST", "/api/impact", {}], ["POST", "/api/gallery", {}], ["POST", "/api/certificates", {}],
    ["GET", "/api/reports"], ["GET", "/api/reports/export?format=csv"], ["GET", "/api/settings"], ["PATCH", "/api/settings", {}],
    ["GET", "/api/volunteer-applications"], ["POST", "/api/centres", {}], ["POST", "/api/uploads"], ["GET", "/api/events?scope=managed"],
  ];
  for (const [method, path, body] of privileged) {
    const anonymous = (await guest.call(method, path, body)).status;
    assert.ok([401, 403].includes(anonymous), `${method} ${path} anonymous → ${anonymous}`);
    assert.equal((await asha.call(method, path, body)).status, 403, `${method} ${path} volunteer`);
  }
  for (const path of ["/admin", "/admin/users", "/admin/reports", "/coordinator", "/coordinator/events"]) {
    assert.match((await guest.call("GET", path)).headers.get("location") ?? "", path.startsWith("/admin") ? /^\/admin\/login/ : /^\/login/, path);
    assert.equal((await asha.call("GET", path)).headers.get("location"), "/dashboard", path);
  }
});

test("private administrator and NGO login routes enforce membership and hide public entry links", async () => {
  const [owner] = await db.select({ email: schema.users.email }).from(schema.users).where(eq(schema.users.id, adminId));
  const blocked = new Client();
  assert.equal((await blocked.call("POST", "/api/auth/login", { email: owner.email, password: PASSWORD })).status, 403);
  assert.equal((await blocked.call("GET", "/api/users/me")).status, 401);
  assert.equal((await new Client().call("POST", "/api/auth/login", { email: ashaEmail, password: PASSWORD, portal: "admin" })).status, 403);
  assert.equal((await new Client().call("POST", "/api/auth/login", { email: ashaEmail, password: PASSWORD, portal: "organisation" })).status, 403);
  const privateAdmin = new Client();
  const login = await privateAdmin.call("POST", "/api/auth/login", { email: owner.email, password: PASSWORD, portal: "admin" });
  assert.equal(login.status, 200);
  assert.equal(login.data.redirectTo, "/admin");
  assert.equal((await privateAdmin.call("GET", "/admin")).status, 200);
  assert.match((await guest.call("GET", "/ngo")).headers.get("location") ?? "", /^\/organisation\/login/);
  const privatePages = ["/admin/login", "/organisation/login"];
  for (const path of privatePages) {
    const page = await guest.call("GET", path);
    assert.equal(page.status, 200, path);
    assert.match(page.raw.toString(), /Continue with Google/);
    assert.match(page.raw.toString(), /noindex/);
  }
  for (const path of ["/", "/login", "/register", "/ngos", "/campaigns"]) {
    const page = await guest.call("GET", path);
    assert.equal(page.status, 200, path);
    assert.doesNotMatch(page.raw.toString(), /href="\/(admin|organisation)\/login(?:[?"&]|$)/, path);
  }
});

test("admins create coordinators, who set their own password with a one-time link", async () => {
  for (const [client, name] of [[coordinator, "Ravi Coordinator"], [otherCoordinator, "Meera Coordinator"]] as const) {
    const email = `${name.split(" ")[0].toLowerCase()}.${run}@example.com`;
    const res = await admin.call("POST", "/api/users", { name, email, role: "coordinator" });
    assert.equal(res.status, 201, res.raw.toString());
    const token = new URL(res.data.link).searchParams.get("token");
    assert.equal((await client.call("POST", "/api/auth/reset-password", { token, password: PASSWORD })).status, 200);
    assert.equal((await client.call("POST", "/api/auth/reset-password", { token, password: PASSWORD })).status, 400, "single use");
    const login = await client.call("POST", "/api/auth/login", { email, password: PASSWORD });
    assert.equal(login.data.redirectTo, "/coordinator");
    if (client === coordinator) coordinatorId = res.data.id;
    else otherCoordinatorId = res.data.id;
  }
  assert.equal((await coordinator.call("GET", "/api/users")).status, 403);
  assert.equal((await coordinator.call("PATCH", `/api/users/${coordinatorId}`, { role: "super_admin" })).status, 403);
  assert.equal((await admin.call("PATCH", `/api/users/${adminId}`, { role: "volunteer" })).status, 409, "no self-demotion");
});

test("password reset ends every session and expired links fail", async () => {
  const c = new Client();
  const { id, email } = await c.signUp("Reset Person");
  assert.deepEqual(
    (await c.call("POST", "/api/auth/forgot-password", { email: `nobody.${run}@example.com` })).data,
    (await c.call("POST", "/api/auth/forgot-password", { email: ashaEmail })).data,
    "same answer whether or not the account exists",
  );
  const [live, stale] = [newToken(), newToken()];
  await db.insert(schema.passwordResets).values([
    { userId: id, tokenHash: hashToken(live), expiresAt: new Date(Date.now() + 60_000) },
    { userId: id, tokenHash: hashToken(stale), expiresAt: new Date(Date.now() - 1000) },
  ]);
  assert.equal((await c.call("POST", "/api/auth/reset-password", { token: stale, password: "new-pass-99" })).status, 400);
  assert.equal((await c.call("GET", "/api/users/me")).status, 200);
  assert.equal((await c.call("POST", "/api/auth/reset-password", { token: live, password: "new-pass-99" })).status, 200);
  assert.equal((await c.call("GET", "/api/users/me")).status, 401);
  assert.equal((await c.call("POST", "/api/auth/login", { email, password: PASSWORD })).status, 401);
  assert.equal((await c.call("POST", "/api/auth/login", { email, password: "new-pass-99" })).status, 200);
});

test("profile updates touch only the fields sent", async () => {
  const saved = await asha.call("PATCH", "/api/users/me", { city: "Pune", bloodGroup: "O+" });
  assert.equal(saved.status, 200, saved.raw.toString());
  const { user } = (await asha.call("GET", "/api/users/me")).data;
  assert.equal(user.profile.city, "Pune");
  assert.equal(user.profile.phone, "+91 98200 00000", "phone was not cleared");
  assert.equal(user.name, "Asha Patil");
  assert.equal((await asha.call("PATCH", "/api/users/me", { role: "super_admin" })).status, 422);
});

test("partial edits never reset other columns", async () => {
  const a = (await admin.call("POST", "/api/activities", {
    title: `Temp ${run}`, kind: "other", summary: "A short summary.", description: "A description that is long enough.",
    steps: [{ title: "One", body: "First" }], sortOrder: 77, imageUrl: "/images/hero.jpg",
  })).data.activity;
  assert.equal((await admin.call("PATCH", `/api/activities/${a.id}`, { isPublished: false })).status, 200);
  const [row] = await db.select().from(schema.activities).where(eq(schema.activities.id, a.id));
  assert.equal(row.steps.length, 1);
  assert.equal(row.sortOrder, 77);
  assert.equal(row.imageUrl, "/images/hero.jpg");
  const listed = (await guest.call("GET", "/api/activities")).data.activities;
  assert.ok(!listed.some((x: { id: string }) => x.id === a.id), "hidden from the public");
  assert.equal((await admin.call("DELETE", `/api/activities/${a.id}`)).status, 200);
});

test("volunteer applications are reviewed by an admin", async () => {
  const body = { interests: [activityId.beach_cleanup], availability: "Weekends", motivation: "I like the sea." };
  assert.equal((await guest.call("POST", "/api/volunteer-applications", body)).status, 401);
  const res = await asha.call("POST", "/api/volunteer-applications", body);
  assert.equal(res.status, 201, res.raw.toString());
  assert.equal((await asha.call("POST", "/api/volunteer-applications", body)).status, 409);
  const before = (await guest.call("GET", "/api/impact")).data.volunteers;
  assert.equal((await admin.call("PATCH", `/api/volunteer-applications/${res.data.application.id}`, { status: "approved" })).status, 200);
  assert.equal((await guest.call("GET", "/api/impact")).data.volunteers, before + 1);
});

test("coordinators manage only their own events", async () => {
  const mine = await coordinator.call("POST", "/api/events", newEvent("beach_cleanup", { coordinatorId: otherCoordinatorId }));
  assert.equal(mine.status, 201, mine.raw.toString());
  const { id } = mine.data.event;
  assert.equal(mine.data.event.coordinatorId, coordinatorId, "cannot assign someone else");
  assert.equal((await otherCoordinator.call("PATCH", `/api/events/${id}`, { title: "Taken over" })).status, 403);
  assert.equal((await otherCoordinator.call("DELETE", `/api/events/${id}`)).status, 403);
  assert.equal((await otherCoordinator.call("GET", `/api/registrations?eventId=${id}`)).status, 403);
  // The page streams a loading state first, so the refusal shows in its content rather than its status.
  const [theirs, own] = await Promise.all([otherCoordinator, coordinator].map((c) => c.call("GET", `/coordinator/events/${id}`)));
  assert.ok(!theirs.raw.toString().includes("Test venue"));
  assert.ok(own.raw.toString().includes("Test venue"));
  const handover = await coordinator.call("PATCH", `/api/events/${id}`, { capacity: 12, coordinatorId: otherCoordinatorId });
  assert.equal(handover.data.event.coordinatorId, coordinatorId, "cannot hand over either");
  assert.equal((await coordinator.call("PATCH", `/api/events/${id}`, { endsAt: inHours(1) })).status, 422);
  assert.equal((await coordinator.call("DELETE", `/api/events/${id}`)).status, 200);
});

test("drafts stay private", async () => {
  const { event } = (await admin.call("POST", "/api/events", newEvent("beach_cleanup", { status: "draft" }))).data;
  assert.ok(!(await guest.call("GET", "/api/events")).data.events.some((e: { id: string }) => e.id === event.id));
  assert.equal((await guest.call("GET", `/events/${event.slug}`)).status, 404);
  assert.equal((await asha.call("POST", "/api/registrations", { eventId: event.id })).status, 404);
});

test("simultaneous sign-ups never exceed capacity or duplicate a person", async () => {
  const { event } = (await admin.call("POST", "/api/events", newEvent("beach_cleanup", { capacity: 3 }))).data;
  const crowd = await Promise.all(Array.from({ length: 12 }, async (_, i) => {
    const c = new Client();
    await c.signUp(`Crowd ${i}`);
    return c;
  }));
  const codes = (await Promise.all(crowd.map((c) => c.call("POST", "/api/registrations", { eventId: event.id })))).map((r) => r.status);
  assert.equal(codes.filter((s) => s === 201).length, 3, codes.join());
  assert.equal(codes.filter((s) => s === 409).length, 9);

  const winner = crowd[codes.indexOf(201)];
  const reg = (await winner.call("GET", "/api/registrations")).data.registrations[0];
  assert.equal((await winner.call("PATCH", `/api/registrations/${reg.id}`, { status: "cancelled" })).status, 200);
  const again = (await Promise.all([1, 2, 3, 4].map(() => asha.call("POST", "/api/registrations", { eventId: event.id })))).map((r) => r.status);
  assert.deepEqual(again.sort(), [201, 409, 409, 409]);
  const held = await db.select().from(schema.registrations).where(sql`${schema.registrations.eventId} = ${event.id} and status in ('pending','approved')`);
  assert.equal(held.length, 3);
  assert.equal((await admin.call("PATCH", `/api/events/${event.id}`, { capacity: 2 })).status, 422, "cannot shrink below seats held");
  assert.equal((await admin.call("DELETE", `/api/events/${event.id}`)).status, 409, "records are kept");
});

test("training: approve, attend, certify, download", async () => {
  const { event } = (await admin.call("POST", "/api/events", newEvent("water_harvesting", { coordinatorId }))).data;
  const reg = (await asha.call("POST", "/api/registrations", { eventId: event.id })).data.registration;
  const url = `/api/registrations/${reg.id}`;
  assert.equal((await asha.call("PATCH", url, { status: "approved" })).status, 403, "no self-approval");
  assert.equal((await new Client().call("PATCH", url, { status: "approved" })).status, 401);
  assert.equal((await otherCoordinator.call("PATCH", url, { status: "approved" })).status, 404);
  assert.equal((await coordinator.call("PATCH", url, { status: "approved" })).status, 200);
  assert.equal((await coordinator.call("PUT", `${url}/attendance`, { attended: true })).status, 409, "not before it starts");
  const notes = (await asha.call("GET", "/api/notifications")).data.notifications;
  assert.ok(notes.some((n: { title: string }) => n.title === "Registration approved"));

  await startEvent(event.id);
  const before = (await guest.call("GET", "/api/impact")).data.trainingParticipants;
  assert.equal((await coordinator.call("POST", "/api/certificates", { eventId: event.id })).status, 409, "nobody marked present");
  const attended = await coordinator.call("PUT", `${url}/attendance`, { attended: true });
  assert.equal(attended.data.record.hours, 3, "defaults to the event's length");
  assert.equal((await guest.call("GET", "/api/impact")).data.trainingParticipants, before + 1);

  assert.equal((await otherCoordinator.call("POST", "/api/certificates", { eventId: event.id })).status, 404);
  assert.equal((await coordinator.call("POST", "/api/certificates", { eventId: event.id })).data.count, 1);
  const [cert] = await db.select().from(schema.certificates).where(eq(schema.certificates.registrationId, reg.id));
  assert.equal(cert.status, "pending");
  assert.equal((await asha.call("GET", `/api/certificates/${cert.id}/download`)).status, 404, "not until approved");
  assert.equal((await coordinator.call("PATCH", `/api/certificates/${cert.id}`, { status: "approved" })).status, 403);
  assert.equal((await admin.call("PATCH", `/api/certificates/${cert.id}`, { status: "approved" })).status, 200);
  const pdf = await asha.call("GET", `/api/certificates/${cert.id}/download`);
  assert.equal(pdf.raw.subarray(0, 5).toString(), "%PDF-");
  assert.equal((await otherCoordinator.call("GET", `/api/certificates/${cert.id}/download`)).status, 404, "private to its owner");
  assert.equal((await coordinator.call("PUT", `${url}/attendance`, { attended: false })).status, 409, "revoke the certificate first");
});

test("sapling handovers and donations count once and can be corrected", async () => {
  const { event } = (await admin.call("POST", "/api/events", newEvent("tree_distribution"))).data;
  const reg = (await asha.call("POST", "/api/registrations", { eventId: event.id, saplings: "3" })).data.registration;
  await admin.call("PATCH", `/api/registrations/${reg.id}`, { status: "approved" });
  await startEvent(event.id);
  const trees = await total("trees_distributed");
  await admin.call("PUT", `/api/registrations/${reg.id}/attendance`, { attended: true, saplings: 2 });
  await admin.call("PUT", `/api/registrations/${reg.id}/attendance`, { attended: true, saplings: 3 });
  assert.equal(await total("trees_distributed"), trees + 3);
  await admin.call("PUT", `/api/registrations/${reg.id}/attendance`, { attended: false });
  assert.equal(await total("trees_distributed"), trees);

  const clothes = await total("clothes_collected");
  const pledge = await guest.call("POST", "/api/donations", { type: "clothes", donorName: "Guest Donor", donorPhone: "9820000000", quantity: "20", category: "Winter wear", status: "received" });
  assert.equal(pledge.status, 201, pledge.raw.toString());
  assert.equal(pledge.data.donation.status, "pledged", "visitors cannot mark their own donation received");
  assert.equal(await total("clothes_collected"), clothes);
  const url = `/api/donations/${pledge.data.donation.id}`;
  await admin.call("PATCH", url, { status: "received", quantity: 18 });
  await admin.call("PATCH", url, { quantity: 17 });
  assert.equal(await total("clothes_collected"), clothes + 17);
  await admin.call("PATCH", url, { status: "pledged" });
  assert.equal(await total("clothes_collected"), clothes);
  assert.equal((await guest.call("POST", "/api/donations", { type: "money", donorName: "Guest", donorPhone: "9820000000", quantity: 500 })).status, 422);
  assert.ok(!(await asha.call("GET", "/api/donations")).raw.toString().includes("Guest Donor"), "donors are private");
});

test("campaign results need a started event you manage", async () => {
  const { event } = (await admin.call("POST", "/api/events", newEvent("plastic_collection", { coordinatorId }))).data;
  const result = { metric: "plastic_collected_kg", quantity: "42.5", category: "PET bottles", eventId: event.id };
  assert.equal((await coordinator.call("POST", "/api/impact", result)).status, 409);
  await startEvent(event.id);
  assert.equal((await otherCoordinator.call("POST", "/api/impact", result)).status, 403);
  assert.equal((await coordinator.call("POST", "/api/impact", { ...result, eventId: "" })).status, 422);
  assert.equal((await coordinator.call("POST", "/api/impact", { ...result, quantity: -5 })).status, 422);
  const before = await total("plastic_collected_kg");
  assert.equal((await coordinator.call("POST", "/api/impact", result)).status, 201);
  assert.equal(await total("plastic_collected_kg"), before + 42.5);
});

test("cancelling an event tells people and closes it for good", async () => {
  const { event } = (await admin.call("POST", "/api/events", newEvent("blood_donation", { title: `Camp ${run}` }))).data;
  await asha.call("POST", "/api/registrations", { eventId: event.id, bloodGroup: "O+" });
  assert.equal((await admin.call("PATCH", `/api/events/${event.id}`, { status: "completed" })).status, 409, "has not started");
  assert.equal((await admin.call("PATCH", `/api/events/${event.id}`, { status: "cancelled" })).status, 200);
  const notes = (await asha.call("GET", "/api/notifications")).data.notifications;
  assert.ok(notes.some((n: { title: string; body: string }) => n.title === "Event cancelled" && n.body.includes(`Camp ${run}`)));
  assert.equal((await admin.call("PATCH", `/api/events/${event.id}`, { status: "published" })).status, 409);
  const page = await guest.call("GET", `/api/events`);
  assert.ok(!page.raw.toString().includes("bloodGroup") && !page.raw.toString().includes(ashaEmail));
});

test("uploads are checked by content, not by name", async () => {
  const { event } = (await admin.call("POST", "/api/events", newEvent("beach_cleanup", { coordinatorId }))).data;
  const form = (bytes: Uint8Array<ArrayBuffer>, eventId = event.id) => {
    const f = new FormData();
    f.set("file", new File([bytes], "photo.png", { type: "image/png" }));
    f.set("caption", `Photo ${run}`);
    f.set("eventId", eventId);
    return f;
  };
  const png = new Uint8Array(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64"));
  assert.equal((await coordinator.call("POST", "/api/gallery", form(new TextEncoder().encode("<svg onload=alert(1)>")))).status, 415);
  assert.equal((await otherCoordinator.call("POST", "/api/gallery", form(png))).status, 403);
  const ok = await coordinator.call("POST", "/api/gallery", form(png));
  assert.equal(ok.status, 201, ok.raw.toString());
  assert.equal(ok.data.item.activityId, activityId.beach_cleanup);
  assert.equal((await guest.call("GET", ok.data.item.url)).headers.get("content-type"), "image/png");
  assert.equal((await otherCoordinator.call("DELETE", `/api/gallery/${ok.data.item.id}`)).status, 403);
  assert.equal((await coordinator.call("POST", "/api/gallery", { url: "https://evil.example/v", caption: "Video", eventId: event.id })).status, 422);
  assert.equal((await coordinator.call("DELETE", `/api/gallery/${ok.data.item.id}`)).status, 200);
  assert.equal((await guest.call("GET", ok.data.item.url)).status, 404, "the file goes too");
});

test("reports agree with the database and export as CSV and PDF", async () => {
  const { stats, totals } = (await admin.call("GET", "/api/reports")).data;
  assert.equal(stats.totalUsers, await db.$count(schema.users));
  assert.equal(stats.totalEvents, await db.$count(schema.events));
  assert.equal(stats.plasticKg, await total("plastic_collected_kg"));
  assert.equal(totals.plasticKg, stats.plasticKg);
  assert.equal(totals.trainingParticipants, stats.trainingParticipants);
  const csv = await admin.call("GET", "/api/reports/export?format=csv");
  assert.match(csv.headers.get("content-disposition")!, /\.csv"/);
  const lines = csv.raw.toString().split("\r\n");
  assert.ok(lines[0].includes("Plastic collected (kg)"));
  assert.ok(lines[13].startsWith("Total,") && lines[13].includes(String(stats.plasticKg)));
  assert.equal((await admin.call("GET", "/api/reports/export?format=pdf")).raw.subarray(0, 5).toString(), "%PDF-");
  assert.equal((await admin.call("GET", "/api/reports/export?from=2026-13")).status, 422);
});

test("deactivation takes effect immediately", async () => {
  const c = new Client();
  const { id, email } = await c.signUp("Leaving Soon");
  assert.equal((await admin.call("PATCH", `/api/users/${id}`, { isActive: false })).status, 200);
  assert.equal((await c.call("GET", "/api/users/me")).status, 401);
  assert.equal((await c.call("POST", "/api/auth/login", { email, password: PASSWORD })).status, 403);
});

test("settings are validated and shown on the website", async () => {
  assert.equal((await admin.call("PATCH", "/api/settings", { mapUrl: "javascript:alert(1)" })).status, 422);
  assert.equal((await admin.call("PATCH", "/api/settings", { announcement: `Notice <b>${run}</b>` })).status, 200);
  assert.ok((await guest.call("GET", "/")).raw.toString().includes(`Notice &lt;b&gt;${run}&lt;/b&gt;`), "escaped");
  await admin.call("PATCH", "/api/settings", { announcement: "" });
});

test("important actions are logged, and unknown ids are handled", async () => {
  const logs = await db.select().from(schema.auditLogs).where(eq(schema.auditLogs.actorId, adminId));
  for (const entity of ["user", "event", "certificate", "donation", "report", "settings", "volunteer_application"]) {
    assert.ok(logs.some((l) => l.entity === entity), entity);
  }
  assert.ok(!JSON.stringify(logs).includes(PASSWORD));
  assert.equal((await admin.call("PATCH", "/api/events/not-a-uuid", { title: "Test" })).status, 404);
  assert.equal((await admin.call("PATCH", "/api/events/6f1c1f2e-9a51-4b0c-8e0b-3a7f6a7f0f11", { title: "Test" })).status, 404);
});

test("certificate artwork preview is admin-only and never creates an issued record", async () => {
  const countBefore = await db.$count(schema.certificates);
  const ngoBefore = await db.$count(schema.ngoCertificates);
  assert.equal((await guest.call("GET", "/api/certificates/template")).status, 401);
  assert.equal((await asha.call("GET", "/api/certificates/template")).status, 403);
  assert.equal((await coordinator.call("GET", "/api/certificates/template?variant=ngo")).status, 403);
  for (const variant of ["event", "ngo"]) {
    const preview = await admin.call("GET", `/api/certificates/template?variant=${variant}`);
    assert.equal(preview.status, 200);
    assert.equal(preview.headers.get("content-type"), "application/pdf");
    assert.match(preview.headers.get("content-disposition")!, /sample\.pdf/);
    assert.equal(preview.raw.subarray(0, 5).toString(), "%PDF-");
    assert.equal(preview.headers.get("cache-control"), "private, no-store");
  }
  assert.equal(await db.$count(schema.certificates), countBefore);
  assert.equal(await db.$count(schema.ngoCertificates), ngoBefore);
});

test("logging out ends the session on the server", async () => {
  const stolen = new Client();
  stolen.cookie = asha.cookie;
  assert.equal((await stolen.call("GET", "/api/users/me")).status, 200);
  await asha.call("POST", "/api/auth/logout");
  assert.equal((await stolen.call("GET", "/api/users/me")).status, 401);
});

test("every page renders for the people allowed to see it", async () => {
  const site = ["/", "/about", "/mission-vision", "/activities", "/events", "/gallery", "/impact", "/volunteer", "/contact", "/login", "/register", "/forgot-password", "/reset-password", "/privacy", "/terms",
    "/activities/blood-donation-camp", "/activities/beach-clean-up", "/activities/plastic-collection", "/activities/old-clothes-recycling", "/activities/free-tree-distribution", "/activities/water-harvesting-training"];
  for (const path of site) assert.equal((await guest.call("GET", path)).status, 200, path);
  const personal = ["/dashboard", "/dashboard/events", "/dashboard/history", "/dashboard/certificates", "/dashboard/notifications", "/dashboard/profile"];
  const pages: [Client, string[]][] = [
    [coordinator, [...personal, "/coordinator", "/coordinator/events", "/coordinator/events/new", "/coordinator/registrations", "/coordinator/gallery"]],
    [admin, [...personal, "/admin", ...["reports", "users", "volunteers", "coordinators", "activities", "activities/new", "events", "events/new", "registrations", "donations", "centres", "certificates", "gallery", "messages", "settings", "audit"].map((p) => `/admin/${p}`), `/admin/activities/${activityId.beach_cleanup}`]],
  ];
  for (const [client, paths] of pages) {
    for (const path of paths) {
      const res = await client.call("GET", path);
      assert.equal(res.status, 200, path);
      assert.ok(!res.raw.toString().includes("This page could not be loaded"), path);
    }
  }
  const visitor = new Client();
  await visitor.signUp("Page Visitor");
  for (const kind of Object.keys(activityId)) {
    const { event } = (await admin.call("POST", "/api/events", newEvent(kind))).data;
    for (const client of [guest, visitor]) assert.equal((await client.call("GET", `/events/${event.slug}`)).status, 200, kind);
    for (const path of [`/admin/events/${event.id}`, `/admin/events/${event.id}/edit`]) {
      const res = await admin.call("GET", path);
      assert.ok(res.status === 200 && res.raw.toString().includes("Test venue"), path);
    }
  }
  assert.equal((await guest.call("GET", "/no-such-page")).status, 404);
});
