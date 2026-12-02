# Khallek Msaytar — CRM Setup Guide

> How to wire the portal's notification events to your CRM workflows.
> The app fires one tracking event per notification to its own inbound
> webhook URL (one URL per event). The CRM listens on each URL and sends
> the email / WhatsApp message. The app never sends messages directly.

---

## How it works

1. The app fires an event to a dedicated **inbound webhook URL** (one per
   event key). The URL is a server secret (e.g.
   `GHL_WEBHOOK_STUDENT_WELCOME`).
2. A CRM workflow listens on that webhook URL (Inbound Webhook trigger).
3. The workflow maps the JSON fields from the payload into merge fields.
4. The workflow sends an email and/or WhatsApp message using those merge
   fields.
5. The message includes a direct portal link so the student can click
   through to the right page.

**Never include message content in the event.** The event carries a
notice and a link only — the CRM workflow writes the message body.

### How the CRM identifies the right contact

Every event payload includes a flat JSON object with these fields:

| Field | Description |
|-------|-------------|
| `event` | The event key (e.g. `student_welcome`) |
| `email` | The student's email, **trimmed and lowercased** — this is the key the CRM uses to match the contact |
| `contact_id` | The CRM contact ID, whenever the app has it (the app includes it in every event when available) |
| `first_name` | The student's name |
| `phone` | The student's phone |

The CRM workflow uses the **email** to match the event to the right CRM
contact (the email is the unique key). The `contact_id` is included
whenever the app has it so the CRM can identify the exact contact without
relying on email matching alone.

**Use the same email as the student's CRM contact.** The app trims spaces
and compares case-insensitively, so spelling matters but case doesn't.
The CRM uses this email to identify the right contact for welcome and
set-password messages. If it doesn't match, the student won't receive
their login link.

### Which CRM workflow trigger to use

For every event below, create a workflow with an **Inbound Webhook
trigger**. Each event key has its own webhook URL (a server secret). Copy
the URL from the secrets configuration and paste it into the trigger.

After saving the trigger, send a test payload from the **Configuration
Health panel** (staging only — "Test CRM webhooks" button) so the CRM
can sample the JSON fields and you can map them.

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
| `VITE_PORTAL_LOGIN_URL` | `.env` | Full portal URL (e.g. `https://portal.northouse.co/auth`) |
| WhatsApp Business number | CRM | Connected and verified in the sub-account — **not a pilot blocker** (student support goes through the in-portal chat); needed only if WhatsApp messages are wired |
| Community group link | CRM / `.env` | `VITE_COMMUNITY_GROUP_LINK` — real WhatsApp invite link |
| Per-coach calendars | `.env` | `VITE_COACH_CALENDARS` — a pilot blocker when there is more than one coach |
| Sub-account time zone | CRM | Must be set to **Asia/Riyadh** before go-live (default may be UTC−12) |

If a webhook URL is empty, that event is **logged as an error** (not
skipped silently) and flagged as missing in the Configuration Health panel.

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

**`new_message_for_student` is required.** It is the essential
notification that tells a student they have a new message in the
portal chat. Submit this template before go-live.

---

## Events to wire

Each event has its own inbound webhook URL (a server secret). Set
each one in the secrets configuration. The payload is a flat JSON
object with the fields below.

### 1. `student_welcome` — Welcome message

**Webhook URL secret:** `GHL_WEBHOOK_STUDENT_WELCOME`

**When it fires:** A student is onboarded (manually or via the CRM
onboarding webhook). Fires once per student.

**Payload fields:**
| Field | Description |
|-------|-------------|
| `event` | `student_welcome` |
| `email` | Student's email (trimmed, lowercased) |
| `contact_id` | CRM contact ID |
| `first_name` | Student's name |
| `phone` | Student's phone |
| `portal_login_url` | Direct link to the portal login page |
| `coach_name` | Assigned coach's name |
| `csm_name` | Assigned CSM's name |

