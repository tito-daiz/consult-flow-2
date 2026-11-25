import type { Student, Staff, HealthStatus, Announcement, HomeworkSubmission } from "./types";
import { isProgramActive, isProgramPaused, isProgramExited, ProgramStatus } from "./types";
import { TOTAL_WEEKS } from "./program-data";
import { daysSince } from "./demo-store";

// Re-export the new guidebook health engine so existing imports of
// `computeHealth` from "@/lib/metrics" keep working.
export { computeHealth } from "./health";

export function studentsByCoach(students: Student[], coachId: string) {
  return students.filter((s) => s.coachId === coachId);
}

export function studentsByCsm(students: Student[], csmId: string) {
  return students.filter((s) => s.csmId === csmId);
}

export function programPct(s: Student) {
  return Math.round((s.weeksCompleted / TOTAL_WEEKS) * 100);
}

export function weekLocked(s: Student, week: number) {
  // A student cannot skip ahead: only the current week and completed weeks
  // are accessible. The next week unlocks only after homework is submitted
  // (which advances currentWeek), never while the current week is merely
  // "Ready to Book".
  return week > s.currentWeek;
}

/**
 * Whether the homework submission FORM is unlocked for a given week.
 * Only a booked COACHING call (or a CSM manual unlock) unlocks it — never
 * a booked CSM support call. Display logic only; progression is unchanged.
 */
export function homeworkFormUnlocked(s: Student, week: number): boolean {
  if (week < s.currentWeek) return true; // past weeks are reviewable
  if (week !== s.currentWeek) return false;
  if (s.bookedCall && s.bookedCall.week === week) return true;
  if (s.manualUnlock && s.manualUnlock.week === week) return true;
  return false;
}

/* ------------------------------------------------------------------ */
/* Shared thresholds (Level 1)                                        */
/* Both the portal's "behind" tone and the CSM dashboard's stalled      */
/* alert read from these constants so they never drift apart.          */
/* ------------------------------------------------------------------ */

/** CSM dashboard internal early warning: stalled ≥ 7 days → Yellow. */
export const STALLED_AMBER_DAYS = 7;
/** CSM dashboard internal red line: stalled ≥ 14 days → Red. */
export const STALLED_RED_DAYS = 14;
/** Portal "behind" tone: 10 calendar days past weekStartedDate
 *  (3 days past the derived 7-day due date). */
export const BEHIND_DAYS = 10;
/** Derived homework due date = weekStartedDate + 7 days. */
export const WEEK_DURATION_DAYS = 7;
/** Time-request staleness: 1 business day before the CSM is alerted. */
export const TIME_REQUEST_STALE_BUSINESS_DAYS = 1;
/** Coaching feedback turnaround (hours) for the "review overdue" alert. */
export const FEEDBACK_TURNAROUND_HOURS = 48;

/** Is a student behind (portal-side tone)? 10+ calendar days on the current week. */
export function isBehind(s: Student): boolean {
  return daysSince(s.weekStartedDate) >= BEHIND_DAYS;
}

/** Is the most recent open time request stale (> 1 business day, unresolved)? */
export function timeRequestOverdue(s: Student): boolean {
  if (!s.timeRequest || s.timeRequest.resolvedAt) return false;
  return daysSince(s.timeRequest.requestedAt) >= TIME_REQUEST_STALE_BUSINESS_DAYS;
}

/** The active program announcement (active until date not yet passed), or null. */
export function activeAnnouncement(announcements: Announcement[]): Announcement | null {
  const now = Date.now();
  const active = announcements.filter((a) => new Date(a.activeUntil).getTime() > now);
  if (active.length === 0) return null;
  return (
    active.sort(
      (a, b) => new Date(a.activeUntil).getTime() - new Date(b.activeUntil).getTime(),
    )[0] ?? null
  );
}

/* ------------------------------------------------------------------ */
/* The next-step engine (Level 1, Part C)                             */
/* ------------------------------------------------------------------ */

export type NextStepState =
  | "paused"
  | "complete"
  | "first-login"
  | "call-not-booked"
  | "time-requested"
  | "call-booked"
  | "homework-open"
  | "submitted";

