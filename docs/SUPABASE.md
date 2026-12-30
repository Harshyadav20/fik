# Supabase and login setup

You need Node.js 20.9 or newer and a free [Supabase](https://supabase.com) account.

## 1. Create the project

1. In Supabase, choose **New project**.
2. Pick a region (Mumbai is `ap-south-1`) and set a **database password**. Save it: Supabase does not show it again.

## 2. Copy four values into `.env`

```bash
npm install
cp .env.example .env
```

| Variable | Where to find it |
|---|---|
| `DATABASE_URL` | **Connect** button > **Transaction pooler** (port 6543) |
| `DATABASE_URL_UNPOOLED` | **Connect** button > **Session pooler** (port 5432) |
| `SUPABASE_URL` | The project URL, `https://PROJECT_REF.supabase.co` |
| `SUPABASE_SECRET_KEY` | **Settings > API Keys** > secret key, starting `sb_secret_` |

- Replace `[YOUR-PASSWORD]` in both addresses with your database password.
- Special characters in the password must be encoded: `@` is `%40`, `#` is `%23`, `/` is `%2F`, `:` is `%3A`.
- Do not use the "Direct connection" address. It needs IPv6, which many networks and Netlify lack.
- The secret key has full access to the project. Never commit it, share it or give it a `NEXT_PUBLIC_` name.

## 3. Prepare the database

```bash
npm run setup
```

This creates the tables, adds the six activities and creates the photo bucket. It is safe to run again.

## 4. Create the first admin

```bash
npm run admin:create
```

To let the owner choose their own password on the site instead, run `npm run owner:authorize -- owner@example.com https://your-site-address`. It prints a link that works once, for 24 hours.

`admin:create` asks for a name, email and password. If that email already has an account, it becomes a super admin and keeps its password.

## 5. Log in

```bash
npm run dev
```

Open <http://localhost:3000/login>. Everyone uses the same form and lands in the right dashboard:

| Role | How the account is made | Opens |
|---|---|---|
| Volunteer | Signs up at `/register` | `/dashboard` |
| Coordinator | An admin adds them under **Coordinators**, then sends the one-time link | `/coordinator` |
| Super admin | `npm run admin:create`, or another admin changes their role under **Users** | `/admin` |

To put the site online, continue with [Deploying to Netlify](DEPLOYMENT.md).

## How login works

Accounts live in this project's own `users` table, not in Supabase Authentication, so that page in the Supabase dashboard stays empty. Passwords are hashed with bcrypt and sessions are HTTP-only cookies.

The browser never talks to Supabase directly. Row Level Security is on for every table with no policies, so Supabase's public API key can read nothing. If you add a table, enable it there too: `pgTable(...).enableRLS()`.

## If something goes wrong

| Message | Fix |
|---|---|
| Password rejected | Check the password and encode its special characters. Reset it under **Database > Settings** if needed |
| Host not found, or a timeout | Copy the pooler address again. A free project that has paused must be restored in the Supabase dashboard |
| `relation "..." does not exist` | Run `npm run setup` |
| Photo uploads are off | `SUPABASE_URL` or `SUPABASE_SECRET_KEY` is empty |
| `SUPABASE_SECRET_KEY holds the publishable key` | Copy the key that starts `sb_secret_` |
| Cannot log in as admin | Run `npm run admin:create` with your email |
| Too many attempts | Wait 15 minutes |

Free Supabase projects pause after about a week of low activity. A paid plan avoids this for a live site.