**Workflow:** Email + WhatsApp (use a Meta-approved template).
**Message:** "Welcome to Khallek Msaytar! Your coach is [coach_name] and
your Customer Success Manager is [csm_name]. Log in here: [portal_login_url]"

---

### 2. `student_set_password` — Set your password

**Webhook URL secret:** `GHL_WEBHOOK_STUDENT_SET_PASSWORD`

**When it fires:** A new student account is created. Fires once per
student, alongside `student_welcome`.

**Payload fields:**
| Field | Description |
|-------|-------------|
| `event` | `student_set_password` |
| `email` | Student's email (trimmed, lowercased) |
| `contact_id` | CRM contact ID |
| `first_name` | Student's name |
| `phone` | Student's phone |
| `set_password_url` | The recovery link (pre-filled) |
| `portal_login_url` | Direct link to the portal login page |

**Workflow:** Email + WhatsApp (use a Meta-approved template).
**Message:** "Set your password for the Khallek Msaytar portal:
[set_password_url]. Once set, log in here: [portal_login_url]"
**Note:** Never send the password itself — only the recovery link.

---

### 3. `feedback_ready` — Coach feedback is ready

**Webhook URL secret:** `GHL_WEBHOOK_FEEDBACK_READY`

**When it fires:** A coach submits feedback on a student's homework. Fires
each time feedback is submitted. (Heads are view-only and cannot edit
feedback.)

**Payload fields:**
| Field | Description |
|-------|-------------|
| `event` | `feedback_ready` |
| `email` | Student's email (trimmed, lowercased) |
| `contact_id` | CRM contact ID |
| `first_name` | Student's name |
| `phone` | Student's phone |
| `week` | The week number (e.g. "3") |
| `student_name` | Student's name |
| `coach_name` | The coach who submitted the feedback |
| `portal_url` | Direct link to the Week page |

**Workflow:** Email + WhatsApp. The link goes straight to the week page,
not the login page.

---

### 4. `homework_due_reminder` — Homework is due soon

**Webhook URL secret:** `GHL_WEBHOOK_HOMEWORK_DUE_REMINDER`

**When it fires:** A student books their coaching call. The app
calculates the homework due date (end of the week = weekStartedDate +
7 days) and fires this event so the CRM can schedule a reminder.

**Payload fields:**
| Field | Description |
|-------|-------------|
| `event` | `homework_due_reminder` |
| `email` | Student's email (trimmed, lowercased) |
| `contact_id` | CRM contact ID |
| `first_name` | Student's name |
| `phone` | Student's phone |
| `week` | The week number |
| `next_week` | The next week number |
| `student_name` | Student's name |
| `portal_url` | Direct link to the Week page |
| `due_date` | ISO date the homework is due |

**Workflow:** Schedule to send the day before the `due_date` (day 6 of
the week). Email + WhatsApp.

---

### 5. `call_booked` — Coaching or CSM call booked (confirmation only)

**Webhook URL secret:** `GHL_WEBHOOK_CALL_BOOKED`

**When it fires:** A student books a coaching call or a CSM support call.
This is a **booking confirmation only** — calendar reminders are handled
by the CRM's built-in calendar notifications, so do NOT send a duplicate
reminder.

**Payload fields:**
| Field | Description |
|-------|-------------|
| `event` | `call_booked` |
| `email` | Student's email (trimmed, lowercased) |
| `contact_id` | CRM contact ID |
| `first_name` | Student's name |
| `phone` | Student's phone |
| `call_type` | "coaching" or "csm" |
| `week` | The week number |
| `slot` | The booked time slot |
| `video_link` | The video call link (may be empty) |
| `student_name` | Student's name |

**Workflow:** Email (confirmation only). If `video_link` is set: "Your
[call_type] call for Week [week] is booked for [slot]. Join here:
[video_link]". If empty: "Your join link is in your calendar invite."
**IMPORTANT:** Do not add a reminder schedule — the CRM calendar already
sends reminders.

---

### 6. `new_message_for_student` — Staff replied in the portal chat

**Webhook URL secret:** `GHL_WEBHOOK_NEW_MESSAGE_FOR_STUDENT`

