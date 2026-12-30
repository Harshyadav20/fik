import assert from "node:assert/strict";
import { test } from "node:test";
import { connectionOptions } from "../src/db/url";
import { toCsv } from "../src/lib/csv";
import { slugify } from "../src/lib/slug";
import { parseLocal, toInputValue } from "../src/lib/time";
import {
  activitySchema,
  password,
  registerSchema,
  registrationSchema,
  updateEventSchema,
} from "../src/lib/validators";
import { videoEmbedUrl } from "../src/lib/video";

test("local times are read in the site's time zone and survive a round trip", () => {
  assert.equal(parseLocal("2026-01-31T09:30").toISOString(), "2026-01-31T04:00:00.000Z");
  assert.equal(parseLocal("2026-03-01").toISOString(), "2026-02-28T18:30:00.000Z");
  assert.equal(toInputValue(parseLocal("2026-12-31T23:45")), "2026-12-31T23:45");
});

test("csv quotes values and defuses spreadsheet formulas", () => {
  assert.equal(toCsv([["a,b", 'say "hi"', 3, null]]), '\uFEFF"a,b","say ""hi""",3,\r\n');
  assert.match(toCsv([["=HYPERLINK(1)"]]), /'=HYPERLINK/);
});

test("registration ignores any role in the request", () => {
  const parsed = registerSchema.parse({
    name: "Asha", email: "  Asha@Example.com ", phone: "+91 98200 00000", password: "monsoon42", role: "super_admin",
  });
  assert.equal(parsed.email, "asha@example.com");
  assert.ok(!("role" in parsed));
});

test("weak and overlong passwords are rejected", () => {
  assert.ok(!password.safeParse("short1").success);
  assert.ok(!password.safeParse("onlyletters").success);
  assert.ok(!password.safeParse("a1".repeat(40)).success);
  assert.ok(password.safeParse("monsoon42").success);
});

test("optional form fields may be blank or missing", () => {
  const id = "6f1c1f2e-9a51-4b0c-8e0b-3a7f6a7f0f11";
  assert.equal(registrationSchema.parse({ eventId: id }).bloodGroup, null);
  assert.equal(registrationSchema.parse({ eventId: id, saplings: "", note: "" }).note, null);
  assert.equal(registrationSchema.parse({ eventId: id, saplings: "3" }).saplings, 3);
  assert.ok(!registrationSchema.safeParse({ eventId: id, saplings: "50" }).success);
});

test("scripts cannot be smuggled in through image or map addresses", () => {
  const base = { title: "Test", kind: "other", summary: "A short summary", description: "A long enough description" };
  assert.ok(activitySchema.safeParse({ ...base, imageUrl: "/images/hero.jpg" }).success);
  assert.ok(activitySchema.safeParse({ ...base, imageUrl: "/images/v3/tree-plantation.jpg" }).success);
  assert.ok(!activitySchema.safeParse({ ...base, imageUrl: "/images/v3/../../.env" }).success);
  assert.ok(!activitySchema.safeParse({ ...base, imageUrl: "/images/other/file.jpg" }).success);
  assert.ok(!activitySchema.safeParse({ ...base, imageUrl: "javascript:alert(1)" }).success);
  assert.ok(!updateEventSchema.partial().safeParse({ mapUrl: "javascript:alert(1)" }).success);
});

test("video links are limited to known hosts", () => {
  assert.equal(videoEmbedUrl("https://youtu.be/dQw4w9WgXcQ"), "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
  assert.equal(videoEmbedUrl("https://vimeo.com/76979871"), "https://player.vimeo.com/video/76979871");
  assert.equal(videoEmbedUrl("https://youtube.com.evil.test/watch?v=dQw4w9WgXcQ"), null);
});

test("slugs are url safe", () => assert.equal(slugify("  Café & Trees: 2026! "), "cafe-trees-2026"));

test("supabase addresses verify the certificate, and mistakes are explained", () => {
  const saved = { ...process.env };
  delete process.env.DATABASE_URL_UNPOOLED;
  const read = (url: string) => { process.env.DATABASE_URL = url; return connectionOptions(); };
  try {
    const pooled = read("postgresql://postgres.abc:pa%40ss@aws-0-ap-south-1.pooler.supabase.com:6543/postgres?sslmode=require&pgbouncer=true");
    assert.equal(pooled.connectionString, "postgresql://postgres.abc:pa%40ss@aws-0-ap-south-1.pooler.supabase.com:6543/postgres");
    assert.ok(pooled.ssl!.ca.every((ca) => ca.startsWith("-----BEGIN CERTIFICATE-----")));
    // A lookalike host must not be trusted with Supabase's settings.
    assert.equal(read("postgresql://u:p@supabase.com.evil.test/db?sslmode=require").ssl, undefined);
    assert.equal(read("postgresql://u:p@ep-x.neon.tech/db?sslmode=require").connectionString, "postgresql://u:p@ep-x.neon.tech/db?sslmode=require");
    assert.throws(() => read("postgresql://postgres.abc:[YOUR-PASSWORD]@aws-0-x.pooler.supabase.com:6543/postgres"), /placeholder/);
    assert.throws(() => read("postgresql://postgres.abc:pa#ss@aws-0-x.pooler.supabase.com:6543/postgres"), /symbols/);
    assert.throws(() => read("https://abc.supabase.co"), /postgresql:/);
  } finally {
    process.env = saved;
  }
});
