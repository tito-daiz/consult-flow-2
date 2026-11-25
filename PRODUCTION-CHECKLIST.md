# Khallek Msaytar — Build & Production Checklist

> **System of record (corrected):** the **Cloud database** is the single
> source of truth. The CRM (GHL) receives a **synced copy** of student
> data. **One deliberate exception: money.** The CRM owns invoices and
> payment plans (created by Sales at close); the app **mirrors** each
> instalment's status via CRM payment webhooks (paid / overdue / failed)
> and never creates invoices itself, to avoid duplicate billing.

This document maps every field, rule, and event to its production
equivalent in the live CRM. The app runs on the Cloud database; the
production CRM uses custom fields, workflows, smart lists, tasks,
calendars, and pipelines. Nothing in the student portal changes — the
CSM dashboard reads from the same Cloud source of truth.

---

## 1. Student contact fields (single source of truth)

| Prototype field (Student) | Production custom field | Type | Notes |
|---|---|---|---|
| `coachId` | Assigned Coach | User | Built-in "assigned user" routing |
| `csmId` | Assigned CSM | User | Second assigned-user field for CSM routing |
| `program` | Program | Dropdown | Supports multiple roadmaps later |
| `startDate` | Program Start Date | Date | |
| `currentWeek` | Current Week | Number (1–12) | |
| `weekStatus` | Week Status | Dropdown: Ready to Book / Call Booked / Homework Open / Homework Submitted / Complete | |
| `weekStartedDate` | Week Started Date | Date | Drives the stalled-timer alerts |
| `lastActivityDate` | Last Activity Date | Date | Updated by every workflow that touches the record |
| `lastLoginDate` | Last Login | Date | **NEW** — see login tracking below |
| `weeksCompleted` | Weeks Completed | Number | |
| `noShowCount` | No-Show Count | Number | |
| `lateHomeworkCount` | Late Homework Count | Number | |
| `lastSessionRating` | Last Session Rating | Number (1–5) | From post-session survey |
| `avgSessionRating` | Average Session Rating | Number | Calculated/rollup |
| `healthStatus` | Health Status | Dropdown: Green / Yellow / Red | Set by the seven-signal health engine (see §4) |
| `healthReason` | Health Reason | Text | Always explains the status |
| `atRiskSince` | At-Risk Since | Date | |
| `recoveredCount` | Recovered Count | Number | |
| `whatsappLink` | WhatsApp Group Link | Text / URL | Assigned manually per student |
| `bookedCall` | (appointment record) | Calendar event | Coaching calendar, per-assigned-coach |
| `pipelineStage` | (pipeline stage) | Pipeline "Khallek Msaytar Student Journey" | One opportunity per student, assigned to coach |
| `homework` | (form submissions) | Form: "Homework Submission" | One reusable form; submissions attach to contact |
| `sessionNotes` | (form submissions) | Form: "Coach Session Notes" | Internal form |
| `interventions` | (tasks + notes) | Tasks + internal notes | CSM Intervention Log |
| `feedbackRatings` | (survey submissions) | Survey: "Post-Session Feedback" | |
| `programStatus` | Program Status | Dropdown: Active / Paused (approved) / Paused (payment) / Graduated / Additional support / Cancelled-refunded | Drives portal next-step engine + CSM dashboard suppression + group/community/portal access rules |
| `pausedUntil` | Paused Until | Date | Pause end; auto-resume when reached |
| `timeRequest` | Time Request Status + Time Request Week + Time Request Note | Dropdown: None / Requested / Resolved + Number + Text | Student-requested different coaching time (Part B1) |
| `manualUnlock` | Homework Manually Unlocked | Dropdown: Yes / No + intervention log | CSM exception unlock (Part B2) |
| `feedbackViewedAt` (homework) | Feedback Viewed At | Date / tag | Tracks unread feedback for the next-step engine |
| `announcements` | (manual field or admin tool) | Text + active-until date | Program announcement on Home |
| `isTest` | Is Test | Checkbox / Boolean | Flags demo & test records so production views filter them out at cutover |

