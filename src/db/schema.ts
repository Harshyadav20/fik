import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/* -------------------------------------------------------------------------- */
/* Enums                                                                      */
/* -------------------------------------------------------------------------- */

export const roleEnum = pgEnum("role", ["volunteer", "coordinator", "super_admin"]);

export const activityKindEnum = pgEnum("activity_kind", [
  "blood_donation",
  "beach_cleanup",
  "plastic_collection",
  "clothes_recycling",
  "tree_distribution",
  "water_harvesting",
  "other",
]);

export const eventStatusEnum = pgEnum("event_status", ["draft", "published", "completed", "cancelled"]);
export const registrationStatusEnum = pgEnum("registration_status", ["pending", "approved", "rejected", "cancelled"]);
export const registrationRoleEnum = pgEnum("registration_role", ["participant", "volunteer"]);
export const applicationStatusEnum = pgEnum("application_status", ["pending", "approved", "rejected"]);
export const donationTypeEnum = pgEnum("donation_type", ["clothes", "plastic", "money", "other"]);
export const donationStatusEnum = pgEnum("donation_status", ["pledged", "received", "cancelled"]);
export const mediaTypeEnum = pgEnum("media_type", ["photo", "video"]);
export const certificateStatusEnum = pgEnum("certificate_status", ["pending", "approved", "revoked"]);

export const metricEnum = pgEnum("impact_metric", [
  "waste_collected_kg",
  "plastic_collected_kg",
  "plastic_recycled_kg",
  "clothes_collected",
  "clothes_distributed",
  "clothes_recycled",
  "trees_distributed",
  "trees_planted",
  "trees_surviving",
]);

const id = () => uuid("id").primaryKey().defaultRandom();
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

/* -------------------------------------------------------------------------- */
/* Accounts                                                                   */
/* -------------------------------------------------------------------------- */

export const users = pgTable(
  "users",
  {
    id: id(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    role: roleEnum("role").notNull().default("volunteer"),
    isActive: boolean("is_active").notNull().default(true),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("users_email_key").on(t.email),
    index("users_role_idx").on(t.role),
    index("users_created_at_idx").on(t.createdAt),
    check("users_email_lowercase", sql`${t.email} = lower(${t.email})`),
  ],
).enableRLS();

/** Stable Google subject linked to one EcoCare account. Never infer identity from matching email alone. */
export const googleOAuthIdentities = pgTable("google_oauth_identities", {
  subject: text("subject").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("google_oauth_identities_user_key").on(t.userId)]).enableRLS();

export const profiles = pgTable("profiles", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  phone: text("phone"),
  city: text("city"),
  address: text("address"),
  bloodGroup: text("blood_group"),
  emergencyContact: text("emergency_contact"),
  skills: text("skills"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}).enableRLS();

/** Only a SHA-256 of the session token is stored, so a leaked table cannot be used to sign in. */
export const sessions = pgTable(
  "sessions",
  {
    tokenHash: text("token_hash").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("sessions_user_idx").on(t.userId), index("sessions_expires_idx").on(t.expiresAt)],
).enableRLS();

export const passwordResets = pgTable(
  "password_resets",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("password_resets_token_key").on(t.tokenHash), index("password_resets_user_idx").on(t.userId)],
).enableRLS();

export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
}).enableRLS();

/* -------------------------------------------------------------------------- */
/* Activities, centres and events                                             */
/* -------------------------------------------------------------------------- */

export type ContentBlock = { title: string; body: string };

export const activities = pgTable(
  "activities",
  {
    id: id(),
    slug: text("slug").notNull(),
    kind: activityKindEnum("kind").notNull().default("other"),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    description: text("description").notNull(),
    imageUrl: text("image_url"),
    /** What the programme involves, in order. */
    steps: jsonb("steps").$type<ContentBlock[]>().notNull().default([]),
    /** Awareness and preparation material. */
    guidance: jsonb("guidance").$type<ContentBlock[]>().notNull().default([]),
    isPublished: boolean("is_published").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("activities_slug_key").on(t.slug), index("activities_kind_idx").on(t.kind)],
).enableRLS();

