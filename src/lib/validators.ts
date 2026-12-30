import { z } from "zod";
import {
  AVAILABILITY,
  BLOOD_GROUPS,
  CLOTHING_CATEGORIES,
  KINDS,
  METRIC_KEYS,
  PLASTIC_CATEGORIES,
} from "./constants";
import type { SettingKey } from "./setting-keys";
import { parseLocal } from "./time";
import { LOGIN_PORTALS } from "./login-portal";

/* Building blocks ---------------------------------------------------------- */

const text = (label: string, max: number, min = 1) =>
  z
    .string({ error: `${label} is required.` })
    .trim()
    .min(min, min === 1 ? `${label} is required.` : `${label} must be at least ${min} characters.`)
    .max(max, `${label} must be ${max} characters or fewer.`);

/** Empty form fields become null. */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use ${max} characters or fewer.`)
    .transform((v) => v || null)
    .nullish();

const blankToNull = (v: unknown) => (v === "" || v === undefined ? null : v);
const optionalId = z.preprocess(blankToNull, z.uuid("Choose a valid option.").nullable());
const phonePattern = /^\+?[0-9][0-9 ()-]{7,17}$/;
const phoneMessage = "Enter a valid phone number.";
const phone = z.string().trim().regex(phonePattern, phoneMessage);
const optionalPhone = z.preprocess(blankToNull, phone.nullable());

const httpsUrl = z.url({ protocol: /^https$/, error: "Enter a full https:// address." }).max(500);
const optionalUrl = z.preprocess(blankToNull, httpsUrl.nullable());
/** Uploaded and bundled images are site-relative; anything else must be https. */
const imageUrl = z.preprocess(
  blankToNull,
  z
    .union([z.string().regex(/^\/(images(\/v3)?|uploads)\/[\w.-]+$/), httpsUrl], { error: "Upload an image or enter an https:// address." })
    .nullable(),
);

const email = z.string({ error: "Email is required." }).trim().toLowerCase().pipe(z.email("Enter a valid email address.").max(254));
export const password = z
  .string({ error: "Password is required." })
  .min(8, "Use at least 8 characters.")
  .refine((v) => new TextEncoder().encode(v).length <= 72, "Use 72 characters or fewer.")
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), "Include at least one letter and one number.");

const localDateTime = (label: string) =>
  z
    .string({ error: `${label} is required.` })
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, `${label} is required.`)
    .transform(parseLocal)
    .refine((d) => !Number.isNaN(d.getTime()), `${label} is not a valid date.`);

const quantity = z.coerce
  .number({ error: "Enter a number." })
  .positive("Must be more than zero.")
  .max(9_999_999, "That number is too large.");
const flag = z.preprocess((v) => (v === "on" || v === "true" ? true : v === "false" ? false : v), z.boolean());


/* Auth --------------------------------------------------------------------- */

export const registerSchema = z.object({
  name: text("Name", 100, 2),
  email,
  phone,
  city: optionalText(80),
  password,
});
/** Name and password for a new account opened through an invitation. */
export const acceptInvitationSchema = z.object({
  token: z.string().min(20).max(100),
  name: text("Name", 100, 2).optional(),
  password: password.refine((v) => v.length >= 12, "Use at least 12 characters for administrator and NGO accounts.").optional(),
});
export const loginSchema = z.object({ email, password: z.string().min(1, "Password is required.").max(200), portal: z.enum(LOGIN_PORTALS).default("standard") });
export const forgotSchema = z.object({ email });
export const resetSchema = z.object({ token: z.string().min(20).max(100), password });
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password.").max(200),
  password,
});

/* Users -------------------------------------------------------------------- */

export const updateMeSchema = z.object({
  name: text("Name", 100, 2),
  phone: optionalPhone,
  city: optionalText(80),
  address: optionalText(300),
  bloodGroup: z.preprocess(blankToNull, z.enum(BLOOD_GROUPS).nullable()),
  emergencyContact: optionalText(120),
  skills: optionalText(300),
});
const role = z.enum(["volunteer", "coordinator", "super_admin"]);
export const createUserSchema = z.object({ name: text("Name", 100, 2), email, phone: optionalPhone, role });
export const updateUserSchema = z.object({ role, isActive: flag });

export const applicationSchema = z.object({
  interests: z.array(z.uuid()).min(1, "Choose at least one activity.").max(20),
  availability: z.enum(AVAILABILITY, { error: "Choose when you are available." }),
  motivation: optionalText(1000),
});
export const reviewSchema = z.object({ status: z.enum(["approved", "rejected"]) });

/* Activities and centres --------------------------------------------------- */

const blocks = z
  .array(z.object({ title: text("Title", 120), body: text("Text", 1500) }))
  .max(12, "Use 12 sections or fewer.");

export const activitySchema = z.object({
  title: text("Title", 120, 3),
  kind: z.enum(KINDS),
  summary: text("Summary", 240, 10),
  description: text("Description", 5000, 20),
  imageUrl,
  steps: blocks.default([]),
  guidance: blocks.default([]),
  isPublished: flag.default(true),
  sortOrder: z.coerce.number().int().min(0).max(1000).default(0),
});

export const centreSchema = z.object({
  name: text("Name", 120, 2),
  address: text("Address", 300, 5),
  city: text("City", 80, 2),
  phone: optionalPhone,
  openingHours: optionalText(120),
  acceptsPlastic: flag.default(false),
  acceptsClothes: flag.default(false),
  isActive: flag.default(true),
});

/* Events and registrations -------------------------------------------------- */

const eventFields = z.object({
  title: text("Title", 140, 3),
  description: text("Description", 5000, 10),
  activityId: z.uuid("Choose an activity."),
  venue: text("Venue", 160, 2),
  location: text("Address", 300, 3),
  mapUrl: optionalUrl,
  partnerName: optionalText(160),
  imageUrl,
  startsAt: localDateTime("Start time"),
  endsAt: localDateTime("End time"),
  capacity: z.coerce.number({ error: "Enter a number." }).int("Use a whole number.").min(1, "At least 1.").max(100_000),
  coordinatorId: optionalId,
});
export const eventSchema = eventFields
  .extend({ status: z.enum(["draft", "published"]).default("draft") })
  .refine((v) => v.endsAt > v.startsAt, { path: ["endsAt"], message: "The end must be after the start." });
export const updateEventSchema = eventFields.extend({
  status: z.enum(["draft", "published", "completed", "cancelled"]),
  progressNote: optionalText(1000),
});

export const registrationSchema = z.object({
  eventId: z.uuid(),
  role: z.enum(["participant", "volunteer"]).default("participant"),
  bloodGroup: z.preprocess(blankToNull, z.enum(BLOOD_GROUPS).nullable()),
  saplings: z.preprocess(blankToNull, z.coerce.number().int().min(1).max(10, "Up to 10 saplings each.").nullable()),
  note: optionalText(500),
});
export const updateRegistrationSchema = z.object({ status: z.enum(["approved", "rejected", "cancelled"]) });
export const attendanceSchema = z.object({
  attended: flag,
  hours: z.preprocess(blankToNull, z.coerce.number().min(0).max(240, "That is too many hours.").nullable()),
  saplings: z.preprocess(blankToNull, z.coerce.number().int().min(0).max(100).nullable()),
});

/* Donations and impact ------------------------------------------------------ */

const donationCategory = z.preprocess(blankToNull, z.enum([...CLOTHING_CATEGORIES, ...PLASTIC_CATEGORIES]).nullable());
export const pledgeSchema = z.object({
  type: z.enum(["clothes", "plastic"]),
  donorName: text("Name", 100, 2),
  donorPhone: phone,
  donorEmail: z.preprocess(blankToNull, email.nullable()),
  category: donationCategory,
  quantity,
  centreId: optionalId,
  note: optionalText(500),
});
export const adminDonationSchema = pledgeSchema.extend({
  type: z.enum(["clothes", "plastic", "money", "other"]),
  donorPhone: optionalPhone,
  category: optionalText(80),
  status: z.enum(["pledged", "received"]).default("received"),
});
export const updateDonationSchema = z.object({
  status: z.enum(["pledged", "received", "cancelled"]),
  quantity,
  centreId: optionalId,
});

export const impactSchema = z.object({
  metric: z.enum(METRIC_KEYS as [string, ...string[]]).transform((v) => v as (typeof METRIC_KEYS)[number]),
  quantity,
  category: optionalText(80),
  recordedOn: z.preprocess(
    blankToNull,
    z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a date.")
      .transform(parseLocal)
      .refine((d) => d.getTime() <= Date.now(), "The date cannot be in the future.")
      .nullable(),
  ),
  eventId: optionalId,
  centreId: optionalId,
  note: optionalText(300),
});

/* Gallery, certificates, settings, contact ---------------------------------- */

export const galleryMetaSchema = z.object({
  caption: text("Caption", 200, 3),
  activityId: optionalId,
  eventId: optionalId,
});
export const videoSchema = galleryMetaSchema.extend({ url: httpsUrl });
export const updateGallerySchema = z.object({ caption: text("Caption", 200, 3), isPublished: flag });

export const issueCertificateSchema = z
  .object({ registrationId: z.uuid().optional(), eventId: z.uuid().optional() })
  .refine((v) => Boolean(v.registrationId) !== Boolean(v.eventId), "Choose either one participant or one event.");
export const updateCertificateSchema = z.object({ status: z.enum(["approved", "revoked"]) });

export const contactSchema = z.object({
  name: text("Name", 100, 2),
  email,
  subject: text("Subject", 150, 3),
  message: text("Message", 3000, 10),
  /** Hidden from people; only bots fill it in. */
  website: z.string().max(200).optional(),
});

const settingText = z.string().trim().max(3000, "Use 3,000 characters or fewer.");
const settingUrl = z.union([z.literal(""), httpsUrl], { error: "Enter a full https:// address." });
export const settingsSchema = z.object({
  announcement: settingText,
  heroHeading: settingText.min(1, "The heading is required."),
  heroText: settingText,
  aboutText: settingText,
  mission: settingText,
  vision: settingText,
  contactEmail: z.union([z.literal(""), z.email()], { error: "Enter a valid email address." }),
  contactPhone: z.union([z.literal(""), phone], { error: phoneMessage }),
  contactAddress: settingText,
  mapUrl: settingUrl,
  facebookUrl: settingUrl,
  instagramUrl: settingUrl,
  youtubeUrl: settingUrl,
} satisfies Record<SettingKey, z.ZodType>);

const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use the form YYYY-MM.");
export const reportRangeSchema = z.object({
  from: month.optional(),
  to: month.optional(),
  format: z.enum(["csv", "pdf"]).default("csv"),
});