---

## 1b. Staging & cutover (test vs. production data)

After go-live the sandbox sub-account stays as the **permanent staging
environment**. The app is one project; only `.env` differs between staging
and production. Cloud is a **single shared database**, so test and real
students must be kept apart by data, not by separate databases.

- **`isTest` flag** on every student record. Demo personas (`stu-1` …
  `stu-6`, `sim*@student.com`) ship with `isTest = true`. Real students
  created by the onboarding webhook set `isTest = false`.
- **Production views** (portal, coach, CSM, leadership) filter
  `WHERE isTest = false` so test data never leaks into live workspaces.
- **Staging views** show everything, so you can test new features against
  demo students without touching real data.
- **Cutover:** finish testing in sandbox → wipe demo rows (or leave them
  flagged) → switch `.env` to the real sub-account's IDs → onboard the first
  real student. ~30-minute operation, not a rebuild.
- **RLS note:** in production, add a policy so `authenticated` users only
  see rows where `isTest = false`; `service_role` (admin tooling) sees all.

## 2. Login tracking (NEW data point)

**Prototype:** `stampLogin()` fires on portal load (`/portal`), writing
`lastLoginDate` and `lastActivityDate` to the demo record.

**Production:** The membership/portal page does not expose login events to
workflows by default. Two options:

1. **Preferred (if custom JS is allowed on the membership page):** a small
   script on the portal page that POSTs to a server route, which updates the
   "Last Login" custom field on the contact. This is the cleanest signal.
2. **Fallback (no custom JS):** use "Last Activity Date" alone, driven by
   homework submission, call booking, and survey completion as the "last
   active" signal. Drop the "no login for 7 days" alert and rely on
   "stalled 7+ days" (no week change) instead.

**Recommendation:** confirm whether custom JS can run on the membership page.
If yes, use option 1. If not, use option 2 and remove the no-login alert rule.

---

## 3. Today queue → production mapping

| Prototype queue kind | Production trigger | Production delivery |
|---|---|---|
| `red-alert` | Health Status = Red (set by Health Monitor workflow) | Task on the student's CSM, appears in Today smart list |
| `call-today` | Appointment on coaching/CSM calendar with today's date | Task "Call with {student} at {time}" |
| `overdue-followup` | Task with due date in the past, status open | Appears in open-tasks smart list |
| `milestone-due` | **Replaced** by the six-call scheduler (Weeks 0, 2, 4, 7, 10, 12) — see §3b | Task "CSM call: {call label}" |
| `yellow` | Health Status = Yellow | Task on CSM |

**Priority:** task priority field + due date. **Auto-close:** tasks close
when the underlying condition resolves (homework submitted → "homework
overdue" task completes; login → "no login" task completes). Use workflow
"if condition no longer true → complete task" branches.

**One task per student per reason:** dedupe by task title + contact; the
workflow checks for an existing open task of the same type before creating
a new one.

---

## 4. Health score → production mapping

**Engine:** `computeHealth()` evaluates the guidebook's **seven signals**
and assigns Green / Yellow / Red. Rule: **any Red = Red; otherwise any
Yellow = Yellow; only all-green = Green.** A signal that is not tracked
yet shows **"Not tracked yet"** and does **not** count as Green.

| Signal | Yellow trigger | Red trigger |
|---|---|---|
| Communication | One 48-hour reply gap | 7+ days silent, or repeated gaps (3 gaps = contract-relevant) |
| Booking | Next session not booked, slight delay | No session booked for an extended period |
| Attendance | 1 no-show | 2+ no-shows |
| Homework / milestones | Late homework / milestone | Repeated missed homework |
| Sentiment | CSM or coach flags a concern (with reason) | Strong negative sentiment |
| Payment | Instalment late but student engaged | Refusal, disengagement, or serious stop-payment risk |
| Delivery quality | CSM or coach marks quality concern (with reason) | Serious quality concern |

Sentiment and delivery quality are set **manually** by the coach or CSM,
with a reason. The interface shows **"Yellow"** everywhere (the old
"Amber" label is retired).

**Recovery:** when a Yellow/Red student recovers, the engine sets Green,
clears the reason, and increments Recovered Count. A **recovery plan**
(issue, cause, actions, owner, follow-up date, outcome) is created
automatically when health turns Yellow or Red, extending the existing
interventions — not a separate structure.

### 3b. Six-call scheduler (replaces milestone check-ins)

The guidebook's **six mandatory CSM calls** at Weeks 0, 2, 4, 7, 10, 12
replace the old milestone check-ins (Weeks 1, 6, 10, 11). Each call is a
Today item that sends the student a booking link for the CSM's calendar
and shows whether it happened on time. The Week 7 call pulls in the
student's full journey (every coach note, attendance, homework, outcomes,
complaints, payment status, health).

