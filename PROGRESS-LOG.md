# Progress Log

## 2 December 2026 — Pilot preparation: notifications, onboarding, database rules

### Notifications working end to end (inbound webhook → Create contact → email)

All notification events are fired from the app to the CRM via dedicated
inbound webhook URLs (one server secret per event). The CRM workflow on each
URL creates/updates the contact and sends the email (and WhatsApp when
wired).

| Event | Status |
|-------|--------|
| `student_welcome` | Tested end to end |
| `student_set_password` | Tested end to end — student set a password and logged in |
| `new_message_for_student` | Built and tested |
| `feedback_ready` | Tested end to end |
| `new_message_for_staff` | Tested — CRM Internal Notification delivered to the CSM's email |

### Tested flows

- **Manual onboarding** of Student Ben — Coach Sarah and CSM Leah assigned,
  Week 1 start date set, onboarding status recorded.
- **Student journey:** booking a coaching call → homework unlock → homework
  submission → coach feedback → "Feedback ready" notification to the
  student.
- **Coach and CSM rosters** — assigned students appear once the staff member
  has signed in at least once (the roster query joins `staff.user_id` to
  `auth.users`, which is only populated after first login).
- **Portal chat both ways** — student → staff and staff → student, with
  `new_message_for_staff` and `new_message_for_student` firing respectively.

### Fixed today

- **Homework database access rules:**
  - Coaches can save feedback on homework of students assigned to them.
  - CSMs and heads (Head Coach, Head of CSMs) are view-only on homework.
  - Staff feedback only **updates** an existing submission — it never
    creates a new homework row the student didn't submit.
  - Related insert rules checked and fixed for `session_notes`, `wins`, and
    `time_requests` (same upsert/RLS pattern as homework).
- **Roster fallback fix** — one-line fix in `store.tsx` so the roster query
  does not silently return empty when `staff.user_id` hasn't been populated
  yet (the fallback resolves the staff member by email instead).
- **Removed the `feedback_edited_by_head` webhook and event** — heads can no
  longer edit feedback, so the event is gone from `crm.server.ts` and the
  SETUP-GUIDE.
- **WhatsApp Business Number label** updated in the Configuration Health
  panel — it is no longer a pilot blocker, since student support goes through
  the in-portal chat (not WhatsApp).
- **Per-coach calendars** (`VITE_COACH_CALENDARS`) added to the
  Configuration Health panel, flagged as a pilot blocker when there is more
  than one coach.

### GHL findings (action required before go-live)

1. **Every inbound webhook workflow needs a "Create contact" step** (email +
   first name) immediately after the trigger. Without it, the CRM does not
   resolve a contact and all downstream email/SMS steps are skipped silently.
2. **The CRM's Internal Notification rejects email addresses containing
   `+`** (e.g. `tito+student1@northouse.co`). This affects test accounts
   only, but real student emails must not use the `+` alias pattern.
3. **The CRM sub-account time zone is currently UTC−12.** It must be set to
   **Asia/Riyadh** before go-live so calendar slots, reminders, and due-date
   calculations are correct for Saudi students.