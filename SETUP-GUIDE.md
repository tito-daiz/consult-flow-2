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

### How the CRM identifies the right contact

Every event includes a `contact` object with the student's `email`,
`name`, and `phone`. The CRM workflow uses the **email** to match the
event to the right CRM contact (the email is the unique key). The `name`
and `phone` are included for the message body but the email is what
identifies the contact.

### Which CRM workflow trigger to use

For every event below, create a workflow with this trigger:

> **Workflow trigger:** External Event — when the event key equals the
> `eventKey` value shown below.

Each event key is a distinct trigger. Create one workflow per event key
(`student_welcome`, `student_set_password`, `feedback_ready`,
`homework_due_reminder`, `call_booked`, `new_message_for_student`,
`new_message_for_staff`, `student_onboarded`).

---

## CRM onboarding webhook (CRM → app)

Onboarding is **automatic**. When a contact's opportunity moves to the
**Closed** stage (contract signed + payment confirmed), a CRM workflow
fires a webhook to the portal, which creates the student account, assigns
a coach and CSM, and fires the `student_welcome` and `student_set_password`
events back to the CRM.

### The inbound webhook

| Field | Value |
|-------|-------|
| **URL** | `https://your-portal-domain/api/onboard` |
| **Method** | `POST` |
| **Header** | `x-webhook-secret: [your ONBOARDING_WEBHOOK_SECRET]` |
| **Content-Type** | `application/json` |

### Payload (CRM → app)

```json
{
  "contactId": "the CRM contact ID",
  "locationId": "your CRM location ID",
  "name": "Student full name",
  "email": "student@example.com",
  "phone": "+9665XXXXXXXX",
  "program": "Khallek Msaytar",
  "goal": "optional — the student's goal",
  "assignedCsmId": "optional — the CRM user ID of the assigned CSM",
  "whatsappConsent": true
}
```

**Required fields:** `contactId`, `name`, `email`. Everything else is
optional — the app falls back to defaults (first available CSM,
capacity-based coach assignment, the default program name).

### CRM workflow setup

1. **Trigger:** Opportunity stage changes to **Closed** (or your
   "Enrolled – Ready for onboarding" pipeline stage).
2. **Action:** Send a webhook POST to `/api/onboard` with the header
   `x-webhook-secret` and the JSON body above. Map the contact's fields
   into the payload.
3. **The app responds** with `{ ok: true, coachName, csmName }` on success,
   or `{ ok: true, duplicate: true }` if the student already exists.

### What the app does on receipt

1. Verifies the `x-webhook-secret` (constant-time comparison).
2. Validates the payload with Zod.
3. Deduplicates by `contactId` or email (case-insensitive).
4. Creates the Cloud auth user + student record (`is_test=false`).
5. Assigns a coach (capacity-based) and CSM.
6. Fires `student_welcome` and `student_set_password` events back to the
   CRM (so the CRM sends the welcome + set-password email/WhatsApp).

### The manual onboarding button (staging only)

The "Onboard student" button on the Operations dashboard is a
**staging-only fallback** — it's hidden in production. It runs the exact
same onboarding core as the webhook, so you can test the full flow without
the CRM workflow. In production, onboarding is automatic via the webhook
only.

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

If `TRACKING_ID` is empty, events are **logged as an error** (not
skipped silently) and flagged as a pilot blocker in the Configuration
Health panel. New students won't get their welcome or set-password
message until it's set.

---

## WhatsApp template approval

Every WhatsApp message the CRM sends must use a **Meta-approved
template**. Business-initiated messages outside the 24-hour
customer-service window require a pre-approved template, and
conversations are billed per Meta's pricing.

**Submit templates early.** Meta template approval can take 24–48
hours (sometimes longer). Submit every template below **before**
go-live, in the language your students prefer (Arabic and English).

For each event below that sends a WhatsApp message, create the
template with the merge fields shown, then submit it for Meta
approval in the WhatsApp Manager. The CRM workflow references the
approved template.

---

## Events to wire

### 1. `student_welcome` — Welcome message

**When it fires:** A student is onboarded (manually or via the CRM
onboarding webhook). Fires once per student.

**How the CRM identifies the contact:** by the student's email in the
`contact.email` field.

**Merge fields:**
| Field | Description |
|-------|-------------|
| `portal_login_url` | Direct link to the portal login page |
| `coach_name` | Assigned coach's name |
| `csm_name` | Assigned CSM's name |

**Workflow:**
- **Trigger:** External Event — event key = `student_welcome`
- **Channel:** Email + WhatsApp (use a Meta-approved template)
- **Message:** "Welcome to Khallek Msaytar! Your coach is [coach_name] and your Customer Success Manager is [csm_name]. Log in here: [portal_login_url]"

---

### 2. `student_set_password` — Set your password

