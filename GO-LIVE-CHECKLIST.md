# Khallek Msaytar — Go-Live Checklist

> Everything that must be in place before the first real student is
> invited. Work through this top to bottom. Each item has where to find
> it and who signs off.

---

## 1. Settings & secrets

Every item below needs a real value. Check the **Configuration Health**
panel in the Ops dashboard (leadership only) — it shows set / missing /
placeholder for each one. Items marked **PILOT BLOCKER** will break the
student experience if not set.

| # | Setting | Where to find it | Status |
|---|---------|-------------------|--------|
| 1 | `VITE_LOCATION_ID` | Your CRM sub-account → Settings → Location | ☐ |
| 2 | `TRACKING_ID` ⚠️ **PILOT BLOCKER** | CRM → Settings → Tracking / Developer | ☐ |
| 3 | `VITE_TRACKING_ENDPOINT` | `https://backend.leadconnectorhq.com/external-tracking/events` | ☐ |
| 4 | `VITE_PORTAL_LOGIN_URL` ⚠️ **PILOT BLOCKER** | Your published portal domain + `/auth` (e.g. `https://portal.northouse.co/auth`). Without it, CRM messages link to a relative `/auth` path that won't work from email/WhatsApp. | ☐ |
| 5 | `VITE_COACHING_CALENDAR_ID` | CRM → Calendars → the team coaching calendar | ☐ |
| 6 | `VITE_ROUND_ROBIN_CALENDAR_ID` | CRM → Calendars → the Week 1 round-robin calendar | ☐ |
| 7 | `VITE_CSM_CALENDARS` ⚠️ **PILOT BLOCKER** | `csm-1=ID1,csm-2=ID2` (per-CSM calendars). Empty = CSM support calls book on the coaching calendar (collides with coaching). | ☐ |
| 8 | `VITE_RECORDING_PLATFORM` | `google` (auto-ingest) or `manual` (coach pastes) | ☐ |
| 9 | `RECORDING_WEBHOOK_SECRET` | Generate a strong random secret; share with Google Workspace automation | ☐ |
| 10 | `ONBOARDING_WEBHOOK_SECRET` | Generate a strong random secret; put in the CRM webhook header | ☐ |
| 11 | `VITE_WHATSAPP_BUSINESS_NUMBER` ⚠️ **PILOT BLOCKER** | Your WhatsApp Business number (international format, no `+`). Replace the demo number before go-live. | ☐ |
| 12 | `VITE_COMMUNITY_GROUP_LINK` ⚠️ **PILOT BLOCKER** | Real WhatsApp community group invite link. Joining the community group is mandatory for students. | ☐ |
| 13 | `VITE_PAYMENT_IBAN` | Bank transfer IBAN | ☐ |
| 14 | `VITE_PAYMENT_IBAN_HOLDER` | Account holder name | ☐ |
| 15 | `VITE_PAYMENT_BANK_NAME` | Bank name | ☐ |
| 16 | `VITE_PAYMENT_ACCOUNT_NO` | Account number | ☐ |
| 17 | `VITE_PAYMENT_SWIFT_CODE` | SWIFT/BIC code | ☐ |
| 18 | `VITE_TAMARA_LINK` | Tamara checkout landing page (empty = hidden) | ☐ |
| 19 | `VITE_PROGRAM_NAME` | `Khallek Msaytar` | ☐ |
| 20 | `VITE_PAYMENT_BOOKING_GATE` | `false` for the pilot | ☐ |
| 21 | `VITE_CHECKIN_FORM_ID` | CRM form ID (empty = OK for pilot) | ☐ |
| 22 | `VITE_RESULTS_METRIC_1_LABEL` | e.g. "Applications sent" | ☐ |
| 23 | `VITE_RESULTS_METRIC_2_LABEL` | e.g. "Interviews" | ☐ |
| 24 | `VITE_ENROLLED_STAGE_ID` | CRM pipeline stage ID for "Enrolled – Ready for onboarding" | ☐ |

> **When the gate is ON later:** the payment booking gate should block
> only after the Head of CSMs has approved a payment pause (status
> `paused_payment`), not automatically at Day 7. Note this for when you
> enable the gate after the pilot.

---

## 2. CRM workflows

Every workflow below must be live and tested. See `SETUP-GUIDE.md` for
the exact trigger, merge fields, and message for each. Each event has
its own inbound webhook URL (a server secret listed below).

### 2a. Inbound: onboarding webhook (CRM → app)

| # | Workflow | Status |
|---|----------|--------|
| 0 | CRM opportunity → Closed stage → fires webhook to `/api/onboard` (with `x-webhook-secret` header + contact payload) | ☐ |

This is the **primary onboarding path**. Without it, no student accounts
are created automatically.

### 2b. Outbound: notification events (app → CRM)

Each event fires to its own inbound webhook URL. Set each URL as a
server secret.

| # | Event key | Webhook URL secret | Live? |
|---|-----------|---------------------|-------|
| 1 | `student_welcome` | `GHL_WEBHOOK_STUDENT_WELCOME` | ☐ |
| 2 | `student_set_password` | `GHL_WEBHOOK_STUDENT_SET_PASSWORD` | ☐ |
| 3 | `feedback_ready` | `GHL_WEBHOOK_FEEDBACK_READY` | ☐ |
| 4 | `homework_due_reminder` | `GHL_WEBHOOK_HOMEWORK_DUE_REMINDER` | ☐ |
| 5 | `call_booked` | `GHL_WEBHOOK_CALL_BOOKED` | ☐ |
| 6 | `new_message_for_student` (required) | `GHL_WEBHOOK_NEW_MESSAGE_FOR_STUDENT` | ☐ |
| 7 | `new_message_for_staff` | `GHL_WEBHOOK_NEW_MESSAGE_FOR_STAFF` | ☐ |
| 8 | `student_onboarded` | `GHL_WEBHOOK_STUDENT_ONBOARDED` | ☐ |
| 9 | `staff_set_password` | `GHL_WEBHOOK_STAFF_SET_PASSWORD` | ☐ |

