# Path to production — from localStorage prototype to Cloud

This is an outline only. Nothing here is built yet. It describes the steps and
effort to move the prototype (browser `localStorage`) onto Cloud, the
platform's managed backend (database, auth, file storage).

## Why this is needed

The prototype proves the flows and data model work, but it stores everything
in one browser's `localStorage`. That means: no cross-device data, no real
accounts, no server-side permission enforcement, no persistence beyond one
browser. Production needs a real backend — which is exactly what Cloud
provides.

## 1. Where student data will be stored

- **Cloud database** (Postgres). Each prototype entity becomes a table:
  `students`, `staff` (coaches/CSMs), `sessions`, `homework_submissions`,
  `interventions`, `feedback`.
- The field list in `PRODUCTION-CHECKLIST.md` §1 maps directly to columns.
- Row-Level Security (RLS) enforces scoping at the database level (see §3).
- Homework **file uploads** go to Cloud Storage (private bucket, signed URLs).
- Effort: **medium**. The schema is already designed; it is a migration +
  generated types.

## 2. How real logins work

- **Cloud Auth** (email/password) for every role: students, coaches, CSMs,
  leadership.
- The current `/auth` sign-in form stays; it calls real auth instead of the
  demo persona picker. The demo personas become a dev-only convenience.
- Onboarding (admin creates a student) provisions a real account and emails
  credentials — replacing the simulated onboarding modal.
- Password reset becomes a real flow.
- Effort: **medium**. Auth is a managed feature; the work is wiring the
  existing form to it and adding the sign-up/reset screens.

## 3. How permissions are enforced on the server

This is the part the prototype fakes in the browser. In production it is
enforced server-side so a CSM genuinely cannot see another CSM's students.

- **Students** see only their own row — RLS policy `auth.uid() = student_id`.
- **Coaches** see only students where `coach_id = auth.uid()` — RLS policy.
- **CSMs** see only students where `csm_id = auth.uid()` — RLS policy.
- **Leadership/Admin** sees all — gated by a `user_roles` table + `has_role()`
  check, never a client-side flag.
- **Internal data stays internal**: health status, health reason, coach
  concern flags, intervention logs, and internal notes live in separate
  tables/columns with RLS policies that grant SELECT only to staff roles —
  never to the student's own auth role. The student portal queries a
  student-facing view that excludes internal columns.
- Effort: **medium-high**. RLS policies are written in near-identical batches
  per table; the discipline is getting the `TO authenticated` roles and
  `auth.uid()` columns right on every policy.

## 4. How existing demo data is handled

- **Start clean.** Demo data does not migrate. The production database starts
  empty; real students are onboarded through the real onboarding flow.
- The demo store (`demo-store.ts`) stays in the codebase as a dev/seed
  convenience behind a flag, but production reads from the database, not
  `localStorage`.
- Effort: **low**. It is a flag flip + ensuring the store layer reads from
  Cloud when the flag is set.

## 5. What else moves over

- **The brand system** (`styles.css` tokens, Lime & Ink) ships as-is — no
  change.
- **The student portal UI** ships as-is — it swaps its data source from the
  demo store to Cloud queries, but the components and layout are unchanged.
- **The CSM/coach/ops dashboards** ship as-is — same swap.
- **The config layer** (`config.ts`, `.env`) ships as-is — Cloud connection
  details are added as server-only env vars alongside the existing ones.
- **The CRM event bridge** stays — it still pushes events to the tracking
  endpoint; in production it can also write to the Cloud database.

## Rough effort summary

| Step | Effort |
|---|---|
| 1. Database schema + migration | Medium |
| 2. Real auth (login, signup, reset) | Medium |
| 3. RLS + permission enforcement | Medium-high |
| 4. Demo data handling (start clean) | Low |
| 5. Wire UI data sources to Cloud | Medium |
| **Total** | **Medium-high**, done in phases |

## Recommended order

1. Enable Cloud (database + auth + storage).
2. Create the schema migration (tables, grants, RLS policies).
3. Wire auth to the existing `/auth` form; add sign-up/reset.
4. Swap the store layer to read/write Cloud instead of `localStorage`.
5. Wire homework file uploads to Cloud Storage.
6. Verify each role's scoping with real accounts.

The prototype is the blueprint; this is the build that makes it real.
