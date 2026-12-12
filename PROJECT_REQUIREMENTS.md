# TSERKITA – Project Requirements (approved scope)

Source: "TSERKITA – Complete Website Development Prompt" (26-page specification), plus the decisions
the project owner approved during planning (marked **Decision**).

## Scope

- One building: **IT Building**, DOrSU – FACET. 2 floors. Rooms 101–104 (1F) and 201–205 (2F).
  Each room has a permanent UUID. No other buildings or rooms are created.
- **Decision:** the **QR code feature is skipped** (out of scope for this build).
- **Decision:** use the owner's existing Supabase project **"tserkita"**. Its schema was already
  complete; the app was built **from scratch** on top of it, with small additive migrations.
- **Decision:** the department is **FACET** (Faculty of Computing, Engineering, and Technology).
  All programs (BSIT, BITM, BSM, BSMRS, BSCE) are linked to it.

## Roles

| Role | Can |
| --- | --- |
| Student | View the live room board and room day timelines, and the instructor directory with consultation hours. View only. |
| Instructor | Everything students can, plus occupy, release and extend rooms; create and cancel own reservations; release single meetings of own classes; view own history; edit own profile (photo, specialization) and consultation hours. |
| Admin (Dean, exactly one) | Everything, plus reserve for any instructor, approve or reject (when approval is on), force-release with a reason, manage rooms, schedules, courses and terms, instructors (records and logins), students, settings, sample data; view occupancy records and the activity log. |

- **Decision:** **instructor accounts are created by the admin**. A one-time temporary password is
  shown to the admin, and the instructor must change it at first sign-in.
- Students self-register with a school email domain (`dorsu.edu.ph`, configurable).

## Room status rules

Statuses: **Occupied** (#DC5151), **Available** (#2EAA69), **Reserved** (#356DB8), **Scheduled** (#C58328), plus Inactive.

- Occupancy starts and ends only through explicit actions confirmed in a dialog.
  There is **no automatic release by timer**. Overdue sessions are flagged for the admin, who can force-release with a reason (the instructor is notified).
- Conflict checks (database exclusion constraints and functions) prevent overlapping reservations,
  overlapping schedules, and occupying a room another class or reservation holds.
- Grace period 15 min; early check-in 15 min (configurable).
- **Decision:** **no-show rooms are opened to walk-ins** after the grace period (setting `open_noshow_to_walkins = true`).
- **Decision:** **reservation approval is OFF** by default (`require_reservation_approval = false`).
  The admin can turn it on in Settings, which enables the approve/reject flow.
- **Decision (student visibility):** students see **"Reserved" plus the instructor name**, but not the reservation purpose or notes.
- Instructors release **one class meeting at a time** (a single date), which frees the room for that slot. A release can be undone.

## Building rules (defaults, editable in Settings)

Open 07:00–21:00, Monday–Saturday, Asia/Manila time. Reservations last 30–240 min and can be made up to 30 days ahead.

## Data

- **Decision:** the existing **sample data is kept for now** (6 instructors, 27 schedules), always
  labeled "Sample" in the UI. The admin can delete it in one step (Settings → Sample data).
- No invented data is presented as real institutional data.

## Design

Palette: Primary #315B45, Secondary #789B78, Background #F5F6F2, White, Glass #E8EFEA, Text #252D29.
Responsive layout: desktop sidebar, mobile bottom navigation, and dialogs that become bottom sheets on mobile. Phosphor icons; Motion for subtle transitions.

## Security

- The service-role/secret key is used only in server code. It is never exposed to the browser or committed.
- All permissions are enforced in the database (RLS and `SECURITY DEFINER` functions with role checks), with additional server-side checks in server actions.
- No buttons without a function, and no simulated interactions.
