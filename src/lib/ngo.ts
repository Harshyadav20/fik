import "server-only";
import { and, asc, desc, eq, gt, ilike, inArray, lte, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db, type Executor } from "@/db";
import { ngos, ngoMemberships, ngoProgrammes, ngoProgrammeUpdates } from "@/db/schema";
import { forbidden, notFound } from "./api";
import { CAMPAIGN_KINDS } from "./campaigns";
import { parseLocal } from "./time";
import type { SessionUser } from "./session";

export const ngoSchema = z.object({
  name: z.string().trim().min(2).max(120),
  summary: z.string().trim().min(10).max(2000),
  city: z.string().trim().min(2).max(100),
  website: z.preprocess((v) => v === "" || v === undefined ? null : v, z.url({ protocol: /^https$/ }).max(500).nullable()),
});
export const createNgoSchema = ngoSchema.extend({
  status: z.enum(["active", "pending"]).default("active"),
  managerEmail: z.preprocess((v) => (v === "" ? undefined : v), z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.")).optional()),
});
export const membershipSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  isActive: z.boolean(),
});
const dateTime = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Choose a date and time.").transform(parseLocal).refine(d => !Number.isNaN(d.getTime()), "Choose a valid date.");
export const programmeFields = z.object({
  kind: z.enum(CAMPAIGN_KINDS, { error: "Choose a category." }),
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(10).max(3000),
  venue: z.string().trim().min(2).max(120),
  address: z.string().trim().min(5).max(300),
  city: z.string().trim().min(2).max(100),
  mapUrl: ngoSchema.shape.website,
  accepts: z.string().trim().max(300).transform(v => v || null).nullish(),
  startsAt: dateTime,
  endsAt: dateTime,
});
export const createProgrammeSchema = programmeFields.extend({ ngoId: z.uuid(), status: z.enum(["draft", "published"]).default("draft") });
export const updateProgrammeSchema = programmeFields.extend({ status: z.enum(["draft", "published", "completed", "cancelled"]) });
export const programmeUpdateSchema = z.object({
  text: z.string().trim().min(3).max(1500),
  consent: z.boolean().optional(),
});
export const certificateRequestSchema = z.object({
  email: membershipSchema.shape.email,
  participated: z.literal(true, { error: "Confirm this person participated." }),
});
export const certificateReviewSchema = z.object({status: z.enum(["approved", "revoked"])});

export type Ngo = typeof ngos.$inferSelect;
export type Programme = typeof ngoProgrammes.$inferSelect;
export type ProgrammeKind = Programme["kind"];

export async function managedNgos(user: SessionUser) {
  if (user.role === "super_admin") return db.select().from(ngos).orderBy(asc(ngos.name));
  const rows = await db.select({ngo: ngos}).from(ngoMemberships)
    .innerJoin(ngos, eq(ngos.id, ngoMemberships.ngoId))
    .where(and(eq(ngoMemberships.userId, user.id), eq(ngoMemberships.isActive, true), eq(ngos.status, "active")))
    .orderBy(asc(ngos.name));
  return rows.map(r => r.ngo);
}

export async function requireManagedNgo(user: SessionUser, ngoId: string, tx: Executor = db): Promise<Ngo> {
  const [ngo] = await tx.select().from(ngos).where(eq(ngos.id, ngoId)).limit(1);
  if (!ngo) throw notFound("NGO");
  if (user.role === "super_admin") return ngo;
  const [membership] = await tx.select({ id: ngoMemberships.id }).from(ngoMemberships)
    .where(and(eq(ngoMemberships.ngoId, ngoId), eq(ngoMemberships.userId, user.id), eq(ngoMemberships.isActive, true))).limit(1);
  if (!membership || ngo.status !== "active") throw forbidden();
  return ngo;
}

export async function getManagedProgramme(user: SessionUser, id: string, tx: Executor = db) {
  const [programme] = await tx.select().from(ngoProgrammes).where(eq(ngoProgrammes.id, id)).limit(1);
  if (!programme) throw notFound("Campaign");
  await requireManagedNgo(user, programme.ngoId, tx);
  return programme;
}

