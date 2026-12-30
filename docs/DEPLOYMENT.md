# Deploying to Netlify

## 1. Prepare the database and first admin

Follow [Supabase and login setup](SUPABASE.md) on your computer. It leaves the database ready, with an admin account you can already log in to.

Each page makes several database queries, so keep the database close to Netlify's functions. Netlify shows their region in the project's function settings. Pick the nearest Supabase region when you create the project, because it cannot be changed later.

## 2. Connect the repository

1. In Netlify, choose **Add new project > Import an existing project** and select this repository.
2. Leave the build settings alone. `netlify.toml` sets the build command, publish folder, Node version and Next.js plugin.
3. Add the environment variables below before the first deploy.

| Variable | Needed | Value |
|---|---|---|
| `DATABASE_URL` | Yes | Supabase transaction pooler address (port 6543) |
| `DATABASE_URL_UNPOOLED` | Yes | Supabase session pooler address (port 5432), used for migrations |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | For photo uploads | Same values as in your `.env`. The three `CLOUDINARY_*` variables work instead |
| `RESEND_API_KEY`, `EMAIL_FROM` | For password reset emails | From [resend.com](https://resend.com), with a verified sending domain |
| `NEXT_PUBLIC_SITE_URL` | With a custom domain | For example `https://www.example.org` |

Do not set `NODE_ENV`, `UPLOAD_DRIVER`, `ALLOW_EMBED` or `SESSION_COOKIE_SAMESITE` on Netlify. Setting `NODE_ENV=production` there makes npm skip tools the build needs.

Variables are read when a deploy is built, so redeploy after changing one.

## 3. Deploy

Production deploys run `npm run db:migrate` and then `npm run build`. If a migration fails, the deploy stops and the current site stays up.

## 4. Check it

- [ ] The home page shows all six activities.
- [ ] You can log in as the admin and reach `/admin`.
- [ ] A new sign-up lands in the volunteer dashboard and cannot open `/admin`.
- [ ] A test photo uploads to the gallery, if storage is set.
- [ ] A password reset email arrives, if Resend is set.
- [ ] Reports download as CSV and PDF.

The **Website settings** page tells you which optional services are not connected.

## Changing the database later

1. Edit `src/db/schema.ts`.
2. Run `npm run db:generate` and read the new SQL file in `drizzle/`.
3. Run `npm run db:migrate` locally and test.
4. Commit the schema and migration together. The next production deploy applies it.

Migrations only move forward. Before a risky one, take a backup with `pg_dump` and the session pooler address.

## Preview deploys

Preview deploys do not migrate, but they use whatever `DATABASE_URL` they are given. In Netlify, set a different value for the **Deploy Previews** context, pointing at a separate Supabase project, so testing never touches live data.

## If something goes wrong

| Symptom | Likely cause |
|---|---|
| `DATABASE_URL is not set` | The variable is missing, or is not available to both builds and functions |
| `relation "..." does not exist` | Migrations have not run on that database |
| The home page has no activities | `npm run setup` has not been run |
| "Photo uploads are off" in settings | `SUPABASE_URL` or `SUPABASE_SECRET_KEY` is missing |
| No reset email | Resend variables are missing or the domain is not verified. An admin can create a link from **Users** |
| The site stops working after a quiet week | Supabase paused the free project. Restore it in the dashboard |