**When it fires:** A coach or CSM sends a message in the in-portal chat
thread. Fires for each message sent by staff. **Required** — this is the
essential notification that tells a student they have a new message.

**Payload fields:**
| Field | Description |
|-------|-------------|
| `event` | `new_message_for_student` |
| `email` | Student's email (trimmed, lowercased) |
| `contact_id` | CRM contact ID |
| `first_name` | Student's name |
| `phone` | Student's phone |
| `student_name` | Student's name |
| `from_name` | Name of the staff member who replied |
| `portal_url` | Direct link to the Support page |

**Workflow:** WhatsApp (quick nudge) + Email (backup).
**Message:** "[from_name] sent you a message in the Khallek Msaytar
portal. Read it: [portal_url]"
**Note:** Never include the message text — only the notice and the link.

---

### 7. `new_message_for_staff` — Student sent a message

**Webhook URL secret:** `GHL_WEBHOOK_NEW_MESSAGE_FOR_STAFF`

**When it fires:** A student sends a message in the in-portal chat
thread. Fires for each message sent by the student. Staff need this so
they know to reply.

**Payload fields:**
| Field | Description |
|-------|-------------|
| `event` | `new_message_for_staff` |
| `email` | Student's email (trimmed, lowercased) |
| `contact_id` | CRM contact ID |
| `first_name` | Student's name |
| `phone` | Student's phone |
| `student_name` | Student's name |
| `from_name` | Name of the student who sent the message |
| `csm_name` | Assigned CSM's name |
| `csm_email` | Assigned CSM's email — the CRM Internal Notification goes here |
| `coach_name` | Assigned coach's name |
| `coach_email` | Assigned coach's email |
| `staff_student_url` | Direct link to the student's page in the staff workspace (`/ops/student/:id`), not the student portal |

**Workflow:** Internal notification — CRM task or email to the assigned
CSM (and coach). Uses `csm_email` / `coach_email` as the recipient.
**Message:** "[student_name] sent a message in the portal. Open it:
[staff_student_url]"
**Note:** Never include the message text — only the notice and the link.

---

### 8. `student_onboarded` — Onboarding completed (internal)

**Webhook URL secret:** `GHL_WEBHOOK_STUDENT_ONBOARDED`

**When it fires:** A student record is created (manual or automated
onboarding). Internal tracking event — no student-facing message.

**Payload fields:**
| Field | Description |
|-------|-------------|
| `event` | `student_onboarded` |
| `email` | Student's email (trimmed, lowercased) |
| `contact_id` | CRM contact ID |
| `first_name` | Student's name |
| `phone` | Student's phone |
| `program` | The program key |
| `coachId` | The assigned coach's staff ID |
| `csmId` | The assigned CSM's staff ID |
| `week` | "1" |

**Use:** CRM smart list / pipeline update — move the contact to the
"Week 1" pipeline stage.

---

### 9. `staff_set_password` — Staff member set password

**Webhook URL secret:** `GHL_WEBHOOK_STAFF_SET_PASSWORD`

**When it fires:** A new staff member is added (onboarded) by leadership.
Fires once per staff member.

**Payload fields:**
| Field | Description |
|-------|-------------|
| `event` | `staff_set_password` |
| `email` | Staff member's email (trimmed, lowercased) |
| `first_name` | Staff member's name |
| `set_password_url` | The recovery link (pre-filled) |
| `portal_login_url` | Direct link to the portal login page |

**Workflow:** Email. Same pattern as `student_set_password`.

---

## Calendar reminders

The CRM's built-in calendar reminders handle call reminders
automatically. The app fires `call_booked` as a **confirmation only**
(not a reminder). Do not create a duplicate reminder workflow for
`call_booked`.

---

## Testing events

Use the **"Test CRM webhooks"** button in the Configuration Health panel
(staging only, hidden in production) to send a test POST to every
configured webhook URL. The panel shows which fired (HTTP status) and
which are missing (URL not set).

Check the CRM event log to confirm each event arrives with the correct
merge fields.