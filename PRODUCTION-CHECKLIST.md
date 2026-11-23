# Khallek Msaytar — Prototype → Production Build Checklist

This document maps every prototype field, rule, and event to its production
equivalent in the live CRM. The prototype runs on browser demo data; the
production system uses custom fields, workflows, smart lists, tasks,
calendars, and pipelines on the live platform. Nothing in the student
portal changes — the CSM dashboard reads from the same single source of
truth.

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
| `healthStatus` | Health Status | Dropdown: Green / Amber / Red | Set by Health Monitor workflow |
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
| `programStatus` | Program Status | Dropdown: Active / Paused / Complete | Drives portal next-step engine + CSM dashboard suppression |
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
| `milestone-due` | Workflow fires when Current Week ∈ {1, 6, 10, 11} and homework not submitted | Task "Milestone check-in: {label}" |
| `amber` | Health Status = Amber | Task on CSM |

**Priority:** task priority field + due date. **Auto-close:** tasks close
when the underlying condition resolves (homework submitted → "homework
overdue" task completes; login → "no login" task completes). Use workflow
"if condition no longer true → complete task" branches.

**One task per student per reason:** dedupe by task title + contact; the
workflow checks for an existing open task of the same type before creating
a new one.

---

## 4. Health score → production mapping

**Prototype:** `computeHealth()` recomputes from signals on the fly.

**Production:** a timer-based "Health Monitor" workflow (runs daily) reads
the signals and sets Health Status + Health Reason:

| Signal | Rule | Result |
|---|---|---|
| `daysSince(weekStartedDate) >= 14` | Stalled 14+ days | Red |
| `daysSince(weekStartedDate) >= 7` | Stalled 7+ days | Amber (if not already Red) |
| `noShowCount >= 2` | 2+ no-shows | Red |
| `lastSessionRating <= 2` | Low rating | Red |
| Coach marks "Off Track" | Session notes form | Red (instant) |
| `noShowCount >= 1` (otherwise Green) | 1 no-show | Amber |
| `lastSessionRating === 3` (otherwise Green) | Rating dropped | Amber |

**Recovery:** when a Yellow/Red student completes a week (homework submitted
→ Current Week +1), workflow sets Green, clears Health Reason, and if
previously Red increments Recovered Count + tags "recovered".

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

**Payment status:** not modelled in the prototype. If needed later, enable
payments and add a "Payment Status" custom field.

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
- Amber: hollow circle (2px `#66665F` border) + "Amber"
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
- Milestone check-ins (workflow off week-unlock events) ✅ prototype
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