export interface NextStep {
  state: NextStepState;
  message: string;
  ctaLabel: string;
  ctaTo?: string;
  secondaryLine?: string;
}

/**
 * THE single decision point for the student's next action.
 *
 * Precedence (highest first):
 *   1. Paused
 *   2. Complete (all 12 weeks done)
 *   3. First login (Week 1, nothing done)
 *   4. Time requested (open, unresolved)
 *   5. Coaching call not booked
 *   6. Call booked, not yet happened
 *   7. Homework open, not submitted
 *   8. Submitted, awaiting feedback
 *
 * "Behind" is a TONE, not a state: when a student is behind (≥10 days),
 * the engine still returns the normal state's CTA but rewrites the
 * message to be supportive and adds a catch-up secondary line. Unread
 * feedback takes priority over the catch-up line (only one secondary line).
 *
 * Everything is derived from existing fields — no new progression logic.
 */
export function computeNextStep(s: Student, coachName: string, csmName: string): NextStep {
  const firstName = s.name.split(" ")[0];
  const coachFirst = coachName.split(" ")[0];
  const csmFirst = csmName.split(" ")[0];
  const behind = isBehind(s);
  const hw = s.homework[s.currentWeek];
  const feedbackReady = hw?.reviewStatus === "Feedback ready";
  const unreadFeedback =
    feedbackReady &&
    (!hw?.feedbackViewedAt || (hw?.feedbackAt && hw.feedbackViewedAt < hw.feedbackAt));

  // --- 1. Paused (approved or payment) ---
  if (isProgramPaused(s)) {
    const until = s.pausedUntil
      ? new Date(s.pausedUntil).toLocaleDateString(undefined, { month: "short", day: "numeric" })
      : "a later date";
    return {
      state: "paused",
      message:
        s.programStatus === "paused_payment"
          ? `Your program is paused for payment. Your work is saved — once your instalment is settled, you'll pick right back up.`
          : `Your program is paused until ${until}. Your work is saved.`,
      ctaLabel: `Message ${csmFirst}`,
      ctaTo: "/portal/support",
    };
  }

  // --- 2. Exited (graduated, cancelled, or complete) ---
  if (isProgramExited(s) || s.weeksCompleted >= TOTAL_WEEKS) {
    const msg =
      s.programStatus === "graduated"
        ? "You graduated. Welcome to the alumni community."
        : s.programStatus === "additional_support"
          ? "You're in additional support — your coach and CSM are still here."
          : "You did it. All 12 weeks complete.";
    return {
      state: "complete",
      message: msg,
      ctaLabel: "View your program",
      ctaTo: "/portal/program",
    };
  }

  // --- 3. First login ---
  if (
    s.currentWeek === 1 &&
    s.weeksCompleted === 0 &&
    s.weekStatus === "Ready to Book" &&
    !s.bookedCall &&
    !s.timeRequest
  ) {
    return {
      state: "first-login",
      message: `Welcome, ${firstName}. Your first step is to book your Week 1 coaching call with ${coachFirst}.`,
      ctaLabel: "Start Week 1",
      ctaTo: `/portal/week/1`,
    };
  }

  // --- 4. Time requested ---
  if (s.timeRequest && !s.timeRequest.resolvedAt) {
    const step: NextStep = {
      state: "time-requested",
      message: `You've requested a different time. ${csmFirst} will get back to you within 1 business day.`,
      ctaLabel: "Open this week's lesson",
      ctaTo: `/portal/week/${s.currentWeek}`,
    };
    if (unreadFeedback) {
      step.secondaryLine = `New: ${coachFirst} left feedback on your Week ${hw!.week} homework →`;
    }
    return step;
  }

  // --- 5. Call not booked ---
  if (s.weekStatus === "Ready to Book" && !s.bookedCall) {
    const msg = behind
      ? "You're a little behind, and that's completely normal. Let's get you back on track."
      : `Book this week's call with ${coachFirst} to unlock your homework.`;
    const step: NextStep = {
      state: "call-not-booked",
      message: msg,
      ctaLabel: "Book coaching call",
      ctaTo: `/portal/week/${s.currentWeek}`,
    };
    if (unreadFeedback) {
      step.secondaryLine = `New: ${coachFirst} left feedback on your Week ${hw!.week} homework →`;
    } else if (behind) {
      step.secondaryLine = `Need help catching up? Book a call with ${csmFirst} →`;
    }
    return step;
  }

  // --- 6. Call booked, not happened yet ---
  if (s.bookedCall && s.weekStatus === "Call Booked") {
    const step: NextStep = {
      state: "call-booked",
      message: `Your call with ${coachFirst} is ${s.bookedCall.slot.toLowerCase().includes("today") ? "today" : "soon"}. Watch this week's lesson before then.`,
      ctaLabel: "Open lesson",
      ctaTo: `/portal/week/${s.currentWeek}`,
    };
    if (unreadFeedback) {
      step.secondaryLine = `New: ${coachFirst} left feedback on your Week ${hw!.week} homework →`;
    } else if (behind) {
      step.secondaryLine = `Need help catching up? Book a call with ${csmFirst} →`;
    }
    return step;
  }

  // --- 7. Homework open, not submitted ---
  if (s.weekStatus === "Homework Open" || (s.bookedCall && s.weekStatus !== "Homework Submitted")) {
    const due = new Date(
      new Date(s.weekStartedDate).getTime() + WEEK_DURATION_DAYS * 86400000,
    ).toLocaleDateString(undefined, { month: "short", day: "numeric" });
    const msg = behind
      ? "You're a little behind, and that's completely normal. Submitting your homework is the quickest way back on track."
      : `Your Week ${s.currentWeek} homework is due ${due}.`;
    const step: NextStep = {
      state: "homework-open",
      message: msg,
      ctaLabel: "Submit homework",
      ctaTo: `/portal/week/${s.currentWeek}`,
    };
    if (unreadFeedback) {
      step.secondaryLine = `New: ${coachFirst} left feedback on your Week ${hw!.week} homework →`;
    } else if (behind) {
      step.secondaryLine = `Need help catching up? Book a call with ${csmFirst} →`;
    }
    return step;
  }

  // --- 8. Submitted, awaiting feedback ---
  const feedbackDue = new Date(
    new Date(hw?.submittedAt ?? s.weekStartedDate).getTime() + FEEDBACK_TURNAROUND_HOURS * 3600000,
  ).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const step: NextStep = {
    state: "submitted",
    message: `Submitted. ${coachFirst} will send feedback by ${feedbackDue}.`,
    ctaLabel: "Preview next week",
    ctaTo: `/portal/week/${s.currentWeek}`,
  };
  if (unreadFeedback) {
    step.secondaryLine = `New: ${coachFirst} left feedback on your Week ${hw!.week} homework →`;
  } else if (behind) {
    step.secondaryLine = `Need help catching up? Book a call with ${csmFirst} →`;
  }
  return step;
}