**When it fires:** A new student account is created. Fires once per
student, alongside `student_welcome`.

**How the CRM identifies the contact:** by the student's email.

**Merge fields:**
| Field | Description |
|-------|-------------|
| `set_password_url` | The CRM recovery link (pre-filled) |
| `portal_login_url` | Direct link to the portal login page |

**Workflow:**
- **Trigger:** External Event — event key = `student_set_password`
- **Channel:** Email + WhatsApp (use a Meta-approved template)
- **Message:** "Set your password for the Khallek Msaytar portal: [set_password_url]. Once set, log in here: [portal_login_url]"
- **Note:** Never send the password itself — only the recovery link.

---

### 3. `feedback_ready` — Coach feedback is ready

**When it fires:** A coach submits feedback on a student's homework.
Fires each time feedback is submitted.

**How the CRM identifies the contact:** by the student's email.

**Merge fields:**
| Field | Description |
|-------|-------------|
| `week` | The week number (e.g. "3") |
| `student_name` | Student's name |
| `portal_url` | Direct link to the **Week page** for that week (e.g. `https://portal.northouse.co/portal/week/3`) |

**Workflow:**
- **Trigger:** External Event — event key = `feedback_ready`
- **Channel:** Email + WhatsApp (use a Meta-approved template)
- **Message:** "Your coach has feedback ready for Week [week]. Read it here: [portal_url]"
- **Note:** The link goes straight to the week page, not the login page.

---

### 4. `homework_due_reminder` — Homework is due soon

**When it fires:** A student books their coaching call. The app
calculates the homework due date — **the end of the week**
(`weekStartedDate + 7 days`) — and fires this event so the CRM can
schedule a reminder for the day before that due date.

**How the CRM identifies the contact:** by the student's email.

**Merge fields:**
| Field | Description |
|-------|-------------|
| `week` | The week number |
| `next_week` | The next week number |
| `student_name` | Student's name |
| `portal_url` | Direct link to the Week page for that week |
| `due_date` | ISO date the homework is due (end of week: weekStartedDate + 7 days) |

**Workflow:**
- **Trigger:** External Event — event key = `homework_due_reminder`
- **Channel:** Email + WhatsApp (use a Meta-approved template)
- **Timing:** Schedule to send **the day before** the `due_date`
  (i.e. day 6 of the week)
- **Message:** "Your Week [week] homework is due [due_date]. Submit it here: [portal_url]"

---

### 5. `call_booked` — Coaching call booked (confirmation only)

**When it fires:** A student books a coaching call or a CSM call. This
is a **booking confirmation only** — calendar reminders are handled by
the CRM's built-in calendar notifications, so do NOT send a duplicate
reminder from this event.

**How the CRM identifies the contact:** by the student's email.

**Merge fields:**
| Field | Description |
|-------|-------------|
| `call_type` | "coaching" or "csm" |
| `week` | The week number |
| `slot` | The booked time slot |
| `video_link` | The video call link (may be empty — see below) |
| `student_name` | Student's name |

**Workflow:**
- **Trigger:** External Event — event key = `call_booked`
- **Channel:** Email (confirmation only)
- **Message:** If `video_link` is set: "Your [call_type] call for Week [week] is booked for [slot]. Join here: [video_link]"
- **If `video_link` is empty:** "Your [call_type] call for Week [week] is booked for [slot]. Your join link is in your calendar invite."
- **IMPORTANT:** Do not add a reminder schedule — the CRM calendar already sends reminders. This is a confirmation receipt only.

---

### 6. `new_message_for_student` — Staff replied in the portal chat

**When it fires:** A coach or CSM sends a message in the in-portal chat
thread. Fires for each message sent by staff.

**How the CRM identifies the contact:** by the student's email.

**Merge fields:**
| Field | Description |
|-------|-------------|
| `student_name` | Student's name |
| `from_name` | Name of the staff member who replied |
| `portal_url` | Direct link to the Support page (`https://portal.northouse.co/portal/support`) |

**Workflow:**
- **Trigger:** External Event — event key = `new_message_for_student`
- **Channel:** WhatsApp (quick nudge) + Email (backup)
- **Message:** "[from_name] sent you a message in the Khallek Msaytar portal. Read it: [portal_url]"
- **Note:** Never include the message text — only the notice and the link. The link goes to the Support page (the message thread).

---

### 7. `new_message_for_staff` — Student sent a message

**When it fires:** A student sends a message in the in-portal chat
thread. Fires for each message sent by the student.

**How the CRM identifies the contact:** by the student's email.

**Merge fields:**
| Field | Description |
|-------|-------------|
| `student_name` | Student's name |
| `portal_url` | Direct link to the portal login page |

**Workflow:**
- **Trigger:** External Event — event key = `new_message_for_staff`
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