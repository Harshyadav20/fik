# EcoCare Mission

**Social Service and Environmental Sustainability.** *Together for Humanity, Together for Nature.*

A full-stack NGO website with a public site, volunteer accounts, coordinator workspace, approved NGO partner workspaces and a super-admin dashboard. It covers blood donation camps, beach clean-ups, plastic collection, old clothes recycling, free tree distribution and water harvesting training.

Built with Next.js, TypeScript, Tailwind CSS, PostgreSQL (Supabase), Drizzle ORM and Lucide icons, for hosting on Netlify.

- [Start here: your prepared Supabase and Netlify projects](START_HERE.md)
- [Google login](docs/GOOGLE_LOGIN.md)
- [Partner NGO portal](docs/NGO.md)
- [Run it locally](#run-it-locally)
- [Supabase and login setup, step by step](docs/SUPABASE.md)
- [Deploy to Netlify](docs/DEPLOYMENT.md)
- [API reference](docs/API.md)

## Run it locally

You need Node.js 20.9 or newer and a PostgreSQL database. A free Supabase project works: [the setup guide](docs/SUPABASE.md) shows where each value comes from.

```bash
npm install
cp .env.example .env      # then fill in the Supabase values
npm run setup             # creates the tables, the six activities and the photo bucket
npm run admin:create      # asks for a name, email and password
npm run dev               # http://localhost:3000
```

`setup` can be run again safely. It creates no accounts, events or figures, and never overwrites your edits.

`admin:create` is the only way to make the first super admin. There are no default credentials, and public sign-up always creates a volunteer. If the email already has an account, the command promotes it and leaves its password alone.

## First steps as an admin

1. **Website settings:** add your phone, email and address. They stay hidden on the site until you do.
2. **Collection centres:** add drop-off points for plastic and clothes.
3. **Coordinators:** add people. Each gets a one-time link to choose a password, valid for 72 hours.
4. **Events:** create one, assign a coordinator and publish it.
5. Read the **Privacy Policy** and **Terms** pages, which are starting drafts, and have them checked for your organisation.

The illustrations in `public/images` are temporary original replacements for the preview photos. Replace them with consented real photos from your own work.

## Who can do what

| | Volunteer | Coordinator | Super admin |
|---|---|---|---|
| Join events, see history, download certificates | Yes | Yes | Yes |
| Create and run events | | Own events | All |
| Approve registrations, mark attendance | | Own events | All |
| Record results, upload photos | | Own events | All |
| Issue certificates | | Needs approval | Yes |
| Manage donations and collection centres | | | Yes |
| Manage users, roles, activities, settings and reports | | | Yes |

NGO partner managers receive explicit membership from a super admin. They can publish campaigns in 12 categories, post timestamped field updates, and request certificates only for the organisations they manage. The administrator alone approves or revokes certificates. Google sign-in uses Firebase Authentication alongside PostgreSQL password login after the Firebase Web App is configured. Private administrator and NGO entry points are /admin/login and /organisation/login; public menus do not expose them.

## How the numbers work

Every figure on the site and dashboards is calculated from the database.

- Plastic, clothes, trees and similar totals come from campaign results, received donations and sapling handovers. Each donation or handover counts once.
- Event participation counts people marked present, not people who registered.
- Pending and approved registrations both hold a place. The event is locked while a place is taken, so simultaneous sign-ups cannot exceed capacity.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build`, `npm start` | Production build and server |
| `npm run typecheck`, `npm run lint` | Code checks |
| `npm test` | Unit tests |
| `npm run test:api` | API and permission tests (see below) |
| `npm run setup` | Prepare a new database: tables, activities, photo bucket |
| `npm run db:generate` | Create a migration after editing `src/db/schema.ts` |
| `npm run db:migrate` | Apply pending migrations |
| `npm run db:studio` | Browse the database |

### API tests

These run against a live server and **write to its database**, so use a throwaway one. In one terminal:

```bash
export DATABASE_URL=postgres://.../ecocare_test
npm run db:migrate && npm run db:seed && npm run build
UPLOAD_DRIVER=local npm start
```

In another, with the same `DATABASE_URL`, run `npm run test:api`. Set `TEST_BASE_URL` if the server is not on port 3000.

## Project layout

```
drizzle/              SQL migrations
scripts/              setup, migrate, seed and create-admin commands
src/app/(site)/       public pages
src/app/(auth)/       login, register, password pages
src/app/(app)/        volunteer, coordinator and admin dashboards
src/app/api/          API routes
src/components/       shared UI, forms, site and dashboard components
src/db/               Drizzle schema and connection
src/lib/              sessions, permissions, validation, reports, storage, PDF
tests/                unit and API tests
```

## Security

- Passwords are hashed with bcrypt. Sessions are HTTP-only cookies, and only a hash of each token is stored.
- Role and account status are read from the database on every request, so changes apply immediately.
- Input is validated with Zod and queries are parameterised by Drizzle.
- Row Level Security is on for every table, so Supabase's public API exposes nothing.
- Login, sign-up, password reset and public forms are rate limited. Requests from other websites are refused.
- Uploads are checked by content and limited to 4 MB (JPG, PNG or WebP).
- Admin and coordinator actions are recorded in the audit log.

## Known limits

- Certificates use standard PDF fonts, so names must be in Latin letters. Others are skipped with a message.
- Videos are YouTube or Vimeo links, not uploads.
- The site records money donations entered by an admin, but does not take payments.
- Notifications appear in the dashboard. The only email sent is the password reset.

## Recovery note

The site uses the eight original photos in `public/images`. All sample data used for tests was isolated in a throwaway local database; no demo passwords or secrets are included.

## Verification (30 December 2026)

- Production build: passed
- TypeScript typecheck: passed
- ESLint: passed
- Unit and Firebase Google security tests: see the updated verification results
- PostgreSQL-backed end-to-end API tests: 24/24, including protected roles, registration, capacity, attendance, certificates, reports and all authorized pages.
- Google account identity integration: see updated verification results
- NGO programme and certificate integration: 5/5
- Campaigns, invitations, owner activation and tenant separation: 11/11
- Desktop and mobile Chromium smoke checks: passed.
- Total automated tests: 57/57.
- Not checked against live services: Supabase, Google sign-in, hosted photo storage and email. They need your real server environment variables. A cloud database set up before this version also needs `npm run setup` once, to add migration `0004` (campaign categories and invitations).

For a permanent hosted deployment, provision a PostgreSQL database, configure server-only environment variables and create your own administrator.