---

## 5. Alerts → production mapping

| Alert | Trigger | Action |
|---|---|---|
| Homework overdue 3+ days | Timer off Week Started Date | Task on CSM, add to Today queue |
| No portal login 7 days | Timer off Last Login (if tracked) | Task on CSM |
| Booked call missed | Calendar no-show outcome | No-Show Count +1, task on CSM, rebooking message |
| Stuck on same week 2+ weeks | Timer off Week Started Date | Task on CSM |
| Low check-in score | Survey submission, rating ≤ 2 | Set Red, task on CSM + leadership |
| Time request overdue | Open time request > 1 business day | CSM Today queue item (not a student health flag) |
| Pause ending | 2 days before pausedUntil | CSM Today queue item: "check in before they restart" |
| Coach review overdue | Homework "Submitted" > 48 hours, no feedback | CSM Today queue item (refinement D) |

**Delivery:** in-dashboard tasks only (no individual alert emails/SMS).
Optional: one morning summary email per CSM listing their Today queue.

---

## 6. Student profile → production mapping

Build as a **custom page/tab on the contact record**. All data already lives
on the contact: goal (add "Onboarding Goal" text field at onboarding),
current week, homework history (form submissions), coach notes (session
notes form), CSM notes (intervention tasks + notes), timeline (derived from
activity), assigned coach/CSM.

**Payment status:** modelled and required (guidebook core CSM responsibility).
The CRM owns invoices and payment plans (created by Sales at close); the
app mirrors each instalment's status via CRM payment webhooks (paid /
overdue / failed) and never creates invoices. See §10b for the payment
panel, daily payments view, and Day-7 overdue escalation.

---

## 7. Notes & follow-up tasks → production mapping

Platform **tasks with a due date**. The CSM intervention form creates a task
+ logs a note. Overdue follow-ups appear in the Today queue. One open task
per student per reason; auto-close on condition resolution.

---

## 8. Permissions → production mapping

| Role | Sees | Can do |
|---|---|---|
| Student | Own portal only | Submit homework, book calls, view own roadmap |
| Coach | Only assigned students (via assigned-user) | Set session notes, mark Off Track flag, view own students |
| CSM | Only assigned students (via assigned-user) | Log interventions, view Today queue, message students |
| Leadership / Admin | All students, coaches, CSMs | Full Command Center, onboarding, team management |

**Privacy rules:**
- CSM/Coach scoping: use assigned-user filtering on smart lists and
  dashboards. Admins see everyone.
- Internal notes, health scores, flags, and interventions are **never**
  exposed to the student. The student portal reads only student-facing
  fields (current week, week status, homework, bookings, support contacts).
- Coach concern flags: a custom field "Coach Concern" (text) + internal
  notes with internal-only visibility. The student portal does not read
  these fields.

---

## 9. Status design (internal-only)

- Green: filled Signal `#6F8F1E` dot + "Green"
- Yellow: hollow circle (2px `#66665F` border) + "Yellow" (formerly "Amber")
- Red: filled `#B3261E` dot + "RED" bold uppercase
- Paused: hollow circle + "Paused" (excluded from G/Y/R counts)
- Always followed by the reason string. Status never relies on colour alone.
- `#B3261E` is used **only** on the CSM/ops dashboard, never in the student
  portal.

