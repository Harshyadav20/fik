# EcoCare Mission — deployment handoff for Harsh Yadav

## What is ready

- Public NGO website, six initiatives, event discovery and volunteer registration.
- Volunteer and coordinator dashboards, separate NGO partner workspaces, and super-admin controls.
- NGO directory and a public campaign directory with 12 categories; approved managers can publish text and photo updates. Public updates automatically refresh every 30 seconds.
- NGO certificate requests, super-admin approval/revocation, and recipient-only PDF downloads.
- Google sign-in via Firebase Authentication alongside existing email/password sign-in. Firebase Web App configuration enables the visible Google button; Supabase remains the database.
- PostgreSQL database with four checked-in Drizzle migrations and a production schema already initialized.

## Your new projects (the older Supabase project was not changed)

- [EcoCare Mission Supabase project](https://supabase.com/dashboard/project/nvrzkpsucjopmufwjzug) — Mumbai region, new free project. All 25 app tables have RLS enabled with no public Data API policies; the six activities are seeded. There are **no users, NGO partners, events or certificates** in the live database yet, and no sample passwords. The application accesses data through the authorized server-only PostgreSQL connection.
- [EcoCare Mission Netlify project](https://app.netlify.com/projects/ecocare-mission) — Progod Free team; project created but not published. Planned URL: https://ecocare-mission.netlify.app.

## 1. Extract and configure

Install Node.js 22 (or newer) and open a terminal in the extracted EcoCare_Mission folder.

    npm ci

On Windows PowerShell: Copy-Item .env.example .env
On macOS/Linux: cp .env.example .env

In the **new** Supabase project, click **Connect**. Use the following in .env; replace placeholders locally. If you don't know its database password, reset the database password in **this new project only** before copying both pooler addresses. Do not change the older project's password.

| Variable | Where to get it |
| --- | --- |
| DATABASE_URL | Connect → Transaction pooler, port 6543; replace password placeholder |
| DATABASE_URL_UNPOOLED | Connect → Session pooler, port 5432; replace password placeholder |
| SUPABASE_URL | https://nvrzkpsucjopmufwjzug.supabase.co |
| SUPABASE_SECRET_KEY | Project Settings → API Keys → secret key (not publishable). Needed for durable photos and live uploads. |

Keep secrets private; do not commit .env or .env.local to GitHub. URL-encode reserved characters in the PostgreSQL password.

    npm run setup
    npm run owner:authorize -- you@example.com https://your-site-address
    npm run dev

The setup command verifies already-applied migrations, leaves the six seeded initiatives unchanged, and creates the public photo bucket if Storage settings are present. The last command makes that exact address a super admin. An existing account keeps its password; otherwise it prints a link that works once, for 24 hours, where you choose your own. Run it in a private terminal. (`npm run admin:create` is the interactive alternative.) There are no default passwords. Visit http://localhost:3000 and sign in through /login.

## 2. Enable Google sign-in

Follow [docs/GOOGLE_LOGIN.md](docs/GOOGLE_LOGIN.md). In Firebase Console, register the Web app, enable Google under Authentication > Sign-in method, and authorise the deployed hostname under Authentication > Settings. Add NEXT_PUBLIC_FIREBASE_API_KEY, NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN, NEXT_PUBLIC_FIREBASE_PROJECT_ID, and NEXT_PUBLIC_FIREBASE_APP_ID; optionally set FIREBASE_PROJECT_ID to the same value. No service-account private key is required for the ID token verification.

Administrators use the private `/admin/login` page and NGO partners use `/organisation/login`. Existing accounts link Google after password sign-in at `/google-link`. Live Firebase sign-in requires the real project configuration and an authorised account; the button honestly remains disabled otherwise.

## 3. Deploy to the existing Netlify project

Open [EcoCare Mission in Netlify](https://app.netlify.com/projects/ecocare-mission). Add the database, Storage and Firebase Web App variables from above under Project configuration → Environment variables. Mark secrets private, keep database/pooler credentials server-side, and set scopes to Builds + Functions where available. Set NEXT_PUBLIC_SITE_URL=https://ecocare-mission.netlify.app.

If deploying directly from your terminal:

    npm install -g netlify-cli
    netlify login
    netlify link --id fab264f9-45ff-466d-9be0-6cd337d22123
    netlify deploy --prod

Make sure netlify status shows **ecocare-mission** first. This is a full Next.js app, so do not upload just the public folder. The existing netlify.toml sets the build command and .next output. Check the deployed homepage and signup/login from the live HTTPS URL. Alternatively, connect your own preferred Git repository to the existing project and trigger a deployment there; don't create a duplicate site.

## 4. First real data and college demo

1. Sign in with your admin account; add website contact information.
2. Set up a real NGO partner with its location and website; add its manager by email (an address without an account gets a private one-time link).
3. In /ngo, publish a clearly labelled test campaign and post a timestamped field update and photo (with Storage configured).
4. Check /ngos and /campaigns as a visitor. Request a certificate in the NGO workspace; approve it in Admin → NGO certificates. Verify it is available only to the proper recipient.
5. Check registration, event attendance and reports. Remove demo listings from your live data afterwards or keep them explicitly labelled as samples.

The photos in `public/images` are AI-generated. Replace them with real campaign photos, taken with consent, before launch. See README.md, docs/SUPABASE.md, docs/API.md, docs/DEPLOYMENT.md, docs/NGO.md and docs/GOOGLE_LOGIN.md for more information.