export const collectionCentres = pgTable(
  "collection_centres",
  {
    id: id(),
    name: text("name").notNull(),
    address: text("address").notNull(),
    city: text("city").notNull(),
    phone: text("phone"),
    openingHours: text("opening_hours"),
    acceptsPlastic: boolean("accepts_plastic").notNull().default(false),
    acceptsClothes: boolean("accepts_clothes").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("centres_active_idx").on(t.isActive)],
).enableRLS();

export const events = pgTable(
  "events",
  {
    id: id(),
    slug: text("slug").notNull(),
    activityId: uuid("activity_id")
      .notNull()
      .references(() => activities.id, { onDelete: "restrict" }),
    title: text("title").notNull(),
    description: text("description").notNull(),
    venue: text("venue").notNull(),
    location: text("location").notNull(),
    mapUrl: text("map_url"),
    /** The hospital, blood bank or other organisation responsible alongside us. */
    partnerName: text("partner_name"),
    imageUrl: text("image_url"),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    capacity: integer("capacity").notNull(),
    status: eventStatusEnum("status").notNull().default("draft"),
    progressNote: text("progress_note"),
    coordinatorId: uuid("coordinator_id").references(() => users.id, { onDelete: "set null" }),
    createdById: uuid("created_by_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("events_slug_key").on(t.slug),
    index("events_status_starts_idx").on(t.status, t.startsAt),
    index("events_activity_idx").on(t.activityId),
    index("events_coordinator_idx").on(t.coordinatorId),
    check("events_capacity_positive", sql`${t.capacity} > 0`),
    check("events_ends_after_start", sql`${t.endsAt} > ${t.startsAt}`),
  ],
).enableRLS();

/** Answers that only apply to some activities. */
export type RegistrationDetails = { bloodGroup?: string; saplings?: number };

export const registrations = pgTable(
  "registrations",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    role: registrationRoleEnum("role").notNull().default("participant"),
    status: registrationStatusEnum("status").notNull().default("pending"),
    details: jsonb("details").$type<RegistrationDetails>().notNull().default({}),
    note: text("note"),
    reviewedById: uuid("reviewed_by_id").references(() => users.id, { onDelete: "set null" }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("registrations_user_event_key").on(t.userId, t.eventId),
    index("registrations_event_status_idx").on(t.eventId, t.status),
    index("registrations_created_at_idx").on(t.createdAt),
  ],
).enableRLS();

/** Attendance: one row per registration once a coordinator records who came. */
export const volunteerRecords = pgTable(
  "volunteer_records",
  {
    id: id(),
    registrationId: uuid("registration_id")
      .notNull()
      .references(() => registrations.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    attended: boolean("attended").notNull(),
    hours: numeric("hours", { precision: 5, scale: 1, mode: "number" }).notNull().default(0),
    note: text("note"),
    recordedById: uuid("recorded_by_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("volunteer_records_registration_key").on(t.registrationId),
    index("volunteer_records_user_idx").on(t.userId),
    index("volunteer_records_event_idx").on(t.eventId),
    check("volunteer_records_hours_range", sql`${t.hours} >= 0`),
  ],
).enableRLS();

export const volunteerApplications = pgTable(
  "volunteer_applications",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    interests: jsonb("interests").$type<string[]>().notNull().default([]),
    availability: text("availability").notNull(),
    motivation: text("motivation"),
    status: applicationStatusEnum("status").notNull().default("pending"),
    reviewedById: uuid("reviewed_by_id").references(() => users.id, { onDelete: "set null" }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("volunteer_applications_user_key").on(t.userId),
    index("volunteer_applications_status_idx").on(t.status),
  ],
).enableRLS();

/* -------------------------------------------------------------------------- */
/* Donations and impact                                                       */
/* -------------------------------------------------------------------------- */

export const donations = pgTable(
  "donations",
  {
    id: id(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    donorName: text("donor_name").notNull(),
    donorPhone: text("donor_phone"),
    donorEmail: text("donor_email"),
    type: donationTypeEnum("type").notNull(),
    /** Clothing type, plastic type or a free description. */
    category: text("category"),
    /** Kilograms for plastic, pieces for clothes, rupees for money. */
    quantity: numeric("quantity", { precision: 12, scale: 2, mode: "number" }).notNull(),
    centreId: uuid("centre_id").references(() => collectionCentres.id, { onDelete: "set null" }),
    status: donationStatusEnum("status").notNull().default("pledged"),
    note: text("note"),
    receivedAt: timestamp("received_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("donations_user_idx").on(t.userId),
    index("donations_type_status_idx").on(t.type, t.status),
    check("donations_quantity_positive", sql`${t.quantity} > 0`),
  ],
).enableRLS();

/**
 * The single source for every impact figure on the site. Receiving a donation or
 * recording a sapling handover writes a linked row here, so totals are only ever
 * summed from one place.
 */
export const impactRecords = pgTable(
  "impact_records",
  {
    id: id(),
    metric: metricEnum("metric").notNull(),
    quantity: numeric("quantity", { precision: 12, scale: 2, mode: "number" }).notNull(),
    category: text("category"),
    recordedOn: timestamp("recorded_on", { withTimezone: true }).notNull().defaultNow(),
    eventId: uuid("event_id").references(() => events.id, { onDelete: "cascade" }),
    centreId: uuid("centre_id").references(() => collectionCentres.id, { onDelete: "set null" }),
    donationId: uuid("donation_id").references(() => donations.id, { onDelete: "cascade" }),
    registrationId: uuid("registration_id").references(() => registrations.id, { onDelete: "cascade" }),
    note: text("note"),
    recordedById: uuid("recorded_by_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("impact_records_donation_key").on(t.donationId),
    uniqueIndex("impact_records_registration_key").on(t.registrationId),
    index("impact_records_metric_date_idx").on(t.metric, t.recordedOn),
    index("impact_records_event_idx").on(t.eventId),
    check("impact_records_quantity_positive", sql`${t.quantity} > 0`),
  ],
).enableRLS();

/* -------------------------------------------------------------------------- */
/* Gallery, certificates, notifications, messages, audit                      */
/* -------------------------------------------------------------------------- */

export const gallery = pgTable(
  "gallery",
  {
    id: id(),
    type: mediaTypeEnum("type").notNull().default("photo"),
    url: text("url").notNull(),
    /** Storage key, used to remove the file when the item is deleted. */
    storageKey: text("storage_key"),
    caption: text("caption").notNull(),
    activityId: uuid("activity_id").references(() => activities.id, { onDelete: "set null" }),
    eventId: uuid("event_id").references(() => events.id, { onDelete: "set null" }),
    isPublished: boolean("is_published").notNull().default(true),
    uploadedById: uuid("uploaded_by_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [
    index("gallery_published_idx").on(t.isPublished, t.createdAt),
    index("gallery_activity_idx").on(t.activityId),
    index("gallery_event_idx").on(t.eventId),
  ],
).enableRLS();

export const certificates = pgTable(
  "certificates",
  {
    id: id(),
    number: text("number").notNull(),
    registrationId: uuid("registration_id")
      .notNull()
      .references(() => registrations.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** Copied when issued so later edits to the profile or event do not change it. */
    recipientName: text("recipient_name").notNull(),
    eventTitle: text("event_title").notNull(),
    eventDate: timestamp("event_date", { withTimezone: true }).notNull(),
    status: certificateStatusEnum("status").notNull().default("pending"),
    requestedById: uuid("requested_by_id").references(() => users.id, { onDelete: "set null" }),
    approvedById: uuid("approved_by_id").references(() => users.id, { onDelete: "set null" }),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("certificates_number_key").on(t.number),
    uniqueIndex("certificates_registration_key").on(t.registrationId),
    index("certificates_user_idx").on(t.userId),
    index("certificates_status_idx").on(t.status),
  ],
).enableRLS();

export const notifications = pgTable(
  "notifications",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    body: text("body").notNull(),
    link: text("link"),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("notifications_user_idx").on(t.userId, t.createdAt)],
).enableRLS();

export const contactMessages = pgTable(
  "contact_messages",
  {
    id: id(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    subject: text("subject").notNull(),
    message: text("message").notNull(),
    handledAt: timestamp("handled_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("contact_messages_created_idx").on(t.createdAt)],
).enableRLS();

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: id(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    entity: text("entity").notNull(),
    entityId: text("entity_id"),
    details: jsonb("details").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: createdAt(),
  },
  (t) => [index("audit_logs_created_idx").on(t.createdAt), index("audit_logs_actor_idx").on(t.actorId)],
).enableRLS();

export const siteSettings = pgTable("site_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedById: uuid("updated_by_id").references(() => users.id, { onDelete: "set null" }),
  updatedAt: updatedAt(),
}).enableRLS();

/* -------------------------------------------------------------------------- */
/* Relations                                                                  */
/* -------------------------------------------------------------------------- */

export const usersRelations = relations(users, ({ one, many }) => ({
  profile: one(profiles, { fields: [users.id], references: [profiles.userId] }),
  application: one(volunteerApplications, { fields: [users.id], references: [volunteerApplications.userId] }),
  registrations: many(registrations, { relationName: "registrant" }),
}));
export const profilesRelations = relations(profiles, ({ one }) => ({
  user: one(users, { fields: [profiles.userId], references: [users.id] }),
}));
export const activitiesRelations = relations(activities, ({ many }) => ({
  events: many(events),
  gallery: many(gallery),
}));
export const eventsRelations = relations(events, ({ one, many }) => ({
  activity: one(activities, { fields: [events.activityId], references: [activities.id] }),
  coordinator: one(users, { fields: [events.coordinatorId], references: [users.id] }),
  registrations: many(registrations),
  impact: many(impactRecords),
  gallery: many(gallery),
}));
export const registrationsRelations = relations(registrations, ({ one }) => ({
  user: one(users, { fields: [registrations.userId], references: [users.id], relationName: "registrant" }),
  event: one(events, { fields: [registrations.eventId], references: [events.id] }),
  attendance: one(volunteerRecords, { fields: [registrations.id], references: [volunteerRecords.registrationId] }),
  certificate: one(certificates, { fields: [registrations.id], references: [certificates.registrationId] }),
}));
export const impactRelations = relations(impactRecords, ({ one }) => ({
  event: one(events, { fields: [impactRecords.eventId], references: [events.id] }),
  centre: one(collectionCentres, { fields: [impactRecords.centreId], references: [collectionCentres.id] }),
}));
export const galleryRelations = relations(gallery, ({ one }) => ({
  activity: one(activities, { fields: [gallery.activityId], references: [activities.id] }),
  event: one(events, { fields: [gallery.eventId], references: [events.id] }),
}));
export const donationsRelations = relations(donations, ({ one }) => ({
  centre: one(collectionCentres, { fields: [donations.centreId], references: [collectionCentres.id] }),
}));
export const applicationsRelations = relations(volunteerApplications, ({ one }) => ({
  user: one(users, { fields: [volunteerApplications.userId], references: [users.id] }),
}));

export type User = typeof users.$inferSelect;
export type Role = User["role"];
export type Activity = typeof activities.$inferSelect;
export type EventRow = typeof events.$inferSelect;
export type Metric = (typeof metricEnum.enumValues)[number];

/* NGO partner programmes. Membership is separate from the site's global roles;
 * a volunteer can manage an assigned NGO without gaining coordinator/admin privileges. */
export const ngoStatusEnum = pgEnum("ngo_status", ["active", "inactive", "pending"]);
export const ngoProgrammeKindEnum = pgEnum("ngo_programme_kind", [
  "competition",
  "donation_drive",
  "blood_donation",
  "community_cleanup",
  "plastic_recycling",
  "clothing_food_aid",
  "plantation",
  "water_harvesting",
  "education_training",
  "health_wellness",
  "awareness",
  "other",
]);
export const ngoProgrammeStatusEnum = pgEnum("ngo_programme_status", ["draft", "published", "completed", "cancelled"]);

export const ngos = pgTable("ngos", {
  id: id(),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  summary: text("summary").notNull(),
  city: text("city").notNull(),
  website: text("website"),
  status: ngoStatusEnum("status").notNull().default("active"),
  approvedById: uuid("approved_by_id").references(() => users.id, { onDelete: "set null" }),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  uniqueIndex("ngos_slug_key").on(t.slug),
  index("ngos_status_idx").on(t.status),
]).enableRLS();

export const ngoMemberships = pgTable("ngo_memberships", {
  id: id(),
  ngoId: uuid("ngo_id").notNull().references(() => ngos.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  uniqueIndex("ngo_memberships_ngo_user_key").on(t.ngoId, t.userId),
  index("ngo_memberships_user_idx").on(t.userId),
]).enableRLS();

export const ngoProgrammes = pgTable("ngo_programmes", {
  id: id(),
  ngoId: uuid("ngo_id").notNull().references(() => ngos.id, { onDelete: "restrict" }),
  kind: ngoProgrammeKindEnum("kind").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  venue: text("venue").notNull(),
  address: text("address").notNull(),
  city: text("city").notNull(),
  mapUrl: text("map_url"),
  accepts: text("accepts"),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  status: ngoProgrammeStatusEnum("status").notNull().default("draft"),
  createdById: uuid("created_by_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  index("ngo_programmes_ngo_idx").on(t.ngoId),
  index("ngo_programmes_public_idx").on(t.kind, t.status, t.startsAt),
  check("ngo_programmes_date_order", sql`${t.endsAt} > ${t.startsAt}`),
]).enableRLS();

export const ngoProgrammeUpdates = pgTable("ngo_programme_updates", {
  id: id(),
  programmeId: uuid("programme_id").notNull().references(() => ngoProgrammes.id, { onDelete: "cascade" }),
  text: text("text").notNull(),
  photoUrl: text("photo_url"),
  storageKey: text("storage_key"),
  createdById: uuid("created_by_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
}, (t) => [index("ngo_updates_programme_time_idx").on(t.programmeId, t.createdAt)]).enableRLS();

export const ngoCertificates = pgTable("ngo_certificates", {
  id: id(),
  number: text("number").notNull(),
  programmeId: uuid("programme_id").notNull().references(() => ngoProgrammes.id, { onDelete: "restrict" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  recipientName: text("recipient_name").notNull(),
  eventTitle: text("event_title").notNull(),
  eventDate: timestamp("event_date", { withTimezone: true }).notNull(),
  status: certificateStatusEnum("status").notNull().default("pending"),
  requestedById: uuid("requested_by_id").references(() => users.id, { onDelete: "set null" }),
  approvedById: uuid("approved_by_id").references(() => users.id, { onDelete: "set null" }),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  createdAt: createdAt(),
}, (t) => [
  uniqueIndex("ngo_certificates_number_key").on(t.number),
  uniqueIndex("ngo_certificates_programme_user_key").on(t.programmeId, t.userId),
  index("ngo_certificates_user_idx").on(t.userId),
]).enableRLS();

export const invitationPurposeEnum = pgEnum("invitation_purpose", ["owner", "ngo_manager"]);

/**
 * Permission for one exact email address to take up one role. Only a SHA-256 of the
 * token is stored, so the link cannot be recovered after it has been shown once.
 */
export const invitations = pgTable("invitations", {
  id: id(),
  purpose: invitationPurposeEnum("purpose").notNull(),
  email: text("email").notNull(),
  ngoId: uuid("ngo_id").references(() => ngos.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  acceptedAt: timestamp("accepted_at", { withTimezone: true }),
  acceptedById: uuid("accepted_by_id").references(() => users.id, { onDelete: "set null" }),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  createdById: uuid("created_by_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
}, (t) => [
  uniqueIndex("invitations_token_key").on(t.tokenHash),
  uniqueIndex("invitations_open_ngo_key").on(t.ngoId, t.email).where(sql`${t.acceptedAt} is null and ${t.revokedAt} is null`),
  index("invitations_email_idx").on(t.email),
  check("invitations_email_lowercase", sql`${t.email} = lower(${t.email})`),
  check("invitations_ngo_matches_purpose", sql`(${t.purpose} = 'ngo_manager') = (${t.ngoId} is not null)`),
]).enableRLS();
