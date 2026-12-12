# TSERKITA

Classroom monitoring and reservation system for the **IT Building of DOrSU – FACET**
(2 floors, Rooms 101–104 and 201–205).

- Live room board: Occupied, Available, Scheduled and Reserved, updated in real time.
- Instructors occupy and release rooms with a confirmation step, reserve rooms, and release single class meetings.
- Students get a view-only room board and the instructor directory.
- The Dean (one administrator) manages rooms, schedules, courses and terms, instructors, students and settings, and can review occupancy and the activity log.

Stack: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn/ui-style components
(Radix), Phosphor Icons, Motion, Supabase (Auth, Postgres + RLS, Realtime, Storage), `@supabase/ssr`,
Zod, React Hook Form. It deploys on Vercel.

See also [PROJECT_REQUIREMENTS.md](PROJECT_REQUIREMENTS.md) and [DEVELOPMENT_PROGRESS.md](DEVELOPMENT_PROGRESS.md).

---

## 1. Requirements

- Node.js 20.9 or newer (22 or 24 recommended)
- A Supabase project. This app already runs against the project named **tserkita**.

## 2. Environment variables

Copy `.env.example` to `.env.local` and fill it in:

| Variable | Where to find it | Exposed to browser? |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Dashboard → Project Settings → Data API | yes (public) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Dashboard → Project Settings → API Keys → Publishable key | yes (public, protected by RLS) |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` locally, your Vercel URL in production | yes |
| `SUPABASE_SECRET_KEY` | Dashboard → Project Settings → API Keys → **Secret keys** | **NO: server only** |

`SUPABASE_SECRET_KEY` is optional, but without it the admin cannot **create instructor logins** or
**reset passwords** from the app. Everything else works. It is read only in server code
(`src/lib/supabase/admin.ts`, which imports `server-only`). Never prefix it with `NEXT_PUBLIC_`,
and never commit it. `.env.local` is already git-ignored.

## 3. Database

The live **tserkita** project already has the complete schema. `supabase/migrations/` holds
the same migrations exported from it, in order, so you can rebuild a fresh project:

```bash
npx supabase link --project-ref <your-project-ref>
```

```bash
npx supabase db push
```

You can also paste each file, in order, into the Dashboard SQL editor.

The migrations create the IT Building, both floors, the 9 rooms and the default settings. They also need
the `pg_cron` extension enabled (Dashboard → Database → Extensions), which the maintenance job uses.
The current **sample** instructors and schedules (every one marked `is_sample = true` and shown
with a "Sample" badge) live only in the existing project and are **not** in the migrations.
Delete them from **Settings → Sample data** once real data is entered.

### Supabase Auth settings (Dashboard → Authentication → URL Configuration)

- **Site URL**: your production URL, for example `https://tserkita.vercel.app`
- **Redirect URLs**: add `http://localhost:3000/**` and `https://<your-domain>/**`

Supabase's built-in email sender only delivers to members of your Supabase organization, and only a
few emails per hour. For students to receive sign-up confirmations and password-reset emails, set up
**custom SMTP** (Dashboard → Authentication → Emails → SMTP Settings).

Recommended: turn on **Leaked password protection** (Authentication → Policies) if your plan includes it.

## 4. The administrator (Dean)

The system allows exactly **one** admin. A unique index enforces this.

- An admin account **already exists** in the tserkita project. Sign in with that account.
- For a brand-new project, first create the account: have the Dean sign up, or add the user in
  Dashboard → Authentication → Users. Then run this once in the SQL editor:

  ```sql
  select public.promote_to_admin('dean@dorsu.edu.ph');
  ```

  To hand the role to another person, demote the old admin first, because only one admin is allowed:
  `update public.profiles set role = 'student' where role = 'admin';`, then promote the new one.

### Accounts

| Role | How the account is created |
| --- | --- |
| Admin | `promote_to_admin` (above) |
| Instructor | Admin → **Instructors** → add the instructor → **Create login**. The app shows a one-time temporary password (requires `SUPABASE_SECRET_KEY`). The instructor must change it at first sign-in. |
| Student | Self sign-up at `/signup` with an `@dorsu.edu.ph` address (domain set in **Settings**), confirmed by email. |

## 5. Run locally

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:3000. Other scripts:

```bash
npm run lint
```

```bash
npm run build && npm start
```

## 6. Deploy to Vercel

1. Push this repository to GitHub.
2. In Vercel: **Add New → Project**, then import the repository. The framework is detected as Next.js.
3. Add the four environment variables from section 2 under **Settings → Environment Variables**.
   Mark `SUPABASE_SECRET_KEY` as **Sensitive**, and set `NEXT_PUBLIC_SITE_URL` to the production URL.
4. Deploy, then add the production URL to Supabase **Site URL / Redirect URLs** (section 3).

## 7. Project layout

```
src/app/(auth)/            login, signup, forgot-password
src/app/auth/              callback, accept (invite/recovery links), set-password, inactive
src/app/(app)/             signed-in area (room monitor, rooms/[id], reservations, schedule,
                           history, directory, profile, admin/*)
src/components/            ui (shadcn-style), rooms, reservations, schedule, directory, admin, shell
src/lib/                   supabase clients, auth helpers, queries, validation (zod), time utils
src/proxy.ts               session refresh + auth redirect (Next 16 "proxy", formerly middleware)
supabase/migrations/       SQL schema, functions, RLS, realtime/cron, base data
```

All writes go through server actions, which call Postgres functions or tables protected by
**Row Level Security**. Permissions are enforced in the database, not only in the UI.
