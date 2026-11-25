/**
 * Guarantee compliance facts (guidebook section 08, item 18).
 *
 * Internal only. Shows the facts the guarantee depends on — attendance,
 * 48-hour gaps, task completion, applications, and interviews against the
 * two-interview target. It shows "needs management review" — never
 * "eligible" or "not eligible". The CSM never decides eligibility; the
 * system shows facts and routes the decision to management.
 *
 * All facts are derived from existing student fields — no new columns.
 */

import type { Student } from "./types";
import { TOTAL_WEEKS } from "./program-data";

/** The attendance threshold for the guarantee. Configurable until
 *  management confirms whether it covers individual coaching only or
 *  individual + group sessions (guidebook item 18). */
export const GUARANTEE_ATTENDANCE_PCT = 80;

/** The interview target for the guarantee (guidebook). */
export const GUARANTEE_INTERVIEW_TARGET = 2;

export interface GuaranteeFacts {
  /** Individual coaching sessions attended (Showed). */
  sessionsAttended: number;
  /** Individual coaching sessions booked total. */
  sessionsBooked: number;
  /** Attendance rate as a percentage (0–100). */
  attendancePct: number;
  /** Whether the attendance rate meets the 80% threshold. */
  attendanceMeets: boolean;
  /** Count of 48-hour communication gaps (follow-ups with no reply). */
  gap48Count: number;
  /** Dates of each 48-hour gap (ISO). */
  gap48Dates: string[];
  /** Whether the gap count is contract-relevant (three or more). */
  gapsContractRelevant: boolean;
  /** Homework weeks submitted (task completion). */
  homeworkSubmitted: number;
  /** Total weeks the student has reached. */
  weeksReached: number;
  /** Whether all reached weeks have submitted homework. */
  tasksComplete: boolean;
  /** Verified job applications logged. */
  applicationsVerified: number;
  /** Verified interviews logged. */
  interviewsVerified: number;
  /** Whether the verified interview count meets the target. */
  interviewsMeets: boolean;
  /** Coach-confirmed milestones (CV, LinkedIn). */
  milestonesConfirmed: string[];
  /** Overall headline: always "needs management review". */
  headline: "needs_management_review";
}

/** Compute the guarantee compliance facts from a student's record. */
export function computeGuaranteeFacts(s: Student): GuaranteeFacts {
  const notes = s.sessionNotes ?? [];
  const sessionsAttended = notes.filter((n) => n.outcome === "Showed").length;
  const sessionsBooked = notes.length;

  const attendancePct =
    sessionsBooked > 0 ? Math.round((sessionsAttended / sessionsBooked) * 100) : 0;
  const attendanceMeets = attendancePct >= GUARANTEE_ATTENDANCE_PCT;

  const followups = s.followups ?? [];
  const gaps = followups.filter((f) => f.status === "no_reply");
  const gap48Count = gaps.length;
  const gap48Dates = gaps.map((g) => g.repliedAt ?? g.sentAt ?? g.createdAt).sort();
  const gapsContractRelevant = gap48Count >= 3;

  const homeworkSubmitted = Object.keys(s.homework ?? {}).length;
  const weeksReached = Math.min(s.currentWeek, TOTAL_WEEKS);
  const tasksComplete = homeworkSubmitted >= weeksReached && weeksReached > 0;

  const outcomes = (s.outcomes ?? []).filter((o) => o.verification === "verified");
  const applicationsVerified = outcomes.filter((o) => o.type === "application").length;
  const interviewsVerified = outcomes.filter((o) => o.type === "interview").length;
  const interviewsMeets = interviewsVerified >= GUARANTEE_INTERVIEW_TARGET;

  const milestones: Record<string, { confirmedAt?: string } | undefined> = (s.milestones ??
    {}) as Record<string, { confirmedAt?: string } | undefined>;
  const milestonesConfirmed = Object.keys(milestones).filter((k) => milestones[k]?.confirmedAt);

  return {
    sessionsAttended,
    sessionsBooked,
    attendancePct,
    attendanceMeets,
    gap48Count,
    gap48Dates,
    gapsContractRelevant,
    homeworkSubmitted,
    weeksReached,
    tasksComplete,
    applicationsVerified,
    interviewsVerified,
    interviewsMeets,
    milestonesConfirmed,
    headline: "needs_management_review",
  };
}
