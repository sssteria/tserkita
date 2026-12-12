# TSERKITA – Development Progress

Status as of 2026-12-12.

## Implemented

| Module | What exists |
| --- | --- |
| Auth | Login, student sign-up (domain check, program select, email confirmation), forgot password, auth callback and invite/recovery link handling, forced password change for admin-created accounts, inactive-account page, sign-in logging. Session refresh and route protection in `src/proxy.ts`. |
| Room monitor (main) | Live board with summary filter chips, floor tabs, search, and the "Your active session" banner. Realtime subscription, plus 30 s polling and refresh when the tab becomes visible. Role-aware actions. |
| Room detail | Day timeline (classes, reservations, occupancy, releases), with day navigation. |
| Occupancy | Occupy (preset durations, "until my class ends", or a custom time, capped by the next booking), release, and extend, each with a confirmation dialog. Admin force-release requires a reason and notifies the instructor. No timer-based release. |
| Reservations | Form with a room availability timeline, purposes, and conflict errors. Tabs: pending, upcoming, history. Cancel; approve/reject (used when approval is on). Admin can reserve for any instructor. |
| Schedule (instructor) | Weekly schedule; release one meeting for a chosen date; undo a release. |
| History | The instructor's own occupancy history. |
| Directory | Search and department/program/course filters; instructor pages with consultation hours. |
| Profile | Specialization; photo upload to Storage (`instructor-photos`, 2 MB, JPEG/PNG/WebP); consultation hours CRUD. |
| Notifications | Bell with a realtime unread count; mark all read. |
| Admin – Overview | Sample-data banner, stats, active and overdue sessions, pending requests, 7-day upcoming, recent activity. |
| Admin – Rooms | Edit rooms and activate or deactivate them (deactivation is blocked while a room is in use). No new buildings or rooms are added. |
| Admin – Class schedules | CRUD by semester with filters; overlap errors explained. |
| Admin – Courses & terms | Departments, programs, courses, sections, academic years, semesters; set the current semester. |
| Admin – Instructors | CRUD with course assignments; activate/deactivate; create a login with a one-time temporary password; reset passwords (needs `SUPABASE_SECRET_KEY`). |
| Admin – Students | List and filter; edit program/year; activate/deactivate; reset password (needs the secret key). |
| Admin – Occupancy records | Active and overdue sessions with force release; full history with a room filter. |
| Admin – Activity log | Category filters and "older entries" pagination. |
| Admin – Settings | Hours, operating days, reservation limits, approval toggle, grace and early check-in, walk-in toggle, student email domain; delete sample data (requires typing the confirmation text). |
| Database changes made in this build | `facet_department`, `signup_email_domain`, `instructor_photos_bucket` (see `supabase/migrations/`). |

## Testing results

Automated checks:

- `tsc --noEmit`: passes.
- `npm run lint`: passes (0 problems).
- `npm run build`: passes (26 routes).
- Supabase security advisors: no RLS gaps. The warnings say that the app's RPC functions are callable by signed-in users; that is intentional, because each function checks the caller's role internally (verified for every write function). "Leaked password protection disabled" is a dashboard setting; see the README.

Browser tests (Playwright, Chromium, against the production build and the live database, using
temporary test accounts for each role; all test accounts and test records were deleted afterwards):

| Scenario | Result |
| --- | --- |
| Every page renders for admin (12 pages), instructor, and student, with no console errors | Pass |
| Desktop (1360 px) and mobile (iPhone 13) layouts | Pass |
| Instructor occupies a room via dialog → card shows Occupied | Pass |
| Student sees no Occupy button | Pass |
| Admin force-releases with reason → instructor's open page updates live (realtime) | Pass |
| Instructor occupies and then self-releases | Pass |
| Instructor creates a reservation | Pass |
| Admin books an overlapping slot → rejected with a clear message naming the conflict | Pass |
| Instructor cancels the reservation | Pass |
| Student is redirected away from /reservations and /admin; instructor from /admin/settings | Pass |
| Admin saves settings | Pass |
| Directory search filters instructors | Pass |

### Not yet tested end to end in a browser

These are implemented and type-checked, and the pages render, but the actions were not exercised:

- Extend occupancy; schedule release and undo; profile photo upload; consultation-hours CRUD.
- Admin CRUD for rooms, schedules, courses and terms, and instructors; student edit and deactivation; approve/reject (approval is off).
- **Create instructor login / reset password.** These need `SUPABASE_SECRET_KEY`, which is not set in this environment.
- Student self sign-up, email confirmation, and the forgot-password email. These depend on Supabase email delivery (see "Known issues").
- Delete sample data. Deliberately not run, so the sample data you asked to keep is still there.

## Incomplete or out of scope

- QR code check-in: **skipped by decision**.
- No automated test suite is committed to the repo. The browser checks above were run ad hoc.
- The sample instructors and schedules are not reproducible from migrations; they exist only in the live project.

## Known issues and notes

1. **Instructor logins need `SUPABASE_SECRET_KEY`** on the server (`.env.local` / Vercel). Without it, the admin pages show a notice and the create-login and reset buttons are disabled.
2. **Email delivery:** Supabase's default SMTP sends only to your Supabase organization's members and is rate-limited. Configure custom SMTP before students sign up.
3. Times are handled in **Asia/Manila** throughout, regardless of the viewer's device timezone.
4. Only **one admin** can exist (database unique index). To change the Dean, demote the old admin first; see the README.
5. Supabase Auth **Site URL and Redirect URLs** must include the deployed domain, or email links will point to localhost.
