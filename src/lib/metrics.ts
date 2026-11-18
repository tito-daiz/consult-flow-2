import type { Student, Staff } from "./types";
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
  const ratings = mine.filter((s) => s.feedbackRatings.length).flatMap((s) => s.feedbackRatings);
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
    .flatMap((s) => s.feedbackRatings);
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
