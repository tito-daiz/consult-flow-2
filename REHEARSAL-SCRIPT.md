# Khallek Msaytar — Pilot Rehearsal Script

> A step-by-step test plan for your team. Play every role (student,
> coach, CSM, Head of CSMs, Head Coach, Operations) and mark each step
> Pass / Fail. Run this on the staging/preview environment before
> inviting the first real student.

**Time needed:** ~2 hours (use the date-advance tool to simulate two
weeks in a day).

**Accounts needed (all created via the login page seed panel):**
- Student: `alex@student.com` / demo password
- Coach: `maya@northouse.co` / demo password
- CSM: `priya@northouse.co` / demo password
- Head of CSMs: `farah@northouse.co` / demo password
- Head of CSMs: `ahmed@northouse.co` / demo password
- Head Coach: `hammad@northouse.co` / demo password
- Operations: `ops@northouse.co` / demo password

---

## Pre-flight checks

| # | Step | Expected | Pass/Fail |
|---|------|----------|-----------|
| P1 | Run a full type check (`tsc --noEmit`) | Zero errors | |
| P2 | Open the Configuration Health panel (Ops dashboard) | Every setting shows "set" or notes "missing" / "placeholder" | |
| P3 | Confirm `VITE_ENV` = `staging` (so the rehearsal tools are visible) | Staging tools visible | |
| P4 | Confirm `VITE_PAYMENT_BOOKING_GATE` = `false` | Gate is OFF | |
| P5 | Confirm `VITE_PORTAL_LOGIN_URL`, `VITE_WHATSAPP_BUSINESS_NUMBER`, `VITE_COMMUNITY_GROUP_LINK` are all set (PILOT BLOCKERS) | All show "set" | |

---

## Rehearsal 0: Head role dashboards

**Log in as each head role and check which students appear.**

| # | Step | Expected | Pass/Fail |
|---|------|----------|-----------|
| 0.1 | Log in as Farah (`farah@northouse.co`) | Head of CSMs dashboard loads | |
| 0.2 | Check "My Students" tab | Shows all CSM-team students (currently all 3, since Priya is the only CSM) | |
| 0.3 | Confirm Farah can NOT see the Coach Evaluations tab | Tab is absent | |
| 0.4 | Log in as Ahmed (`ahmed@northouse.co`) | Same Head of CSMs dashboard | |
| 0.5 | Log in as Hammad (`hammad@northouse.co`) | Head Coach dashboard loads | |
| 0.6 | Check "My Students" tab | Shows all coach-team students (currently all 3, since Maya is the only coach) | |
| 0.7 | Confirm Hammad CAN see the Coach Evaluations tab | Tab is present | |
| 0.8 | Confirm Hammad can NOT see CSM-specific tabs (CSM Scorecards, CSM Productivity) | Those tabs are absent | |

---

## Rehearsal 0b: Concurrent writes (safe saves)

**Simulate two staff saving to the same student at the same moment.**

| # | Step | Expected | Pass/Fail |
|---|------|----------|-----------|
| 0.9 | Open the same student profile in two browser tabs (one as CSM, one as Coach) | Both load the same student | |
| 0.10 | In tab 1 (CSM), create an approval; in tab 2 (Coach), add a flag — submit both within seconds | Both actions process | |
| 0.11 | Reload the student in both tabs | Both the approval AND the flag are present — neither was lost | |
| 0.12 | Open the message thread in two tabs. Send one message from each tab within seconds | Both messages appear in the thread | |

---

## Journey 1: New student enrolment → Week 1

**This is the most important test. The welcome and set-password messages
must arrive by email AND WhatsApp, and the student must be able to set
a password and log in.**

> **Onboarding is automatic.** In production, a contact moving to the
> Closed stage in the CRM fires the `/api/onboard` webhook. For the
> rehearsal, use the **staging-only "Onboard student" button** on the
> Operations dashboard — it runs the exact same onboarding core as the
> webhook, so you can test the full flow without the CRM workflow.

| # | Step | Expected | Pass/Fail |
|---|------|----------|-----------|
| 1.1 | **(CRM webhook test)** Trigger the CRM onboarding workflow (or, in staging, as Ops click "Onboard student (staging)") | Onboarding modal opens / webhook fires | |
| 1.2 | Fill name, email, phone, goal, coach, CSM. Click Create (or the webhook sends the payload) | "Student created" message | |
| 1.3 | Check the student's email — confirm the **welcome email** arrives | Welcome email with portal login link | |
| 1.4 | Check the student's WhatsApp — confirm the **welcome WhatsApp** arrives | Welcome WhatsApp with portal login link | |
| 1.5 | Check the student's email — confirm the **set-password email** arrives | Set-password email with the recovery link | |
| 1.6 | Check the student's WhatsApp — confirm the **set-password WhatsApp** arrives | Set-password WhatsApp with the recovery link | |
| 1.7 | **Click the set-password link** and set a password | Password is set successfully | |
| 1.8 | **Log in with the new password** | First-login welcome screens appear (3 steps) | |
| 1.9 | Complete Step 1 (how it works) | Proceeds to Step 2 | |
| 1.10 | Complete Step 2 (meet your team) | Shows assigned coach + CSM by name | |
| 1.11 | Complete Step 3 (goal + time zone) | Saves goal and timezone; lands on home page | |
| 1.12 | Home page shows "Week 1 of 12" | Banner + progress bar correct | |
| 1.13 | Go to the Week 1 page | Lesson and materials are visible | |
| 1.14 | Book a coaching call | Slot picker shows local times; booking confirms | |
| 1.15 | After booking, homework section unlocks | Homework form is now available (booking unlocks it — no need to wait for the call) | |