---

## 10. Build phases

### Phase 1 — Core daily workflow (Medium)
- Today queue (smart list + tasks) ✅ prototype
- Health score (Health Monitor workflow) ✅ prototype
- Risk alerts (timer workflows → tasks) ✅ prototype
- Student profile (custom page on contact) ✅ prototype
- Follow-up tasks (tasks + auto-close) ✅ prototype
- Login tracking (Last Login field + script) ✅ prototype (simulated)
- Next-step engine (`computeNextStep`) ✅ prototype
- Time request fallback (Part B1) ✅ prototype
- Manual homework unlock (Part B2) ✅ prototype
- Program pause/resume ✅ prototype
- Announcements (with active-until) ✅ prototype
- Homework draft autosave (debounced, localStorage) ✅ prototype
- Homework form unlocked by coaching call OR manual unlock (display only) ✅ prototype

### Phase 2 — Communication & milestones (Low–Medium)
- Segment messaging (smart list + bulk action + merge fields)
- Call prep brief (pre-appointment workflow summary)
- Milestone check-ins → **replaced** by six-call scheduler (Weeks 0,2,4,7,10,12) ✅ built
- Coach handoff flags (Coach Concern field + internal notes)
- Time zone field (for session times)
- **Session notes split** — private notes vs shared summary + action items ✅ prototype
  - Production: `SessionNote.sharedSummary` → custom field "Shared Summary" (text);
    `actionItems` → custom field "Action Items" (multi-line text, up to 3). Private
    `notes` stays in the internal Session Notes area only.
  - Student-facing "From your call with [Coach]" block reads these two fields.
- **Coach flag resolution note** ✅ prototype
  - Production: `CoachFlag.resolutionNote` → custom field "Flag Resolution" (text),
    written by the CSM when resolving; visible to the coach on the contact record.
- **Intervention share-with-coach** ✅ prototype
  - Production: `Intervention.shareWithCoach` → checkbox custom field "Share with Coach"
    on the intervention log; coach sees only interventions where this is true.

### Phase 3 — Reporting & renewals (Medium)
- Wins log (custom object or notes tagged "Win" — keeps full history)
- Renewal pipeline (SECOND pipeline, separate from Student Journey)
- Program insights (reporting widgets; counts by status, not avg score)
- Coach review overdue alert (refinement D) ✅ prototype (noted for later phase)
- Graduation certificate (Level 4)

---

## 10b. CSM guidebook build (Priority 1–3, all built)

These features implement the CSM Program Guidebook (effective 1 Nov 2026).
All live in the Cloud database as JSONB columns on the students table
(or extend existing structures) and surface in the CSM / leadership
workspaces. The student portal is unchanged.

### Priority 1 — before the pilot
- **Health rewrite (7 signals)** — communication, booking, attendance,
  homework/milestones, sentiment, payment, delivery quality. Any Red = Red;
  any Yellow = Yellow; all-green = Green. Untracked signals show "Not tracked
  yet", never Green. "Amber" → "Yellow" everywhere. ✅
- **Program journey selector** — Active / Paused (approved) / Paused
  (payment) / Graduated / Additional support / Cancelled-refunded, each with
  group/community/portal access rules. Graduation closure blocked unless
  status = Graduated. ✅
- **Message template library** — Saudi Arabic scripts (welcome, call
  follow-ups, twice-weekly follow-ups, payment pause, graduation closure,
  additional support) with merge fields + copy button. Admin-editable. ✅
- **Six-call scheduler** — Weeks 0,2,4,7,10,12 as Today items; booking link;
  on-time tracking. Week 7 pulls the full journey. ✅
- **Twice-weekly follow-up queue + 48-hour tracker** — "After session" +
  "Before next session" items with Arabic drafts and one-tap "sent". A
  48-hour "Did they reply?" prompt feeds health. Payment reminders never
  count as follow-ups. ✅