/* ------------------------------------------------------------------ */
/* Health counts — excludes Paused from the G/Y/R counts             */
/* ------------------------------------------------------------------ */

export interface HealthCounts {
  green: number;
  yellow: number;
  red: number;
  total: number;
}

export function healthCounts(students: Student[]): HealthCounts {
  const c: HealthCounts = { green: 0, yellow: 0, red: 0, total: students.length };
  for (const s of students) {
    if (isProgramPaused(s) || isProgramExited(s)) continue; // excluded from G/Y/R
    if (s.healthStatus === "Green") c.green++;
    else if (s.healthStatus === "Yellow") c.yellow++;
    else if (s.healthStatus === "Red") c.red++;
  }
  return c;
}

export function noActivity7d(students: Student[]) {
  return students.filter((s) => isProgramActive(s) && daysSince(s.lastActivityDate) >= 7);
}

export function pausedStudents(students: Student[]) {
  return students.filter((s) => isProgramPaused(s));
}

/* ------------------------------------------------------------------ */
/* Today queue — Phase 1                                              */
/* ------------------------------------------------------------------ */

export type QueueKind =
  | "red-alert"
  | "coach-flag"
  | "call-today"
  | "time-request"
  | "pause-request"
  | "overdue-followup"
  | "milestone-due"
  | "pause-ending"
  | "yellow"
  | "followup-draft"
  | "followup-reply-due";