export const publicNgoPredicate = eq(ngos.status, "active");
export const publicProgrammePredicate = and(publicNgoPredicate, inArray(ngoProgrammes.status, ["published", "completed", "cancelled"]));

/** NGOs this person will manage once an administrator approves them. */
export async function waitingNgos(userId: string) {
  return db.select({ id: ngos.id, name: ngos.name }).from(ngoMemberships)
    .innerJoin(ngos, eq(ngos.id, ngoMemberships.ngoId))
    .where(and(eq(ngoMemberships.userId, userId), eq(ngoMemberships.isActive, true), eq(ngos.status, "pending")))
    .orderBy(asc(ngos.name));
}

const publicNgo = { id: ngos.id, name: ngos.name, slug: ngos.slug, city: ngos.city };
/** The newest photo an authorised manager posted, used as the campaign's picture. */
const latestPhoto = sql<string | null>`(
  select u.photo_url from ngo_programme_updates u
  where u.programme_id = ${ngoProgrammes.id} and u.photo_url is not null order by u.created_at desc limit 1
)`;

export type CampaignFilters = { kind?: ProgrammeKind; ngoId?: string; city?: string; q?: string; when?: "open" | "past"; limit?: number };
export type PublicCampaign = Awaited<ReturnType<typeof listPublicProgrammes>>[number];

export async function listPublicProgrammes({ kind, ngoId, city, q, when, limit = 100 }: CampaignFilters = {}) {
  const now = new Date();
  const like = q && `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  return db.select({ programme: ngoProgrammes, ngo: publicNgo, photo: latestPhoto })
    .from(ngoProgrammes).innerJoin(ngos, eq(ngos.id, ngoProgrammes.ngoId))
    .where(and(
      publicProgrammePredicate,
      kind ? eq(ngoProgrammes.kind, kind) : undefined,
      ngoId ? eq(ngoProgrammes.ngoId, ngoId) : undefined,
      city ? eq(sql`lower(${ngoProgrammes.city})`, city.toLowerCase()) : undefined,
      like ? or(ilike(ngoProgrammes.title, like), ilike(ngoProgrammes.venue, like), ilike(ngoProgrammes.address, like), ilike(ngos.name, like)) : undefined,
      // Upcoming cancellations stay in the open list so nobody travels for nothing.
      when === "open" ? and(gt(ngoProgrammes.endsAt, now), inArray(ngoProgrammes.status, ["published", "cancelled"])) : undefined,
      when === "past" ? or(lte(ngoProgrammes.endsAt, now), eq(ngoProgrammes.status, "completed")) : undefined,
    ))
    .orderBy(when === "open" ? asc(ngoProgrammes.startsAt) : desc(ngoProgrammes.startsAt)).limit(limit);
}

/** Cities that have a public campaign, for the directory filter. */
export async function campaignCities() {
  const rows = await db.selectDistinct({ city: ngoProgrammes.city }).from(ngoProgrammes)
    .innerJoin(ngos, eq(ngos.id, ngoProgrammes.ngoId)).where(publicProgrammePredicate);
  const byName = new Map(rows.map((r) => [r.city.toLowerCase(), r.city]));
  return [...byName.values()].sort((a, b) => a.localeCompare(b));
}

export async function getPublicProgramme(id: string, kind?: ProgrammeKind) {
  if (!z.uuid().safeParse(id).success) return null;
  const [row] = await db.select({ programme: ngoProgrammes, ngo: publicNgo, photo: latestPhoto })
    .from(ngoProgrammes).innerJoin(ngos, eq(ngos.id, ngoProgrammes.ngoId))
    .where(and(publicProgrammePredicate, eq(ngoProgrammes.id, id), kind ? eq(ngoProgrammes.kind, kind) : undefined)).limit(1);
  return row ?? null;
}

export async function listProgrammeUpdates(id: string) {
  return db.select({id: ngoProgrammeUpdates.id, text: ngoProgrammeUpdates.text, photoUrl: ngoProgrammeUpdates.photoUrl, createdAt: ngoProgrammeUpdates.createdAt})
    .from(ngoProgrammeUpdates).where(eq(ngoProgrammeUpdates.programmeId, id)).orderBy(desc(ngoProgrammeUpdates.createdAt)).limit(100);
}
