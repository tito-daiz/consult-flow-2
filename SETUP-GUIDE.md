# Khallek Msaytar — CRM Setup Guide

> How to wire the portal's notification events to your CRM workflows.
> The app fires tracking events to the CRM; the CRM listens for each
> event key and sends the email / WhatsApp message. The app never sends
> messages directly.

---

## How it works

1. The app fires an event to the CRM external-tracking endpoint
   (`eventKey` + `contact` + `fields`).
2. A CRM workflow listens for that `eventKey`.
3. The workflow sends an email and/or WhatsApp message using merge fields
   from the event payload.
4. The message includes a direct portal link so the student can click
   through to the right page.

**Never include message content in the event.** The event carries a
notice and a link only — the CRM workflow writes the message body.

---

## Prerequisites

| Setting | Where | Value |
|---------|-------|-------|
| `VITE_LOCATION_ID` | `.env` | Your CRM sub-account location ID |
| `TRACKING_ID` | secrets | Your CRM publishable tracking ID |
| `VITE_TRACKING_ENDPOINT` | `.env` | `https://backend.leadconnectorhq.com/external-tracking/events` |
| `VITE_PORTAL_LOGIN_URL` | `.env` | Full portal URL (e.g. `https://portal.northouse.co/auth`) |
| WhatsApp Business number | CRM | Connected and verified in the sub-account |
| Community group link | CRM / `.env` | `VITE_COMMUNITY_GROUP_LINK` — real WhatsApp invite link |

If `TRACKING_ID` is empty, events are silently skipped (the app works
without the CRM — it just won't send notifications).

---

## Events to wire

### 1. `student_welcome` — Welcome message

**When it fires:** A student is onboarded (manually or via the CRM
onboarding webhook). Fires once per student.

**Merge fields:**
| Field | Description |
|-------|-------------|
| `portal_login_url` | Direct link to the portal login page |
| `coach_name` | Assigned coach's name |
| `csm_name` | Assigned CSM's name |

**Workflow:**
- **Trigger:** Event key = `student_welcome`
- **Channel:** Email + WhatsApp
- **Message:** "Welcome to Khallek Msaytar! Your coach is [coach_name] and your Customer Success Manager is [csm_name]. Log in here: [portal_login_url]"

---

### 2. `student_set_password` — Set your password

**When it fires:** A new student account is created. Fires once per
student, alongside `student_welcome`.

**Merge fields:**
| Field | Description |
|-------|-------------|
| `set_password_url` | The CRM recovery link (pre-filled) |
| `portal_login_url` | Direct link to the portal login page |

**Workflow:**
- **Trigger:** Event key = `student_set_password`
- **Channel:** Email + WhatsApp
- **Message:** "Set your password for the Khallek Msaytar portal: [set_password_url]. Once set, log in here: [portal_login_url]"
- **Note:** Never send the password itself — only the recovery link.

---

### 3. `feedback_ready` — Coach feedback is ready

**When it fires:** A coach submits feedback on a student's homework.
Fires each time feedback is submitted.

**Merge fields:**
| Field | Description |
|-------|-------------|
| `week` | The week number (e.g. "3") |
| `student_name` | Student's name |
| `portal_url` | Direct link to the portal login page |

**Workflow:**
- **Trigger:** Event key = `feedback_ready`
- **Channel:** Email + WhatsApp
- **Message:** "Your coach has feedback ready for Week [week]. Log in to see it: [portal_url]"

---

### 4. `homework_due_reminder` — Homework is due tomorrow

**When it fires:** A student books their coaching call. The app
calculates the homework due date (the day before the call) and fires
this event so the CRM can schedule a reminder for that date.

**Merge fields:**
| Field | Description |
|-------|-------------|
| `week` | The week number |
| `next_week` | The next week number |
| `student_name` | Student's name |
| `portal_url` | Direct link to the portal login page |
| `due_date` | ISO date the homework is due |

**Workflow:**
- **Trigger:** Event key = `homework_due_reminder`
- **Channel:** Email + WhatsApp
- **Timing:** Schedule to send on the `due_date` (the day before the call)
- **Message:** "Your Week [week] homework is due [due_date]. Log in to submit it: [portal_url]"

---

### 5. `call_booked` — Coaching call booked (confirmation only)

**When it fires:** A student books a coaching call or a CSM call. This
is a **booking confirmation only** — calendar reminders are handled by
the CRM's built-in calendar notifications, so do NOT send a duplicate
reminder from this event.

**Merge fields:**
| Field | Description |
|-------|-------------|
| `call_type` | "coaching" or "csm" |
| `week` | The week number |
| `slot` | The booked time slot |
| `video_link` | The video call link |
| `student_name` | Student's name |

**Workflow:**
- **Trigger:** Event key = `call_booked`
- **Channel:** Email (confirmation only)
- **Message:** "Your [call_type] call for Week [week] is booked for [slot]. Join here: [video_link]"
- **IMPORTANT:** Do not add a reminder schedule — the CRM calendar already sends reminders. This is a confirmation receipt only.

---

### 6. `new_message_for_student` — Staff replied in the portal chat

**When it fires:** A coach or CSM sends a message in the in-portal chat
thread. Fires for each message sent by staff.

**Merge fields:**
| Field | Description |
|-------|-------------|
| `student_name` | Student's name |
| `from_name` | Name of the staff member who replied |
| `portal_url` | Direct link to the portal login page |

**Workflow:**
- **Trigger:** Event key = `new_message_for_student`
- **Channel:** WhatsApp (quick nudge) + Email (backup)
- **Message:** "[from_name] sent you a message in the Khallek Msaytar portal. Read it: [portal_url]"
- **Note:** Never include the message text — only the notice and the link.

---

### 7. `new_message_for_staff` — Student sent a message

**When it fires:** A student sends a message in the in-portal chat
thread. Fires for each message sent by the student.

**Merge fields:**
| Field | Description |
|-------|-------------|
| `student_name` | Student's name |
| `portal_url` | Direct link to the portal login page |

**Workflow:**
- **Trigger:** Event key = `new_message_for_staff`
- **Channel:** Internal notification (CRM task or email to the CSM)
- **Message:** "[student_name] sent a message in the portal. Read it: [portal_url]"
- **Note:** Never include the message text — only the notice and the link.

---

### 8. `student_onboarded` — Onboarding completed (internal)

**When it fires:** A student record is created (manual or automated
onboarding). Internal tracking event — no student-facing message.

**Fields:** `program`, `coachId`, `csmId`, `week`

**Use:** CRM smart list / pipeline update — move the contact to the
"Week 1" pipeline stage.

---

## Calendar reminders

The CRM's built-in calendar reminders handle call reminders
automatically. The app fires `call_booked` as a **confirmation only**
(not a reminder). Do not create a duplicate reminder workflow for
`call_booked`.

---

## Testing events

Use the **Automation test panel** (staging only, hidden in production)
to simulate an enrolment and verify the events fire. Check the CRM
event log to confirm each `eventKey` arrives with the correct merge
fields.

For date-based alerts (stalled stage, no-activity, "behind" message),
use the **Advance date** tool in the same panel to shift a student's
week-start date by N days without waiting in real time.