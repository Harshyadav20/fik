import { strict as assert } from "node:assert";
import { test } from "node:test";
import { deleteApp, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { googleErrorMessage, verifiedFirebaseGoogleIdentity } from "../src/lib/google-flow";

const now = Date.now();
const second = Math.floor(now / 1000);
const project = "ecocare-fixture";
const fixture = {
  sub: "firebase-user-id",
  aud: project, iss: `https://securetoken.google.com/${project}`, iat: second, exp: second + 3600, auth_time: second - 5,
  email: "Harsh@gmail.com", email_verified: true, name: "Harsh",
  firebase: { sign_in_provider: "google.com", identities: { "google.com": ["google-provider-subject"], email: ["harsh@gmail.com"] } },
};

test("verified Firebase Google provider claims preserve the stable Google subject, not Firebase UID or email", () => {
  assert.deepEqual(verifiedFirebaseGoogleIdentity(fixture, project, now), { subject: "google-provider-subject", email: "harsh@gmail.com", name: "Harsh" });
  assert.equal(verifiedFirebaseGoogleIdentity({ ...fixture, sub: "new-firebase-uid", role: "super_admin" }, project, now)?.subject, "google-provider-subject");
});
test("claims reject other Firebase projects, tenants, providers and unverified emails", () => {
  for (const claim of [
    { ...fixture, aud: "other-project" },
    { ...fixture, iss: "https://securetoken.google.com/other-project" },
    { ...fixture, sub: "" },
    { ...fixture, email_verified: false },
    { ...fixture, email_verified: "true" },
    { ...fixture, email: "bad-email" },
    { ...fixture, firebase: { ...fixture.firebase, sign_in_provider: "password" } },
    { ...fixture, firebase: { ...fixture.firebase, sign_in_provider: "custom" } },
    { ...fixture, firebase: { ...fixture.firebase, identities: {} } },
    { ...fixture, firebase: { ...fixture.firebase, identities: { "google.com": ["one", "two"] } } },
    { ...fixture, firebase: { ...fixture.firebase, tenant: "other-tenant" } },
  ]) assert.equal(verifiedFirebaseGoogleIdentity(claim, project, now), null);
});
test("expired, future, stale-authentication and impossible timestamps are rejected", () => {
  for (const claim of [
    { ...fixture, exp: second },
    { ...fixture, iat: second + 120 },
    { ...fixture, auth_time: second + 120 },
    { ...fixture, auth_time: second - 601 },
    { ...fixture, exp: second - 120, iat: second + 120 },
  ]) assert.equal(verifiedFirebaseGoogleIdentity(claim, project, now), null);
});
test("Firebase Admin SDK rejects an unsigned forged token or a wrong-project token before trusting claims", async () => {
  assert.ok(!process.env.FIREBASE_AUTH_EMULATOR_HOST, "Never test unsigned rejection with emulator enabled.");
  const app = initializeApp({ projectId: project }, "ecocare-token-test");
  const encode = (x: unknown) => Buffer.from(JSON.stringify(x)).toString("base64url");
  try {
    const forged = `${encode({ alg: "none", typ: "JWT" })}.${encode(fixture)}.invalid`;
    await assert.rejects(getAuth(app).verifyIdToken(forged));
    const wrongProject = `${encode({ alg: "RS256", kid: "fixture", typ: "JWT" })}.${encode({ ...fixture, aud: "wrong-project" })}.invalid`;
    await assert.rejects(getAuth(app).verifyIdToken(wrongProject));
  } finally {
    await deleteApp(app);
  }
});
test("safe Firebase error copy never echoes arbitrary provider messages", () => {
  assert.equal(googleErrorMessage("toString"), undefined);
  assert.equal(googleErrorMessage("https://malicious.example"), undefined);
  assert.match(googleErrorMessage("existing_account")!, /password first/);
});
