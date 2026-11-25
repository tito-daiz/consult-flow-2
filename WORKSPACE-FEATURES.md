# Workspace Functions & Features — Full Reference

> A complete guide to every function and feature across the four workspaces in the Khallek Msaytar coaching portal. Organized by access level: **Student**, **Coach**, **CSM**, and **Ops Lead (Leadership)**.

---

## Table of Contents

1. [Student Workspace](#1-student-workspace)
2. [Coach Workspace](#2-coach-workspace)
3. [CSM Workspace](#3-csm-workspace)
4. [Ops Lead (Leadership) Workspace](#4-ops-lead-leadership-workspace)
5. [Shared Systems](#5-shared-systems)
6. [Access & Permissions Model](#6-access--permissions-model)

---

## 1. Student Workspace

The student workspace is the learner-facing portal. Students log in with email and password, complete a first-login onboarding, then move through a 12-week program one week at a time.

### 1.1 First-Login Onboarding

Shown the first time a student logs in (before the dashboard). Three steps:

**Step 1 — How It Works**
- A welcome screen that explains the 12-week journey in four simple steps:
  1. Watch the lesson (each week unlocks a new lesson with a short video and materials)
  2. Book your coaching call (pick a time that suits you; the call unlocks homework)
  3. Do the homework (submit after the call; coach reviews within 48 hours)
  4. Check in each week (a quick rating and your numbers)
- A "Meet your team" button advances to Step 2

**Step 2 — Meet Your Team**
- Shows the student's assigned coach and CSM (Customer Success Manager) with name, role, and email
- Each team member has a profile card with an avatar (initials) and a direct email link
- A "Set your goal" button advances to Step 3

**Step 3 — Set Your Goal + Confirm Time Zone**
- **Goal input**: A free-text area where the student writes what they want to achieve by the end of the program (e.g. "Land a senior marketing role by June"). This goal is shown to the coach and CSM every week.
- **Time zone selector**: Auto-detected from the student's device (IANA format, e.g. "America/New_York"). The student can change it from a list of common zones. This is used so all call times display in the student's local time.
- Finishing marks the student as "onboarded" and saves the time zone. The student lands on the dashboard.

### 1.2 Home (Dashboard)

The main landing page after onboarding. Two columns:

**Left Column:**
- **Lime welcome band**: A branded green header showing the current week number (e.g. "WEEK 4 OF 12"), a personalized "Welcome back, [First name]" greeting, and the student's goal
- **12-segment progress track**: A horizontal bar with 12 segments — filled (ink) for completed weeks, a highlighted ring for the current week, and faded for future weeks. Animates left-to-right on load.
- **"This week" card** (the next-step engine): A smart card that always tells the student the single most important thing to do next. It adapts based on the student's state:
  - *First login*: "Book your Week 1 coaching call"
  - *Call not booked*: "Book this week's call with [Coach] to unlock your homework"
  - *Time requested*: "You've requested a different time. [CSM] will get back to you within 1 business day"
  - *Call booked*: "Your call with [Coach] is soon. Watch this week's lesson before then"
  - *Homework open*: "Your Week X homework is due [date]"
  - *Submitted*: "Submitted. [Coach] will send feedback by [date]"
  - *Complete*: "You did it. All 12 weeks complete."
  - *Paused*: "Your program is paused until [date]. Your work is saved."
  - If the student is behind (10+ days on the current week), the message shifts to a supportive tone and adds a "catch up" secondary line
  - If there's unread feedback, a secondary line surfaces it with priority
- **"View full program" link**: A quiet text link to the full Program timeline
- **Results trend card** (Level 3): Shows the student's weekly results numbers (e.g. "Leads per week: 2 → 5 → 8") with a label. Shows "Your weekly check-in will show your numbers here after Week 1" if no data yet.

**Right Column:**
- **"Your support" label**
- **Your next call card**: Shows the next booked coaching call (week, time slot) with a "Join video call" button (links to the video meeting URL). If no call is booked, shows a prompt to book one. Includes a "Book a support call with [CSM first name]" link to the Sessions page.
- **Coach card**: The student's assigned coach with avatar (initials), name, "Coach" role label, and an email link
- **CSM card**: The student's assigned CSM with avatar (initials), name, "Customer Success Manager" role label, a message about booking support calls anytime, and a "Book a support call with [CSM first name]" button
- **WhatsApp group card**: A clickable card linking to the student's private WhatsApp support channel (1:1 chat with their CSM)
- **Your playbook card**: A link to the Playbook page — "All your homework and feedback in one place"

**Announcements**: If there's an active program-wide announcement (active until a future date), it shows as a banner above the columns.

### 1.3 Program Page

A vertical timeline showing all 12 weeks as a roadmap:

- **Header**: "Your 12-week program" with a summary line ("3 weeks planted · you're standing on Week 4 · 8 to go")
- **Timeline**: Each week is a card on a connecting line down the left side, with:
  - A **flag icon node** at the left:
    - Filled ink flag = complete
    - Lime (signal) flag = current week (with a pulse animation)
    - Lock icon = locked (future weeks)
  - **Current week card**: Larger, lime-tinted, with a "Continue Week X" button — the eye lands there first
  - **Completed week cards**: Show compact progress dots (Homework, Feedback)
  - **Locked week cards**: Faded, with a lock icon and "Locked" label; clicking is blocked
  - Each card shows: Week number, status label (You are here / Complete / Submitted / Up next / Locked), the week title, and the week's goal
- Clicking any unlocked week navigates to that week's page
- Locked weeks (future) cannot be opened — the student cannot skip ahead

### 1.4 Week Page

The most detailed page — where the student does the actual work for a given week:

**Block 1 — About This Week**
- Section label "WEEK X OF 12"
- The week's title and goal
- If it's the current week, a status badge shows the current week status (Book your call / Call booked / Homework open / Submitted / Complete)

**Block 2 — Lesson**
- If the week has a lesson: an embedded video player (iframe) and/or a text body
- The lesson content comes from the curriculum data (12 weeks of defined content)

**Block 3 — Materials**
- Download buttons for the week's materials (e.g. "Vision Canvas Template", "Week 1 Workbook")
- Resource tags for additional resources (e.g. "Positioning Worksheet · PDF", "Why goals fail · Video")

**Block 4 — Book Your Coaching Call**
- If no call is booked: shows available booking slots (real availability from the connected round-robin calendar) and a "None of these work? Request another time" link
- If a call is booked: a confirmation ("Call booked — homework is now unlocked below") and a "Join video call" link
- If a time request is pending: "Time requested — your CSM will get back to you within 1 business day"
- **Time request form**: If the available slots don't work, the student can request a different time by entering preferred days/times (e.g. "Weekday mornings, or after 3 PM") and an optional note. This creates a time request that the CSM handles in their Today queue.

**Shared Call Summary** (when a coach logs one)
- If the coach has logged a shared summary for this week's call, it appears as a "From your call with [Coach first name]" block with the summary text and up to 3 numbered action items. This appears next to the coaching call block, not inside the homework section.

**Block 5 — Your Homework**
- The homework prompt (from curriculum data, e.g. "Write your 12-week vision in 3 sentences. What changes by the end?")
- Resource tags for homework-relevant resources
- **The submission form** is locked until a coaching call is booked (or a CSM manually unlocks it). If locked, shows: "Book this week's coaching call to unlock submission."
- **Homework form** (once unlocked):
  - Required: "Your written answer" (textarea)
  - Optional: File upload (documents/images) and/or a link
  - "What are you stuck on?" (optional) — this becomes the "blocker question" the coach sees
  - **Autosave**: Drafts are saved to the browser's local storage and restored if the student returns
  - On submit: "Submitted. Your coach will review it within 48 hours." The draft is cleared.
- **Submitted state** (after submission): Shows the submitted homework, the coach's feedback (when ready), and the weekly check-in:
  - **Weekly check-in**: A rating (1–5) and two optional results numbers:
    - **Metric 1** (e.g. "Leads or conversations started this week") — required
    - **Metric 2** (e.g. "Sales calls booked this week") — optional
    - Both are skippable but feed the results trend on Home
  - **"Share a win"** (Level 3): An optional, collapsed-by-default prompt: "Any win this week?" The student can share a win (e.g. "Closed my first client!"). Wins save to the wins log with full history — the same log the CSM sees for testimonials. Optional and collapsed after submission.
- **Unread feedback**: When the coach leaves feedback, the week page stamps it as viewed the next time the student opens the week

**Locked week notice**: If the student navigates to a future (locked) week, they see a "Week X is locked" message with a "Go to Week [current]" button.

### 1.5 Playbook Page

A collected record of everything the student has written and all feedback received:

- **Header**: "Your 12-week playbook" with a description, weeks completed count, and the student's goal
- **Completed weeks**: Each week with a homework submission appears as a card showing:
  - Week number and title, with submission date
  - "Your Homework" — the written answer, attached link (if any), and file name (if any)
  - "What You Were Stuck On" — the blocker question (if answered)
  - "Feedback from [Coach first name]" — the coach's feedback text (when available), shown with a signal (lime) dot
- **Empty state**: If no homework has been submitted yet, shows a "No homework yet" message with a link to the current week
- **Print tip**: A hint to use the browser's print function (Ctrl+P / Cmd+P) to save the playbook as a PDF

### 1.6 Sessions Page

A unified view of all upcoming calls and support bookings:

- **Upcoming calls**: A list showing all booked calls (coaching and support) with:
  - Avatar (initials), call type ("Coaching call — Week X" or "Support call"), the time slot, and who the call is with (name + role)
  - A "Join video call" button (links to the video meeting URL) when available
  - Empty state: "No calls booked yet" with a link to book the current week's coaching call
- **Book a support call**: Shows the student's assigned CSM with avatar, name, and role, a message about booking anytime, and four CSM time slot buttons (e.g. "Tomorrow · 10:00 AM", "Tomorrow · 2:00 PM", "Friday · 11:00 AM", "Friday · 3:30 PM"). Clicking a slot books a support call.

### 1.7 Support Page

The student's hub for all support resources:

- **Your Coach card**: Coach name, avatar, role, and email link
- **Your Customer Success Manager card**: CSM name, avatar, role, and email link, plus a message about booking support calls anytime
- **"Message your support team"** — A 1:1 WhatsApp chat link (direct chat with the student's CSM via the business WhatsApp number, routed through the CRM's WhatsApp integration)
- **"Join the community group"** — An invite link to the general WhatsApp community group (stored as a configurable link)
- **Pause my program** (Level 2): A card that lets the student request a program pause:
  - Click "Pause my program" to expand a form
  - Enter a reason (e.g. "Travel for a week, or a busy stretch at work")
  - Enter a requested resume date (date picker)
  - Submit sends the request to the CSM for review (within 1 business day)
  - States: "Pause requested" (awaiting decision), "Program paused" (approved — shows resume date), or "Pause denied" (with a supportive message)
- **Resources library**: A list of all materials and resources from unlocked weeks, each showing the label, week number, and type (Download / PDF / Video / Tool). Locked weeks' resources don't appear until the student reaches that week.

### 1.8 Student Navigation

The student portal has a sidebar/top navigation with:
- **Home** (dashboard)
- **Program** (the 12-week roadmap)
- **Sessions** (upcoming calls + book support)
- **Support** (team contacts + resources + pause)

---

## 2. Coach Workspace

The coach workspace is the coach's daily operating surface for their assigned students. Accessed at `/ops` by users with the "coach" role.

### 2.1 Today Tab

The coach's daily landing — what needs attention right now:

- **Header**: "Today" with a count line (e.g. "2 to review · 3 calls today · 1 overdue")
- **Feedback to give panel**: Homework submissions awaiting the coach's review, sorted oldest first. Each item shows the student name, week number, and how long ago it was submitted, with a due badge:
  - "Due in Xh" (normal, >12h remaining)
  - "Due in Xh" (urgent, <12h remaining)
  - "Overdue by Xd" (red, past the 48-hour promise)
  - "Feedback sent" (normal, once feedback is given)
  - Clicking opens the student's profile page to give feedback
- **Calls today panel**: All coaching calls scheduled for today, each as a card showing:
  - Student name and week number
  - Call time (formatted, e.g. "Tue, 10:00 AM")
  - "Join" button (links to the video call)
  - **Call prep summary**: The last weekly check-in rating, what the student was stuck on, and the last session note (outcome + first line) — so the coach walks in prepared
  - If no calls today: shows the next upcoming call ("No calls today · Next call: [time] with [student]")
- **Notes to log panel** (when overdue): Calls that have passed without a session note logged. Each shows the student name, week, and call time, with a "Log outcome" button to open the student profile and record the session.

### 2.2 Schedule Tab

A full view of upcoming calls with a **List/Calendar toggle** in the top-right:

- **List view** (default): Upcoming coaching calls grouped by day (e.g. "Monday, Nov 25"). Each day shows its calls as cards with the same call prep info as the Today tab. Also surfaces "Notes to log" (overdue session notes) as a highlighted panel.
- **Calendar view**: A month grid where days with calls show colored dots. Clicking a day shows its calls. The toggle lets the coach switch between seeing calls in a list or on a visual calendar.

### 2.3 Review Tab

A focused view for managing the feedback backlog:

- **Header**: "Review" with submission count and overdue count (e.g. "5 submissions awaiting feedback · 2 overdue")
- **Feedback turnaround panel**: A visual gauge showing where the coach's reviews stand against the 48-hour promise. The gauge shows the distribution of due states (normal / urgent / overdue).
- **Feedback backlog panel**: All submissions awaiting feedback, sorted oldest first. Each item shows student name, week, and submission age, with a due badge. Clicking opens the student profile to give feedback. Empty state: "All caught up. No submissions awaiting feedback."

### 2.4 Roster Tab

A full overview of the coach's assigned students:

- **Roster health panel**: A visual health strip showing the distribution of Green / Yellow / Red / Paused students
- **Week distribution panel**: Shows where students are across the 12 weeks (how many in Week 1, Week 2, etc.)
- **Your roster table**: A sortable table of all assigned students:
  - Columns: Student name, Week (e.g. "4 / 12"), Status (week status badge), Health (health badge), Last activity (days ago)
  - Sort toggle: "By week" or "By health"
  - Paused students appear faded with their pause-until date
  - Clicking any row opens the student's profile page

### 2.5 Coach Workspace — Shared Building Blocks

- **Call card**: A reusable card showing student name, week, time, a "Join" video link, and the call prep summary (last check-in, stuck-on, last note)
- **Due badge**: Color-coded by urgency (overdue = red, urgent = bold, normal = muted)
- **Panel**: A bordered card with a title, optional subtitle, and optional action slot

---

## 3. CSM Workspace

The CSM (Customer Success Manager) workspace is the CSM's daily surface for managing their assigned students' health and interventions. Accessed at `/ops` by users with the "csm" role.

### 3.1 Today View

The CSM's prioritized action queue:

- **Header**: "Today" with a count line (e.g. "3 students need your attention today" or "You're all caught up — no one needs attention today")
- **Health stat cards**: Three cards showing the count of Red, Amber (Yellow), and Green students in the CSM's portfolio:
  - Red: filled red dot
  - Amber: hollow circle (muted)
  - Green: filled signal (lime) dot
- **Today's queue panel**: A prioritized, sorted list of items needing the CSM's attention. Each item shows an icon, the student name, a priority label, and a reason. Sorted by priority (lowest = highest priority):
  1. **Red alert** (priority 1) — Students with Red health status; reason shows the health reason
  2. **Coach flag** (priority 2) — Open coach handoff flags; reason shows the coach's flag note
  3. **Pause request** (priority 2) — Students with a pending pause request; reason shows the pause reason and requested resume date
  4. **Call today** (priority 3) — Calls scheduled for today; reason shows the call time
  5. **Time request** (priority 3) — Overdue time requests (> 1 business day unresolved); reason shows the student and week
  6. **Overdue follow-up** (priority 4) — Interventions with a past follow-up date; reason shows the intervention reason
  7. **Milestone due** (priority 5) — Milestone check-ins at Weeks 1, 6, 10, 11 (welcome call, midpoint review, graduation); reason shows the milestone label
  8. **Pause ending** (priority 4) — Paused students whose pause ends within 2 days; reason shows the pause end date
  9. **Amber** (priority 6) — Students with Yellow health status; reason shows the health reason
  - Paused students only appear via the pause-ending reminder; otherwise they're excluded from the queue
  - Each item has an "Open →" button that navigates to the student's profile page

### 3.2 My Roster

- **Roster panel**: A table of all students assigned to the CSM:
  - Columns: Student name, Week (X / 12), Health (badge), Last login (days ago), Last activity (days ago)
  - Clicking any row opens the student's profile page

### 3.3 CSM Actions on the Student Profile

When a CSM opens a student's profile page (shared with coaches and leadership), they can:

- **View onboarding status**: A step tracker showing Account created → Welcome sent → First login → Week 1 call booked (with checkmarks for completed steps)
- **View the student's goal** (set during onboarding)
- **View call prep info**: Last check-in rating, what the student was stuck on, last session note
- **View this week's status** with a join video link
- **View coach materials**: Presentation slides, teaching notes, answer keys, and coach materials for the current week (visible to all internal roles, never to students)
- **View and manage homework**: See the student's homework submission, give coach feedback (if coach), see feedback status
- **Log session notes**: Record the call outcome (Showed / No-Show / Rescheduled), progress rating (On Track / Needs Support / Off Track), notes, a shared summary (visible to the student on their week page), and up to 3 action items
- **Coach flag block**: The coach can raise a handoff flag to the CSM (a note with the flag reason). The CSM sees it in their queue and can resolve it with a resolution note.
- **Log interventions** (CSM only): Record the reason, action taken, outcome, and an optional follow-up date. Interventions can optionally be shared with the coach.
- **View shared interventions**: Interventions shared with the coach appear on the coach's view of the student profile
- **View team context**: Coach and CSM names and emails
- **Mark recovery**: Flag a previously at-risk student as recovered (moves them back to Green)

### 3.4 Health Computation

The CSM workspace uses a health engine that computes each student's status:

- **Green**: On track — recent activity, homework progressing, no flags
- **Yellow (Amber)**: Stalled ≥ 7 days on the current week (early warning)
- **Red**: Stalled ≥ 14 days, or flagged "Off Track" by a coach, or other severe signals
- **Paused**: Program paused — excluded from the G/Y/R counts, only appears in the queue via the pause-ending reminder

The health engine respects open time requests: if a student has an unresolved time request that isn't yet overdue, they're not flagged as stalled (the delay is the CSM's, not the student's).

---

## 4. Ops Lead (Leadership) Workspace

The leadership workspace is the full operations command center with visibility across all students, coaches, and CSMs. Accessed at `/ops` by users with the "leadership" role.

### 4.1 Header & Actions

- **Title**: "Operations Command Center"
- **Subtitle**: "Full visibility across all students, coaches, and CSMs."
- **Action buttons** (leadership only):
  - **Content editor** — navigates to `/ops/content` to manage the 12-week curriculum content
  - **Manage team** — opens the Team Modal to add/edit staff (coaches and CSMs)
  - **Automation test** — opens the Automation Test Panel to simulate the onboarding webhook flow with a sample payload
  - **Onboard student** — opens the Onboarding Modal to manually create a student

### 4.2 Tab 1 — Leadership Overview

The bird's-eye view of the entire operation:

- **Stat cards** (4 cards in a grid):
  - **Active students**: Total count (excluding paused)
  - **Show rate**: Percentage of calls where the student showed up
  - **Avg session rating**: Average rating across all sessions (out of 5)
  - **Completion rate**: Percentage of students who have completed all 12 weeks
- **Health breakdown panel**: A donut chart showing the distribution of Green / Yellow / Red students, with a legend showing the count for each
- **Students per week stage panel**: A bar chart showing how many students are at each pipeline stage (Onboarded, Week 1, Week 2, … Week 12, Completed, Dropped/Paused)
- **Needs attention now panel** (danger-accented): A list of all Red students with their name, health reason, assigned CSM, and days at risk (with a clock icon). Empty state: "No red students. Everyone is on track."

### 4.3 Tab 2 — Student Health

A detailed health management view (also used by CSMs, scoped to their students):

- **At-risk students table**: All Yellow and Red students with columns:
  - Student, Health (badge), Reason, Days at risk, Coach, CSM, Action
  - CSM and leadership can: **Log intervention** (records an outreach call as "In progress") or **Mark recovered** (moves the student back to Green)
- **No activity in 7+ days panel**: Students with no activity in the last 7 days, showing name and days since last activity + current week
- **Recently recovered panel**: Students who were recently moved from at-risk back to Green, showing recovery count

### 4.4 Tab 3 — Coach Performance

A leaderboard of all coaches:

- **Coach leaderboard table** (sorted by Green % then avg rating):
  - Columns: Coach (with a trophy icon for the top performer), Students (active count), Green % (with a metric bar), Avg rating (red if < 3), Show rate (red if < 70%), HW rate (homework submission rate), Completion rate
  - Footer note: "Flags: show rate below 70% or average rating below 3 highlighted in red."

### 4.5 Tab 4 — CSM Productivity

A table of all CSMs:

- **CSM productivity table** with columns:
  - CSM, Assigned (student count), Green %, Yellow %, Red %, Interventions (count), Recovery (%), Red untouched (hours — flagged in red with an alert icon if > 24h)
  - Footer note: "Flag: any CSM with Red students untouched for more than 24 hours."

### 4.6 Content Editor

At `/ops/content` — an admin interface for managing the 12-week curriculum:

- Editable per-week content for each of the 12 weeks:
  - Week title, goal, intro text
  - Lesson content (video embed URL and/or text body)
  - Materials (download links)
  - Homework prompt
  - Resources (labels and types)
  - Coach-only materials: presentation slides URL, teaching notes, answer key, and coach materials links
- The content editor lets an admin update the curriculum without touching code. Changes save to the content store and reflect on the student Program and Week pages.

### 4.7 Manage Team (Team Modal)

A modal for adding and managing staff:

- **Add a new team member**: Enter name, email, role (coach or CSM), and optionally a max student capacity (for coaches, default 15)
- **Edit existing staff**: Change name, email, role, or capacity
- Creating a staff member also creates their login account (with the starter password) so they can sign in immediately

### 4.8 Automation Test Panel

An admin-only test panel (clearly labelled as a test, hidden in production):

- Simulates the onboarding webhook flow with a sample payload
- Runs the exact same `onboardStudent()` logic as the real webhook and the manual "Onboard student" button — so there's one onboarding path, not two
- Lets leadership test the flow without a live CRM webhook

### 4.9 Onboard Student (Onboarding Modal)

A modal for manually creating a student:

- Enter the student's name, email, phone, goal, and select a coach and CSM from dropdowns
- Creates the student record in the database with a linked login account (starter password)
- Sends a welcome email with the portal login link
- Sets Week 1 start date (next Monday after enrolment), curriculum version, and initial status (Book your call / Green)
- The same `onboardStudent()` function is used by the manual button, the automation test, and the automated CRM webhook — one path, not two

### 4.10 Onboarding Status Tracking

On the student profile page (visible to CSMs and leadership), the onboarding status shows a 4-step tracker:

1. **Account created** — the student record and login exist
2. **Welcome sent** — the welcome email/WhatsApp went out
3. **First login** — the student has logged in at least once
4. **Week 1 call booked** — the student has booked their first coaching call

Each step shows a checkmark (signal/lime) when complete, with the current step highlighted.

---

## 5. Shared Systems

These systems span all workspaces:

### 5.1 The Next-Step Engine

A single decision function (`computeNextStep`) determines what a student should do next. It reads from the student's existing fields — no new progression logic. The student's Home card, the week page status, and the CSM's understanding all derive from this one source.

### 5.2 Health Engine

A health computation function (`computeHealth`) evaluates each student's activity, homework progression, session notes, and flags to assign Green / Yellow / Red / Paused. The thresholds:
- Amber: stalled ≥ 7 days
- Red: stalled ≥ 14 days, or coach-flagged "Off Track"
- Paused: excluded from G/Y/R, only surfaces via pause-ending reminders

### 5.3 Weekly Check-In & Results Tracking (Level 3)

After submitting homework, the student completes a weekly check-in:
- A **1–5 rating** (how the week went)
- **Metric 1** (required but skippable): e.g. "Leads or conversations started this week"
- **Metric 2** (optional): e.g. "Sales calls booked this week"

These numbers feed the **results trend** shown on the student's Home, and the same trend is visible to the coach and CSM on the student's profile. This replaced the older milestones tracker with a simpler, two-number approach.

### 5.4 Wins Log (Level 3)

The "Share a win" prompt lets students optionally share a win each week (e.g. "Closed my first client!"). Wins are saved with full history and are visible to the CSM (for testimonials and success stories). This is the same wins log on both the student and CSM sides — not a separate field.

### 5.5 Coach Materials (Coach-Only Content)

Each week has coach-only materials that are visible to all internal roles (coach, CSM, leadership) but never to students:
- **Presentation slides** (external URL)
- **Teaching notes** (text)
- **Answer key** (text)
- **Coach materials** (additional download links)

### 5.6 Booking & Calendar Integration

Coaching call booking is wired to a **round-robin calendar** (ID: `f3lqIyvq28lTPnnQpktD`) connected through the CRM's calendar integration. The booking slots component pulls real availability so students see actual open times. CSM support calls use separate per-CSM slot mappings.

### 5.7 Time Zone Awareness

Each student's time zone is stored on their record (auto-detected on first login, editable during onboarding). All call times and booking slots display in the student's local time zone.

### 5.8 Session Notes & Shared Summaries

After a coaching call, the coach logs a session note with:
- **Outcome**: Showed / No-Show / Rescheduled
- **Progress rating**: On Track / Needs Support / Off Track
- **Notes**: Free-text notes
- **Shared summary** (optional): A summary the student sees on their week page ("From your call with [Coach]")
- **Action items** (optional): Up to 3 items the student sees as a numbered list

### 5.9 Coach Flags (Handoff System)

A coach can raise a flag to the CSM when a student needs attention. The flag includes a note and is open until the CSM resolves it (with a resolution note). Open flags appear in the CSM's Today queue at priority 2 (between Red alerts and calls).

### 5.10 Interventions

CSMs can log interventions for at-risk students:
- Reason, action taken, outcome
- Optional follow-up date (overdue follow-ups appear in the Today queue)
- Optionally shared with the coach (shared interventions appear on the coach's view of the student profile)

### 5.11 Pause Requests (Level 2)

Students can request a program pause from the Support page. The CSM reviews it within 1 business day:
- **Request**: Awaiting CSM decision (appears in the CSM's Today queue at priority 2)
- **Approved**: The student's program is paused until the resume date (excluded from health counts)
- **Denied**: The CSM declines with a supportive message

### 5.12 Announcements

Program-wide announcements can be shown on the student Home page. An announcement has a text body and an "active until" date — it shows as a banner above the dashboard columns while active.

---

## 6. Access & Permissions Model

> **Note**: This permissions model is prototype-level (interface enforcement) until the full Cloud migration with row-level security is complete.

### 6.1 Roles

| Role | Description |
|------|-------------|
| **student** | The learner. Sees only their own portal — their program, weeks, homework, sessions, and support. |
| **coach** | A coaching staff member. Sees only their assigned students. Can give homework feedback, log session notes, raise flags to CSMs. |
| **csm** | A Customer Success Manager. Sees their assigned students. Manages health, interventions, pause requests, time requests. |
| **leadership** | The operations lead / admin. Full visibility across all students, coaches, and CSMs. Can manage the team, content, onboarding, and automation. |

### 6.2 Scoping

- **Students** see only their own data (scoped by their student ID)
- **Coaches** see only students where `coachId === their staff ID`
- **CSMs** see only students where `csmId === their staff ID`
- **Leadership** sees all students and all staff

### 6.3 Login & Authentication

- Email/password login (Cloud-managed auth)
- Each staff member and student has a real login account
- Onboarding a student or adding a team member creates their login with a starter password
- The portal route gate redirects unauthenticated users to the login page; students are redirected away from `/ops`

### 6.4 Onboarding Flow

The onboarding flow has three entry points, all using the same `onboardStudent()` function:
1. **Manual**: Leadership or CSM clicks "Onboard student" and fills in the details
2. **Automation test**: Leadership uses the test panel with a sample payload
3. **Automated webhook**: (Planned) A CRM webhook fires when a contact moves to the "Enrolled – Ready for onboarding" stage, calling the same function

All three paths create the student record, assign a coach (capacity-based: the coach with the most free capacity), assign a CSM, set the Week 1 start date (next Monday), create the login, and send a welcome email.

---

## Appendix: The 12-Week Curriculum

| Week | Title | Goal |
|------|-------|------|
| 1 | Foundations & Vision | Clarify your north star and what success looks like at week 12 |
| 2 | Audience & Positioning | Define exactly who you serve and how you're different |
| 3 | Offer Architecture | Build an offer that's easy to say yes to |
| 4 | Lead Generation Engine | Pick one channel and a repeatable daily action |
| 5 | Sales Conversation | Run a discovery call that converts |
| 6 | Midpoint Review | Audit progress and recalibrate the plan |
| 7 | Fulfillment & Delivery | Deliver results consistently without burning out |
| 8 | Systems & Automation | Remove yourself from low-leverage tasks |
| 9 | Retention & Referrals | Turn clients into advocates |
| 10 | Scaling the Model | Identify the constraint to 2x growth |
| 11 | Leadership & Team | Build the team to run the machine |
| 12 | Graduation & Next Steps | Lock in momentum beyond the program |

Each week includes a lesson (video + text), downloadable materials, a homework prompt, and resources — all editable through the Content Editor.

---

*This document reflects the current state of the system. Features marked as "Level 2" or "Level 3" were built in subsequent development phases. The permissions model is prototype-level until the full Cloud migration is complete.*