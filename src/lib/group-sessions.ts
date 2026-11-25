/**
 * Group session attendance (guidebook item 19).
 *
 * Ahmed Al-Qahtani leads weekly live group sessions. He has no login for
 * the pilot, so a CSM or VA logs attendance on his behalf with `loggedBy`.
 *
 * Each session records the week, date, attendees (student ids), and who
 * logged it. Attendance counts toward the 80% guarantee threshold when
 * the calculation is configured to include group sessions.
 *
 * The 80% calculation is configurable until management confirms whether
 * the contractual threshold covers individual coaching only or
 * individual + group sessions.
 */

import type { Student } from "./types";

/** One weekly live group session. */
export interface GroupSession {
  /** Unique session id. */
  id: string;
  /** The program week this group session belongs to. */
  week: number;
  /** When the session took place (ISO date). */
  date: string;
  /** Topic or title of the session (optional). */
  title?: string | undefined;
  /** Student ids who attended. */
  attendees: string[];
  /** Staff id of who logged the attendance (CSM or VA). */
  loggedBy: string;
  /** When the attendance was logged (ISO). */
  loggedAt: string;
}

/**
 * Which sessions count toward the 80% attendance threshold.
 * - "individual" — individual coaching sessions only (the current default).
 * - "individual_and_group" — individual coaching + group sessions.
 *
 * Configurable until management confirms the contractual scope.
 */
export type AttendanceScope = "individual" | "individual_and_group";

/**
 * The configured attendance scope. Read from an env var so it can change
 * without a code deploy. Defaults to "individual" until management
 * confirms.
 */
export const ATTENDANCE_SCOPE: AttendanceScope =
  (typeof import.meta !== "undefined" &&
    (import.meta.env as Record<string, string | undefined>)[
      "VITE_ATTENDANCE_SCOPE"
    ]) === "individual_and_group"
    ? "individual_and_group"
    : "individual";

/** Count how many group sessions a student attended. */
export function groupSessionsAttended(s: Student): number {
  const sessions = s.groupSessions ?? [];
  return sessions.filter((gs) => gs.attendees.includes(s.id)).length;
}

/** Total group sessions logged (across all students — the cohort). */
export function groupSessionsTotal(s: Student): number {
  return (s.groupSessions ?? []).length;
}

/** Whether a student attended a given group session. */
export function attendedGroupSession(s: Student, sessionId: string): boolean {
  return (s.groupSessions ?? []).some(
    (gs) => gs.id === sessionId && gs.attendees.includes(s.id),
  );
}

/**
 * Combined attendance facts used by the guarantee panel.
 * Returns individual counts always; group counts only when the scope
 * includes group sessions.
 */
export interface AttendanceFacts {
  /** Individual coaching sessions attended. */
  individualAttended: number;
  /** Individual coaching sessions booked total. */
  individualTotal: number;
  /** Group sessions attended (0 if scope is individual-only). */
  groupAttended: number;
  /** Group sessions total (0 if scope is individual-only). */
  groupTotal: number;
  /** Combined attended (individual + group, if in scope). */
  combinedAttended: number;
  /** Combined total. */
  combinedTotal: number;
  /** Attendance rate as a percentage (0–100). */
  attendancePct: number;
}

/** Compute attendance facts for the guarantee, respecting the configured scope. */
export function computeAttendanceFacts(s: Student): AttendanceFacts {
  const notes = s.sessionNotes ?? [];
  const individualAttended = notes.filter((n) => n.outcome === "Showed").length;
  const individualTotal = notes.length;

  const includeGroup = ATTENDANCE_SCOPE === "individual_and_group";
  const groupAttended = includeGroup ? groupSessionsAttended(s) : 0;
  const groupTotal = includeGroup ? groupSessionsTotal(s) : 0;

  const combinedAttended = individualAttended + groupAttended;
  const combinedTotal = individualTotal + groupTotal;
  const attendancePct =
    combinedTotal > 0 ? Math.round((combinedAttended / combinedTotal) * 100) : 0;

  return {
    individualAttended,
    individualTotal,
    groupAttended,
    groupTotal,
    combinedAttended,
    combinedTotal,
    attendancePct,
  };
}