export interface QueueItem {
  id: string;
  studentId: string;
  studentName: string;
  kind: QueueKind;
  reason: string;
  priority: number;
  sortKey: number;
}

// The six mandatory CSM calls live in ./csm-calls.ts (guidebook section 04).
// Re-exported here so existing imports keep working.
export {
  CSM_CALL_WEEKS,
  CSM_CALL_LABELS,
  csmCallStatus,
  csmCallSchedule,
  csmCallDue,
  hasLateCsmCall,
} from "./csm-calls";
import { csmCallDue } from "./csm-calls";

/**
 * Build the Today queue for a CSM-scoped list of students.
 * Paused students are excluded from the G/Y/R queue items (they appear
 * only via the pause-ending reminder 2 days before their pause ends).
 */
export function buildTodayQueue(students: Student[]): QueueItem[] {
  const items: QueueItem[] = [];
  const now = Date.now();

  for (const s of students) {
    // Paused students (approved or payment): only the pause-ending reminder.
    if (isProgramPaused(s)) {
      if (s.pausedUntil) {
        const daysUntilPauseEnds = (new Date(s.pausedUntil).getTime() - now) / 86400000;
        if (daysUntilPauseEnds <= 2 && daysUntilPauseEnds >= 0) {
          const endDate = new Date(s.pausedUntil).toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
          });
          items.push({
            id: `${s.id}:pause-ending`,
            studentId: s.id,
            studentName: s.name,
            kind: "pause-ending",
            reason: `Pause ends ${endDate}. Check in before they restart.`,
            priority: 4,
            sortKey: new Date(s.pausedUntil).getTime(),
          });
        }
      }
      continue; // no other items for paused students
    }

    // Exited students (graduated, cancelled, complete): no queue items.
    if (isProgramExited(s)) continue;

    // Time-request overdue (CSM task, not a student health flag)
    if (timeRequestOverdue(s)) {
      items.push({
        id: `${s.id}:time-request`,
        studentId: s.id,
        studentName: s.name,
        kind: "time-request",
        reason: `Time request overdue: ${s.name} (Week ${s.timeRequest!.week})`,
        priority: 3,
        sortKey: new Date(s.timeRequest!.requestedAt).getTime(),
      });
    }

    // Pause request awaiting decision (Level 2) — priority 2, right after coach flags
    if (s.pauseRequest && s.pauseRequest.status === "request") {
      const resumeDate = new Date(s.pauseRequest.resumeDate).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
      });
      items.push({
        id: `${s.id}:pause-request`,
        studentId: s.id,
        studentName: s.name,
        kind: "pause-request",
        reason: `Pause requested: ${s.pauseRequest.reason} (resume ${resumeDate})`,
        priority: 2,
        sortKey: new Date(s.pauseRequest.requestedAt).getTime(),
      });
    }

    // 1. Red health alerts
    if (s.healthStatus === "Red") {
      items.push({
        id: `${s.id}:red`,
        studentId: s.id,
        studentName: s.name,
        kind: "red-alert",
        reason: s.healthReason || "At risk",
        priority: 1,
        sortKey: s.atRiskSince ? new Date(s.atRiskSince).getTime() : 0,
      });
    }

    // 1b. Open coach handoff flag (priority 2, between red and calls)
    if (s.coachFlag && !s.coachFlag.resolvedAt) {
      items.push({
        id: `${s.id}:coach-flag`,
        studentId: s.id,
        studentName: s.name,
        kind: "coach-flag",
        reason: `Coach flagged: ${s.coachFlag.note}`,
        priority: 2,
        sortKey: new Date(s.coachFlag.flaggedAt).getTime(),
      });
    }

    // 2. Calls scheduled today
    if (s.bookedCall && s.bookedCall.slot.toLowerCase().includes("today")) {
      items.push({
        id: `${s.id}:call-today`,
        studentId: s.id,
        studentName: s.name,
        kind: "call-today",
        reason: `Call at ${s.bookedCall.slot.replace(/.*·\s*/, "")}`,
        priority: 3,
        sortKey: Date.now(),
      });
    }

    // 3. Overdue follow-up tasks
    for (const iv of s.interventions) {
      if (iv.followUpDate && new Date(iv.followUpDate).getTime() < now) {
        items.push({
          id: `${s.id}:followup:${iv.id}`,
          studentId: s.id,
          studentName: s.name,
          kind: "overdue-followup",
          reason: `Follow-up: ${iv.reason}`,
          priority: 4,
          sortKey: new Date(iv.followUpDate).getTime(),
        });
      }
    }

    // 4. Six-call scheduler — the next actionable CSM call (guidebook §04).
    //    Surfaces as a Today item with the call label; the CSM books it from
    //    the student profile or the call workspace.
    const due = csmCallDue(s);
    if (due) {
      items.push({
        id: `${s.id}:milestone:${due.week}`,
        studentId: s.id,
        studentName: s.name,
        kind: "milestone-due",
        reason: `${due.label} (Week ${due.week})${due.status === "late" ? " — overdue" : ""}`,
        priority: 5,
        sortKey: new Date(s.weekStartedDate).getTime(),
      });
    }

    // 4b. Twice-weekly follow-ups (guidebook section 05).
    //    Draft follow-ups need to be sent; sent follow-ups past 48h need a
    //    "Did they reply?" prompt.
    for (const fu of s.followups ?? []) {
      if (fu.status === "draft") {
        items.push({
          id: `${s.id}:followup-draft:${fu.id}`,
          studentId: s.id,
          studentName: s.name,
          kind: "followup-draft",
          reason:
            fu.kind === "after_session"
              ? `Follow up after session (Week ${fu.sessionWeek})`
              : `Follow up before next session (Week ${fu.sessionWeek})`,
          priority: 4,
          sortKey: new Date(fu.createdAt).getTime(),
        });
      } else if (fu.status === "sent" && fu.sentAt) {
        const elapsedH = (now - new Date(fu.sentAt).getTime()) / 3600000;
        if (elapsedH >= 48) {
          items.push({
            id: `${s.id}:followup-reply:${fu.id}`,
            studentId: s.id,
            studentName: s.name,
            kind: "followup-reply-due",
            reason: `Did ${s.name.split(" ")[0]} reply? (sent ${Math.round(elapsedH / 24)}d ago)`,
            priority: 3,
            sortKey: new Date(fu.sentAt).getTime(),
          });
        }
      }
    }
    if (s.healthStatus === "Yellow") {
      items.push({
        id: `${s.id}:yellow`,
        studentId: s.id,
        studentName: s.name,
        kind: "yellow",
        reason: s.healthReason || "Needs attention",
        priority: 6,
        sortKey: new Date(s.lastActivityDate).getTime(),
      });
    }
  }

  return items.sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    return a.sortKey - b.sortKey;
  });
}

