/**
 * Authorises one exact email address as super admin.
 *
 *   npm run owner:authorize -- name@example.com [https://site-address]
 *
 * An existing account is promoted and keeps its password. Otherwise this prints a
 * link that works once, for 24 hours, where the owner chooses their own password.
 * Treat the link like a password: it is shown here only, and never stored or logged.
 */
import { z } from "zod";
import { OWNER_INVITE_HOURS, authorizeOwner } from "../src/lib/invitation-service";
import { withDatabase } from "./connect";

withDatabase(async (db) => {
  const email = z.string().trim().toLowerCase().pipe(z.email()).safeParse(process.argv[2]);
  if (!email.success) throw new Error("Give the owner's email address: npm run owner:authorize -- name@example.com");
  const site = (process.argv[3] ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");

  const result = await authorizeOwner(db, email.data);
  if (result.status === "already") console.log(`${email.data} is already an active super admin. Nothing changed.`);
  if (result.status === "promoted") console.log(`${email.data} is now a super admin. Their password was not changed.`);
  if (result.status === "invited") {
    console.log(`No account uses ${email.data} yet. This link works once and expires in ${OWNER_INVITE_HOURS} hours:\n${site}/invitation?token=${result.token}`);
  }
});