**WhatsApp templates:** Every WhatsApp message must use a
Meta-approved template. Submit all templates for Meta approval early
(24–48h lead time) in the language students prefer. See `SETUP-GUIDE.md`.
`new_message_for_student` is **required** — submit it before go-live.

**Calendar reminders:** Use the CRM's built-in calendar reminders. Do
NOT create a duplicate reminder from `call_booked` — it's a
confirmation only.

---

## 3. Switch to production mode ⚠️ **PILOT BLOCKER**

| # | Step | Status |
|---|------|--------|
| 1 | Set `VITE_ENV=production` in `.env` | ☐ |
| 2 | Confirm `VITE_IS_STAGING=false` (or `VITE_ENV=production` which implies it) | ☐ |
| 3 | Reload the login page — confirm the demo-account seed panel is hidden | ☐ |
| 4 | Confirm the "Automation test" button is hidden | ☐ |
| 5 | Confirm `is_test` students are filtered out of every view | ☐ |
| 6 | Delete or mark all test students as `is_test` (e.g. nhtitotest01, nhtitotest02) | ☐ |
| 7 | Enable captcha on signup, login, and password reset in Cloud Auth settings | ☐ |
| 8 | Enable rate limiting on signup, login, and password reset in Cloud Auth settings | ☐ |
| 9 | Publish the app | ☐ |

---

## 4. Manual workarounds for the pilot

The pilot runs with some processes handled manually. Communicate these
to the staff team in plain language:

### Onboarding (automatic via CRM webhook)
- Onboarding is **automatic**. When a contact's opportunity moves to the
  **Closed** stage in the CRM, a CRM workflow fires a webhook to
  `/api/onboard` — the portal creates the account, assigns the coach and
  CSM, sets Week 1 to the next Monday, and fires the `student_welcome` +
  `student_set_password` events back to the CRM. The CRM sends the email
  and WhatsApp.
- **The CRM onboarding webhook must be live and tested before go-live**
  (see `SETUP-GUIDE.md` → "CRM onboarding webhook"). The "Onboard student"
  button on the Operations dashboard is a **staging-only fallback** — it's
  hidden in production.
- **Use the same email as the student's CRM contact.** The portal trims
  spaces and compares case-insensitively, so spelling matters but case
  doesn't. The CRM uses this email to identify the right contact for welcome
  and set-password messages. If it doesn't match, the student won't receive
  their login link.

### Payments
- **Instalment status is NOT synced from the CRM yet.** The Payments
  page shows bank transfer details and Tamara (when set), but the
  instalment schedule is shared by the CSM, not the portal. The booking
  gate is **off** for the pilot — the portal does not block booking.
- If a student has a payment issue, the CSM escalates it; the Head of
  CSMs approves a payment pause if needed.

### Coaching recordings
- If `VITE_RECORDING_PLATFORM` is `manual`, coaches paste the recording
  link into the session notes after each call. If `google`, the
  recording webhook ingests it automatically from Google Workspace.

### File sharing (homework attachments)
- Students share homework files as **Google Drive or Loom links** pasted
  into the homework submission form. The portal does not host file
  uploads for the pilot.

### Content changes
- Content changes (lesson text, homework prompts, materials) are
  **requested from the build team**. The content editor in the portal
  does not save to the database yet — it's a drafting interface only.

### Sync log
- The sync log is **not built yet** (coming later). Do not rely on it
  for the pilot.

### Community group
- The WhatsApp community group link is shown on the Support page when
  `VITE_COMMUNITY_GROUP_LINK` is set. Share the real invite link before
  go-live.

---

## 5. Before sign-off

| # | Check | Confirmed |
|---|-------|-----------|
| 1 | Finance confirms the bank details (IBAN, account holder, bank name, account number, SWIFT) | ☐ |
| 2 | Meta has approved all WhatsApp templates (welcome, set-password, feedback-ready, homework-due, call-booked, new-message) | ☐ |
| 3 | The rehearsal script passed — attach the results | ☐ |

---

## 6. Sign-off

| Role | Name | Confirmed |
|------|------|-----------|
| Operations (Rana) | | ☐ |
| Head of CSMs (Farah) | | ☐ |
| Head of CSMs / Head Coach (Ahmed) | | ☐ |

**The first real student can be invited only after all sign off,
every item above is checked, and the rehearsal results are attached.**

---

## 7. Quick reference: who does what

| Task | Who |
|------|-----|
| Onboard a student | Operations or CSM |
| Assign coach + CSM | Operations |
| Send welcome + set-password | CRM workflow (automatic) |
| Book coaching call | Student |
| Give homework feedback | Coach |
| Log session notes | Coach |
| Flag a struggling student | Coach → CSM, CSM → Head of CSMs |
| Approve a pause | CSM or Head of CSMs |
| Escalate a payment issue | CSM → Head of CSMs |
| Reactivate after payment | Operations |
| Graduate a student | CSM |
| Edit curriculum content | Build team (requested via Operations) |
| Check configuration health | Operations (Config Health panel) |