// computeHealth now lives in ./health.ts (guidebook seven-signal engine).
// It is re-exported above. The old single-function body was removed.

export function recentlyRecovered(students: Student[]) {
  return students.filter((s) => s.recoveredCount > 0);
}

/* ------------------------------------------------------------------ */
/* Coach & CSM metrics (unchanged surface; Paused excluded from counts) */
/* ------------------------------------------------------------------ */

export interface CoachMetric {
  coach: Staff;
  activeStudents: number;
  greenPct: number;
  avgRating: number;
  showRate: number;
  notesCompletion: number;
  homeworkRate: number;
  completionRate: number;
  avgDaysPerWeek: number;
}

export function coachMetrics(coach: Staff, students: Student[], all: Student[]): CoachMetric {
  const mine = studentsByCoach(all, coach.id).filter((s) => isProgramActive(s));
  const active = mine.length;
  const hc = healthCounts(mine);
  const greenPct = active ? Math.round((hc.green / active) * 100) : 0;
  const ratings = mine
    .filter((s) => s.feedbackRatings.length)
    .flatMap((s) => s.feedbackRatings.map((f) => f.rating));
  const avgRating = ratings.length
    ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10
    : 0;
  const notes = mine.flatMap((s) => s.sessionNotes);
  const showed = notes.filter((n) => n.outcome === "Showed").length;
  const booked = notes.length;
  const showRate = booked ? Math.round((showed / booked) * 100) : 0;
  const notesCompletion = showed ? Math.round((showed / showed) * 100) : 100;
  const submitted = mine.filter((s) => Object.keys(s.homework).length > 0).length;
  const homeworkRate = active ? Math.round((submitted / active) * 100) : 0;
  const completed = mine.filter((s) => s.weeksCompleted >= TOTAL_WEEKS).length;
  const completionRate = active ? Math.round((completed / active) * 100) : 0;
  const avgDaysPerWeek = 7;
  return {
    coach,
    activeStudents: active,
    greenPct,
    avgRating,
    showRate,
    notesCompletion,
    homeworkRate,
    completionRate,
    avgDaysPerWeek,
  };
}

