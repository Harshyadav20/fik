/**
 * Real PostgreSQL identity-linking tests. Use a brand-new, disposable local DB
 * named ecocare_google_test. Never point this at a production database.
 * GOOGLE_TEST_DATABASE_URL=postgres://...@127.0.0.1:5432/ecocare_google_test node --import tsx --test tests/google-accounts.test.ts
 */
import { strict as assert } from "node:assert";
import { after, before, test } from "node:test";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import * as schema from "../src/db/schema";
import { isGoogleIdentityLinked, linkGoogleIdentity, signInGoogleAccount } from "../src/lib/google-account-service";
import { GoogleAuthError } from "../src/lib/google-flow";
import { issueInvitation, revokeOpenInvitations } from "../src/lib/invitation-service";
import { hashPassword } from "../src/lib/password";
import type { SessionUser } from "../src/lib/session";

const raw = process.env.GOOGLE_TEST_DATABASE_URL;
if (!raw) throw new Error("Set GOOGLE_TEST_DATABASE_URL to a disposable local database.");
const url = new URL(raw);
if (!["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) || url.pathname !== "/ecocare_google_test") {
  throw new Error("Refusing to run account tests anywhere except the disposable local ecocare_google_test database.");
}
const pool = new Pool({ connectionString: raw });
const db = drizzle(pool, { schema });
const run = Date.now().toString(36);
const fresh = { subject: "fixture-new-" + run, email: `fixture.new.${run}@gmail.com`, name: "New volunteer" };
const adminIdentity = { subject: "fixture-admin-" + run, email: `fixture.admin.${run}@gmail.com`, name: "Fixture admin" };
let admin: SessionUser;

before(async () => {
  await migrate(db, { migrationsFolder: "./drizzle" });
  const [row] = await db.insert(schema.users).values({
    name: adminIdentity.name, email: adminIdentity.email, passwordHash: await hashPassword("fixture-only-password-1"), role: "super_admin",
  }).returning({ id: schema.users.id, name: schema.users.name, email: schema.users.email, role: schema.users.role });
  admin = row;
});
after(async () => { await pool.end(); });

test("new Google identity creates one volunteer with profile, linked subject and password hash", async () => {
  const account = await signInGoogleAccount(db, fresh);
  assert.equal(account.role, "volunteer");
  const [user] = await db.select().from(schema.users).where(eq(schema.users.id, account.id));
  assert.match(user.passwordHash, /^\$2[aby]\$12\$/);
  assert.ok(await isGoogleIdentityLinked(db, account.id));
  const [profile] = await db.select().from(schema.profiles).where(eq(schema.profiles.userId, account.id));
  assert.equal(profile.userId, account.id);
  const repeat = await signInGoogleAccount(db, { ...fresh, email: `fixture.changed.${run}@gmail.com` });
  assert.equal(repeat.id, account.id, "Google subject is the stable key even if the email claim changes");
  assert.equal(repeat.email, fresh.email, "OAuth does not overwrite the account's email");
  const linked = await db.select().from(schema.googleOAuthIdentities).where(eq(schema.googleOAuthIdentities.userId, account.id));
  assert.equal(linked.length, 1);
});

test("matching verified email never implicitly links or grants an existing admin role", async () => {
  await assert.rejects(signInGoogleAccount(db, adminIdentity), (e) => e instanceof GoogleAuthError && e.reason === "existing_account");
  assert.equal(await isGoogleIdentityLinked(db, admin.id), false);
  await assert.rejects(linkGoogleIdentity(db, admin, { ...adminIdentity, email: "different@gmail.com" }), (e) => e instanceof GoogleAuthError && e.reason === "different_account");
  await linkGoogleIdentity(db, admin, adminIdentity);
  assert.equal(await isGoogleIdentityLinked(db, admin.id), true);
  const linkedAdmin = await signInGoogleAccount(db, adminIdentity);
  assert.equal(linkedAdmin.id, admin.id);
  assert.equal(linkedAdmin.role, "super_admin", "explicit authorized linking preserves the existing role");
  await assert.rejects(linkGoogleIdentity(db, admin, { ...adminIdentity, subject: "another-" + run }), (e) => e instanceof GoogleAuthError && e.reason === "linked_elsewhere");
  await db.update(schema.users).set({ isActive: false }).where(eq(schema.users.id, admin.id));
  await assert.rejects(signInGoogleAccount(db, adminIdentity), (e) => e instanceof GoogleAuthError && e.reason === "inactive");
});

test("concurrent Google signups converge to one account and one role", async () => {
  const identity = { subject: "fixture-concurrent-" + run, email: `fixture.concurrent.${run}@gmail.com`, name: "Concurrent volunteer" };
  const [first, second] = await Promise.all([signInGoogleAccount(db, identity), signInGoogleAccount(db, identity)]);
  assert.equal(first.id, second.id);
  assert.equal(first.role, "volunteer");
  const users = await db.select().from(schema.users).where(eq(schema.users.email, identity.email));
  assert.equal(users.length, 1);
  const associations = await db.select().from(schema.googleOAuthIdentities).where(eq(schema.googleOAuthIdentities.subject, identity.subject));
  assert.equal(associations.length, 1);
});

test("a private Google portal cannot create an account, and the ordinary portal cannot grant administrator access", async () => {
  const identity = { subject: "fixture-private-no-account-" + run, email: `fixture.private.${run}@gmail.com`, name: "Private fixture" };
  for (const portal of ["admin", "organisation"] as const) {
    await assert.rejects(signInGoogleAccount(db, identity, portal), (e) => e instanceof GoogleAuthError && e.reason === "portal_forbidden");
  }
  assert.equal((await db.select().from(schema.users).where(eq(schema.users.email, identity.email))).length, 0);
  await db.update(schema.users).set({ isActive: true }).where(eq(schema.users.id, admin.id));
  await assert.rejects(signInGoogleAccount(db, adminIdentity, "standard"), (e) => e instanceof GoogleAuthError && e.reason === "portal_forbidden");
  const allowed = await signInGoogleAccount(db, adminIdentity, "admin");
  assert.equal(allowed.role, "super_admin");
  assert.equal(allowed.id, admin.id);
});

test("Google sign-in cannot claim an address while its owner invitation is waiting", async () => {
  const identity = { subject: "fixture-owner-waiting-" + run, email: `fixture.owner.${run}@gmail.com`, name: "Owner fixture" };
  await issueInvitation(db, { purpose: "owner", email: identity.email, hours: 1 });
  await assert.rejects(signInGoogleAccount(db, identity, "standard"), (e) => e instanceof GoogleAuthError && e.reason === "invitation_waiting");
  assert.equal((await db.select().from(schema.users).where(eq(schema.users.email, identity.email))).length, 0);
  await revokeOpenInvitations(db, { purpose: "owner", email: identity.email });
  assert.equal((await signInGoogleAccount(db, identity, "standard")).role, "volunteer");
});