- **Call workspace** — per-call-type screen: prep pack, timed agenda, Saudi
  Arabic questions, warning-sign checklist, documentation form, drafted
  follow-up message. ✅
- **Onboarding tracker** — group created → 5-min welcome → onboarding form →
  24-h call → 1-h recap → first session booked. Done / due / late. ✅
- **Sales handover card** — closer notes, onboarding form answers, goal,
  instalment schedule (displayed from CRM, not duplicated). ✅

### Priority 2 — soon after the pilot starts
- **Payment panel** — instalment schedule mirrored from CRM (webhooks),
  status per instalment, reminders, health effect, daily CSM payments view
  (Due / Overdue / Next 7 / Next 30). CRM is source of truth for money. ✅
- **Day-7 overdue escalation** — re-checks CRM invoice status, builds case
  summary, routes to Head of CSMs for approval; after approval: pause
  message drafted, VA task to remove community access, status → Paused
  (payment); on payment: VA task to restore access, reactivation drafted. ✅
- **Approval requests** — pause / coach change / extra coaching / discount /
  refund; pending/approved/declined with approver, note, date. ✅
- **Refund request alert** — immediate alert to Head of CSMs with case
  summary; student keeps receiving support. ✅
- **Recovery plans** — extends existing interventions with cause, owner,
  follow-up date, outcome; auto-created on Yellow/Red with triggering
  signals filled. ✅
- **Outcomes & evidence log** — applications, recruiter responses,
  interviews, offers, promotions; company/role/date/stage/outcome; evidence
  upload with redaction note; Verified/Unverified (never "dishonest");
  students log from portal, CSM verifies. Replaces the old "leads" numbers. ✅
- **Coach-confirmed milestones** — coach confirms CV/LinkedIn completion
  with date from session notes; CSM sees but cannot change. ✅
- **VA tasks board** — create group / remove or restore community access /
  close group; links to student, requester, completion time. VA role added. ✅

### Priority 3 — before the first students graduate
- **Guarantee compliance panel** — facts only (attendance vs 80% threshold
  individual + group, 48-h gaps, tasks, applications, interviews vs target);
  shows "needs management review", never "eligible"/"not eligible". ✅
- **Graduation report builder** — before-and-after summary from verified
  data; CSM reviews/edits before the Week 12 call. ✅
- **Additional support case** — eligibility pack for management review; 3-month
  tracking mode keeping group and access open. ✅
- **Offboarding checklist** — graduation checklist ending in final status
  (graduated / graduated with additional support / unresolved and escalated),
  next owner, final follow-up date. ✅
- **Consent & growth panel** — consent records (testimonial, LinkedIn
  feature, Graduates form); upsell/cross-sell/continuation signals
  (auto-blocked for Yellow/Red); referrals with attribution + 1.5% reward
  for Finance. ✅

### Productivity & oversight
- **Saved views** — one-click filters: Week 7 calls this week, Yellow without
  a recovery plan, Payments overdue, No reply in 48 hours. ✅
- **Caseload by phase** — students grouped by journey phase (onboarding,
  CV/LinkedIn, applications, interviews, final stretch, additional support). ✅
- **Head of CSMs dashboard** — team-wide: calls on time, follow-ups/week,
  5-min welcome & 24-h onboarding standards, open recovery plans, pending
  approvals/escalations, per-CSM breakdown. ✅
- **Weekly summary** — auto summary per CSM + team rollup, copy-to-clipboard. ✅

### New roles
- `head_csm` (Head of CSMs — approvals) and `va` (Virtual Assistant — task
  board) added to the permissions model via the `app_role` enum and
  `user_roles` table. A second `head_csm` account can serve as the Operations
  Manager (backup approver). Every approval records which user approved it.

### Group sessions
- Attendance logged by a CSM or VA on Ahmed Al-Qahtani's behalf (one-tap
  list per session, `logged_by` recorded). The 80% threshold calculation is
  **configurable** (individual only vs individual + group) pending
  management confirmation. Ahmed needs no login for the pilot.