export interface CsmMetric {
  csm: Staff;
  assigned: number;
  greenPct: number;
  yellowPct: number;
  redPct: number;
  interventions: number;
  recoveryRate: number;
  completionRate: number;
  redUntouchedHours: number;
}

export function csmMetrics(csm: Staff, all: Student[]): CsmMetric {
  const mine = studentsByCsm(all, csm.id).filter((s) => isProgramActive(s));
  const assigned = mine.length;
  const hc = healthCounts(mine);
  const pct = (n: number) => (assigned ? Math.round((n / assigned) * 100) : 0);
  const interventions = mine.reduce((a, s) => a + s.interventions.length, 0);
  const recovered = mine.filter((s) => s.recoveredCount > 0).length;
  const recoveryRate = assigned ? Math.round((recovered / assigned) * 100) : 0;
  const completed = mine.filter((s) => s.weeksCompleted >= TOTAL_WEEKS).length;
  const completionRate = assigned ? Math.round((completed / assigned) * 100) : 0;
  const redUntouched = mine.filter((s) => s.healthStatus === "Red" && s.interventions.length === 0);
  const redUntouchedHours = redUntouched.reduce((a, s) => {
    const hours = s.atRiskSince ? daysSince(s.atRiskSince) * 24 : 0;
    return Math.max(a, hours);
  }, 0);
  return {
    csm,
    assigned,
    greenPct: pct(hc.green),
    yellowPct: pct(hc.yellow),
    redPct: pct(hc.red),
    interventions,
    recoveryRate,
    completionRate,
    redUntouchedHours,
  };
}

export function showRateAll(students: Student[]) {
  const notes = students.flatMap((s) => s.sessionNotes);
  const showed = notes.filter((n) => n.outcome === "Showed").length;
  return notes.length ? Math.round((showed / notes.length) * 100) : 0;
}

export function avgRatingAll(students: Student[]) {
  const ratings = students
    .filter((s) => s.feedbackRatings.length)
    .flatMap((s) => s.feedbackRatings.map((f) => f.rating));
  return ratings.length
    ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10
    : 0;
}

export function completionRateAll(students: Student[]) {
  if (!students.length) return 0;
  const completed = students.filter((s) => s.weeksCompleted >= TOTAL_WEEKS).length;
  return Math.round((completed / students.length) * 100);
}

export function studentsPerStage(students: Student[]) {
  const stages: Record<string, number> = {};
  for (const s of students) {
    stages[s.pipelineStage] = (stages[s.pipelineStage] ?? 0) + 1;
  }
  return stages;
}

/**
 * Coach review overdue — refinement D (CSM dashboard, later phase).
 * A submission still in "Submitted" state (no feedback) past the promised
 * turnaround (48 hours for now).
 */
export function coachReviewOverdue(
  students: Student[],
  turnaroundHours = FEEDBACK_TURNAROUND_HOURS,
) {
  const out: { studentId: string; studentName: string; week: number; hoursLate: number }[] = [];
  const now = Date.now();
  for (const s of students) {
    for (const hw of Object.values(s.homework)) {
      if (hw.reviewStatus === "Submitted" && !hw.coachFeedback) {
        const hours = (now - new Date(hw.submittedAt).getTime()) / 3600000;
        if (hours >= turnaroundHours) {
          out.push({
            studentId: s.id,
            studentName: s.name,
            week: hw.week,
            hoursLate: Math.round(hours),
          });
        }
      }
    }
  }
  return out;
}