---

## Journey 1b: CSM Week 0 onboarding call

| # | Step | Expected | Pass/Fail |
|---|------|----------|-----------|
| 1b.1 | As CSM (Priya), check the six-call scheduler | Week 0 onboarding call is the next due call | |
| 1b.2 | Open the call workspace for the Week 0 call | Prep pack loads | |
| 1b.3 | Complete the call and save notes | Call documented; follow-up message drafted | |

---

## Journey 2: One normal week

| # | Step | Expected | Pass/Fail |
|---|------|----------|-----------|
| 2.1 | As student, submit homework (text + Google Drive/Loom link) | "Submitted" status shows | |
| 2.2 | Log in as Coach (Maya) | "Feedback to give" appears in Today tab with 48h countdown | |
| 2.3 | Open the submission and write feedback | Feedback box is ready | |
| 2.4 | Click "Send feedback" | Feedback saved; student status shows "Feedback ready" | |
| 2.5 | Check the student's email — confirm the **feedback_ready email** arrives | "Your coach has feedback" email, linking to the Week page | |
| 2.6 | Check the student's WhatsApp — confirm the **feedback_ready WhatsApp** arrives | "Your coach has feedback" WhatsApp | |
| 2.7 | Log back in as student | Week page shows "Feedback ready" + the feedback text | |
| 2.8 | Student opens feedback | Read receipt fires ("Read X ago" appears for the coach) | |
| 2.9 | As coach, log session notes (private + shared summary + action items) | Notes saved | |
| 2.10 | As student, check the week page | "From your call with [Coach]" shows shared summary + action items | |
| 2.11 | Submitting homework unlocks the next week | Next week is now accessible | |
| 2.12 | Use the Advance date tool (+7 days) to simulate a week passing | Week start date shifts forward | |

---

## Journey 3: A student falling behind

| # | Step | Expected | Pass/Fail |
|---|------|----------|-----------|
| 3.1 | Use the Advance date tool (+10 days) on a student | Week start shifts +10 days | |
| 3.2 | Log in as that student | Home page shows the supportive "behind" message | |
| 3.3 | Log in as CSM (Priya) | Student appears in the Today queue (no-activity / stalled alert) | |
| 3.4 | Open the student profile and log an intervention | Intervention saved; follow-up date set | |
| 3.5 | Set a follow-up date; use Advance date to pass it | Follow-up appears as overdue in the CSM queue | |
| 3.6 | Mark the intervention as resolved | Leaves the queue | |

> **Note on thresholds:** The "behind" message (10+ days on the current
> week) is a **portal tone**, not a health signal — it's supportive, and
> it never appears because of a payment or sentiment signal. The
> automatic alerts (2+ days stuck, 3+ days no activity) are separate
> **head dashboard alerts** for the Head of CSMs and Head Coach. Health
> Yellow at 7 days and Red at a worse signal are internal CSM signals.
> These are three distinct mechanisms on purpose: the portal tone
> encourages the student; the head alerts surface risk to leadership;
> the health engine drives the CSM's Today queue.

---

## Journey 4: CSM's daily work

| # | Step | Expected | Pass/Fail |
|---|------|----------|-----------|
| 4.1 | Log in as CSM (Priya) | Today queue loads in priority order | |
| 4.2 | Draft a twice-weekly follow-up; mark it sent | Follow-up recorded | |
| 4.3 | Check the 48-hour reply prompt | Shows students awaiting a reply | |
| 4.4 | Check mandatory calls (Weeks 0, 2, 4, 7, 10, 12) | Shows the next due call | |
| 4.5 | Open the call workspace for a due call | Prep pack loads | |
| 4.6 | Complete the call and save notes | Call documented; follow-up message drafted | |

---

## Journey 5: Payment issue

> **Not fully testable yet.** There is no staging tool to set an
> instalment to overdue (instalment data is not synced from the CRM).
> You can test the **escalation + approval + pause + reactivate** flow
> by manually setting a student's `programStatus` to `paused_payment`
> (staging only), but the instalment-overdue trigger is not testable
> end-to-end until the CRM payment sync is wired.
>
> To partially test: use the Automation test panel to set a student's
> status to `paused_payment`, then test reactivation (Journey 5.5–5.6).
> Mark the instalment-overdue steps as "not testable yet."

