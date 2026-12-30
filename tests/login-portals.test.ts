import { strict as assert } from "node:assert";
import { test } from "node:test";
import { safeNext } from "../src/lib/safe-next";
import { portalForPath, portalLanding, portalLoginPath, parseLoginPortal, portalNext } from "../src/lib/login-portal";

test("portal selections and private paths are exact", () => {
  assert.equal(parseLoginPortal("admin"), "admin");
  assert.equal(parseLoginPortal("super_admin"), undefined);
  assert.equal(portalLoginPath("admin"), "/admin/login");
  assert.equal(portalLoginPath("organisation"), "/organisation/login");
  assert.equal(portalForPath("/admin/users"), "admin");
  assert.equal(portalForPath("/ngo/123"), "organisation");
  assert.equal(portalForPath("/ngos"), "standard");
  assert.equal(portalForPath("/administrator"), "standard");
});
test("redirects cannot jump to another portal or external sites", () => {
  for (const path of ["//evil.test", "/a/../admin", "/%2f%2fevil.test", "/a/%2e%2e/admin", "/\\evil.test", "https://evil.test"]) assert.equal(safeNext(path), undefined, path);
  assert.equal(portalNext("standard", "/admin"), undefined);
  assert.equal(portalNext("standard", "/ngo"), undefined);
  assert.equal(portalNext("admin", "/organisation/login"), undefined);
  assert.equal(portalNext("admin", "/admin/login"), undefined);
  assert.equal(portalNext("organisation", "/admin/users"), undefined);
  assert.equal(portalNext("admin", "/admin/reports"), "/admin/reports");
  assert.equal(portalNext("organisation", "/ngo/123"), "/ngo/123");
  assert.equal(portalNext("admin", "/google-link"), "/google-link");
  assert.equal(portalNext("standard", "/invitation?token=fixture"), "/invitation?token=fixture");
  assert.equal(portalLanding("admin", "/dashboard"), "/admin");
  assert.equal(portalLanding("organisation", "/dashboard"), "/ngo");
  assert.equal(portalLanding("standard", "/dashboard", "/admin"), "/dashboard");
});
