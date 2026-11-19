import type { Student, Staff, HealthStatus } from "./types";
import { TOTAL_WEEKS } from "./program-data";
import { daysSince } from "./demo-store";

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

export interface HealthCounts {
  green: number;
  yellow: number;
  red: number;
  total: number;
}

export function healthCounts(students: Student[]): HealthCounts {
  const c: HealthCounts = { green: 0, yellow: 0, red: 0, total: students.length };
  for (const s of students) {
    if (s.healthStatus === "Green") c.green++;
    else if (s.healthStatus === "Yellow") c.yellow++;
    else c.red++;
  }
  return c;
}

export function noActivity7d(students: Student[]) {
  return students.filter((s) => daysSince(s.lastActivityDate) >= 7);
}

/* ------------------------------------------------------------------ */
/* Today queue — Phase 1                                              */
/* A prioritised list of students who need the CSM's attention today. */
/* Built entirely from existing fields; nothing in the student portal */
/* changes.                                                           */
/* ------------------------------------------------------------------ */

export type QueueKind = "red-alert" | "call-today" | "overdue-followup" | "milestone-due" | "amber";

export interface QueueItem {
  id: string; // student id + reason key (one open task per student per reason)
  studentId: string;
  studentName: string;
  kind: QueueKind;
  reason: string;
  priority: number; // 1 = highest (Red), 5 = lowest (Amber)
  sortKey: number; // within a group, oldest first
}

const MILESTONE_WEEKS = [1, 6, 10, 11];

/**
 * Build the Today queue for a CSM-scoped list of students.
 * Priority order:
 *   1. Red health alerts
 *   2. Calls scheduled today
 *   3. Overdue follow-up tasks
 *   4. Milestone check-ins due
 *   5. Amber students
 * Within each group, sorted oldest first (by the relevant date).
 *
 * Task hygiene: one open task per student per reason. An item is emitted
 * only when its condition is currently true, so it "auto-closes" the moment
 * the underlying field resolves (e.g. homework submitted, student logs in).
 */
export function buildTodayQueue(students: Student[]): QueueItem[] {
  const items: QueueItem[] = [];
  const now = Date.now();

  for (const s of students) {
    // 1. Red health alerts — always surface, sort by at-risk date (oldest first)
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

    // 2. Calls scheduled today — booked call with a slot that references "Today"
    if (s.bookedCall && s.bookedCall.slot.toLowerCase().includes("today")) {
      items.push({
        id: `${s.id}:call-today`,
        studentId: s.id,
        studentName: s.name,
        kind: "call-today",
        reason: `Call at ${s.bookedCall.slot.replace(/.*·\s*/, "")}`,
        priority: 2,
        sortKey: Date.now(),
      });
    }

    // 3. Overdue follow-up tasks — an intervention with a followUpDate in the past
    for (const iv of s.interventions) {
      if (iv.followUpDate && new Date(iv.followUpDate).getTime() < now) {
        items.push({
          id: `${s.id}:followup:${iv.id}`,
          studentId: s.id,
          studentName: s.name,
          kind: "overdue-followup",
          reason: `Follow-up: ${iv.reason}`,
          priority: 3,
          sortKey: new Date(iv.followUpDate).getTime(),
        });
      }
    }

    // 4. Milestone check-ins due — current week is a milestone week and the
    //    student hasn't moved past it (homework for that week not submitted)
    if (MILESTONE_WEEKS.includes(s.currentWeek) && !s.homework[s.currentWeek]) {
      const milestoneLabel =
        s.currentWeek === 1
          ? "Welcome call"
          : s.currentWeek === 6
            ? "Midpoint review"
            : "Graduation & renewal talk";
      items.push({
        id: `${s.id}:milestone:${s.currentWeek}`,
        studentId: s.id,
        studentName: s.name,
        kind: "milestone-due",
        reason: `${milestoneLabel} (Week ${s.currentWeek})`,
        priority: 4,
        sortKey: new Date(s.weekStartedDate).getTime(),
      });
    }

    // 5. Amber students — sort by last activity (oldest first)
    if (s.healthStatus === "Yellow") {
      items.push({
        id: `${s.id}:amber`,
        studentId: s.id,
        studentName: s.name,
        kind: "amber",
        reason: s.healthReason || "Needs attention",
        priority: 5,
        sortKey: new Date(s.lastActivityDate).getTime(),
      });
    }
  }

  return items.sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    return a.sortKey - b.sortKey;
  });
}

/**
 * Simulated health monitor — Phase 1.
 * Recomputes Health Status from raw signals on the fly so the queue and
 * profile reflect escalation without a background timer. Mirrors the
 * production "Health Monitor" workflow (see production checklist).
 *
 * Rules (from Part 10 of the brief):
 * - Stalled 7+ days with no week change → Amber, reason "Stalled 7+ days"
 * - Stalled 14+ days → Red, reason "Stalled 14+ days"
 * - No-show count >= 2 → Red
 * - Last session rating <= 2 → Red
 * - Coach "Off Track" → Red (already on session notes)
 * A student already Red/Amber from a stronger signal keeps that status.
 */
export function computeHealth(s: Student): {
  status: HealthStatus;
  reason: string;
} {
  const stalled = daysSince(s.weekStartedDate);
  let status: HealthStatus = "Green";
  let reason = "";

  // Coach flag (Off Track) — highest priority signal
  const offTrack = s.sessionNotes.some((n) => n.progress === "Off Track");
  if (offTrack) {
    status = "Red";
    reason = "Coach marked Off Track";
  }
  // Low rating (from session or weekly check-in — both write to feedbackRatings)
  if (s.lastSessionRating > 0 && s.lastSessionRating <= 2) {
    status = "Red";
    reason = reason
      ? `${reason}, rating ${s.lastSessionRating}/5`
      : `Low rating (${s.lastSessionRating}/5)`;
  }
  // No-shows
  if (s.noShowCount >= 2) {
    status = "Red";
    reason = reason ? `${reason}, ${s.noShowCount} no-shows` : `${s.noShowCount} no-shows`;
  }
  // Stalled 14+ days
  if (stalled >= 14 && status !== "Red") {
    status = "Red";
    reason = `Stalled ${stalled}+ days`;
  }
  // Stalled 7+ days
  if (stalled >= 7 && stalled < 14 && status === "Green") {
    status = "Yellow";
    reason = `Stalled ${stalled}+ days`;
  }
  // 1 no-show when otherwise Green
  if (s.noShowCount >= 1 && status === "Green") {
    status = "Yellow";
    reason = `${s.noShowCount} no-show`;
  }
  // Rating of exactly 3 when otherwise Green
  if (s.lastSessionRating === 3 && status === "Green") {
    status = "Yellow";
    reason = "Session rating dropped to 3";
  }

  return { status, reason };
}

export function recentlyRecovered(students: Student[]) {
  return students.filter((s) => s.recoveredCount > 0);
}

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
  const mine = studentsByCoach(all, coach.id);
  const active = mine.length;
  const hc = healthCounts(mine);
  const greenPct = active ? Math.round((hc.green / active) * 100) : 0;
  const ratings = mine.filter((s) => s.feedbackRatings.length).flatMap((s) => s.feedbackRatings.map((f) => f.rating));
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
  const mine = studentsByCsm(all, csm.id);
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
 * turnaround (48 hours for now). Returns the list of overdue submissions.
 */
export function coachReviewOverdue(students: Student[], turnaroundHours = 48) {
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