| # | Step | Expected | Pass/Fail |
|---|------|----------|-----------|
| 5.1 | (Not testable yet) Set a student's instalment to overdue | — | |
| 5.2 | (Not testable yet) As CSM, escalate the Day-7 overdue instalment | — | |
| 5.3 | As Head of CSMs (Farah), approve a payment pause | Program status → paused_payment; VA task created | |
| 5.4 | Confirm the student is paused | Home page shows "paused"; alerts suppressed | |
| 5.5 | As Ops, mark the instalment as paid and reactivate | Program status → active; week dates shift by pause duration | |
| 5.6 | Confirm the student is active again and week dates are correct | No double-shift | |

---

## Journey 6: Pause request

| # | Step | Expected | Pass/Fail |
|---|------|----------|-----------|
| 6.1 | As student, request a pause from the Account page | Pause request submitted | |
| 6.2 | As CSM, review and approve the pause with a resume date | Status → paused; "paused until [date]" message shows | |
| 6.3 | Confirm alerts are suppressed while paused | No alerts for paused student | |
| 6.4 | Use Advance date to reach the resume date, then reactivate | Student is active; weekStartedDate shifted by actual pause days | |

---

## Journey 7: Graduation

| # | Step | Expected | Pass/Fail |
|---|------|----------|-----------|
| 7.1 | Use Advance date to reach Week 12 | Week 12 is current | |
| 7.2 | As CSM, complete the graduation call | Graduation report available | |
| 7.3 | Fill the graduation report | Saved | |
| 7.4 | Complete the consent + growth section | Consent recorded | |
| 7.5 | Run the offboarding checklist | Each item toggles | |
| 7.6 | Set final status (graduated / additional support) | Status reflects choice | |

---

## Journey 8: Conversations (in-portal chat)

| # | Step | Expected | Pass/Fail |
|---|------|----------|-----------|
| 8.1 | As student, go to the Support page and send a message in the thread | Message appears | |
| 8.2 | Check the student's email/WhatsApp — confirm **new_message_for_staff** arrives | "[Student] sent a message" notification | |
| 8.3 | Log in as CSM (Priya) and check the student profile | Message thread shows the student's message | |
| 8.4 | Reply in the thread | Reply appears for the student | |
| 8.5 | Check the student's email/WhatsApp — confirm **new_message_for_student** arrives | "[Name] sent you a message" notification, linking to the Support page | |
| 8.6 | Log in as Coach (Maya) and check the same student | Coach can also see the thread and reply | |
| 8.7 | As Ops (Rana), open the student profile | The full thread is visible to Operations | |
| 8.8 | Confirm the response-time hint shows on the student side | "Typically replies within 1 business day" | |

---

## Journey 9: CSM support call + cross-cutting checks

| # | Step | Expected | Pass/Fail |
|---|------|----------|-----------|
| 9.1 | As student, book a support call with the CSM (Sessions page) | Booking confirms | |
| 9.2 | Confirm the support call lands on the **CSM's calendar**, not the coaching calendar | CSM calendar event created | |
| 9.3 | Use the **Arabic / English language switch** in the top nav | UI switches to Arabic; switch back to English | |
| 9.4 | Open the **Payments page** with no instalment data | Shows "No schedule yet — your CSM will share your instalment schedule with you." Bank transfer details show if set. | |
| 9.5 | Open the main student journey (home → week → homework) on a **real phone** (375px) | All pages render and are usable on mobile | |

---

## Post-rehearsal checks

| # | Step | Expected | Pass/Fail |
|---|------|----------|-----------|
| R1 | Check the CRM event log — verify every event key fired | All events present with correct merge fields | |
| R2 | Run a full type check again (`tsc --noEmit`) | Zero errors | |
| R3 | Set `VITE_ENV=production` and reload — confirm seed panel, automation panel, and test students are all hidden | All staging-only tooling is hidden | |
| R4 | Confirm the Config Health panel shows all settings as "set" | Ready for go-live | |

---

## Staging date tool

The **Advance date** tool in the Automation test panel (staging only)
shifts a student's `weekStartedDate` by N days. Use:
- **+7** — simulate a week passing
- **+10** — trigger the "behind" message (10+ days in the current week)
- **+2** — trigger a stalled-stage alert (2+ days in the same stage) — this is a **head dashboard alert**, not the "behind" tone
- **+3** — trigger a no-activity alert (3+ days) — this is a **head dashboard alert**, not the "behind" tone
- **-N** — rewind if you need to re-test

> **Are the +2 and +3 alerts separate on purpose?** Yes. There are
> three distinct mechanisms:
> 1. **"Behind" tone (10 days)** — a supportive message on the student's
>    portal home page. Never a health signal, never about payment.
> 2. **Automatic alerts (2 days stuck, 3 days no activity)** — surface
>    at-risk students on the Head of CSMs and Head Coach dashboards.
>    Configurable by Operations via `VITE_ALERT_STUCK_DAYS` (default 2)
>    and `VITE_ALERT_NO_ACTIVITY_DAYS` (default 3).
> 3. **Health engine (Yellow at 7 days, Red at worse)** — drives the
>    CSM's Today queue priority.
>
> If your agreed thresholds are "Yellow at 7 days" and "behind at 10
> days," the +2 and +3 alerts are the **head dashboard** alerts, not the
> health engine or the portal tone. Adjust the env vars above if you
> want the head alerts to fire at different intervals.

This lets you rehearse two weeks of program time in under an hour.