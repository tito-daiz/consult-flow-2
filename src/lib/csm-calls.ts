/**
 * The six mandatory CSM calls (guidebook section 04), replacing the old
 * milestone check-ins at Weeks 1, 6, 10, 11.
 *
 * Weeks 0, 2, 4, 7, 10, 12. Each call is tracked on the student record via
 * `csmCalls`, and surfaced in the CSM Today queue with a booking link to the
 * CSM's calendar.
 */
import type { Student } from "./types";

/** A single mandatory CSM call record (guidebook section 04). Lives on the
 *  student's `csmCalls` map, keyed by milestone week. */
export interface CsmCall {
  /** Which milestone week this call belongs to (0, 2, 4, 7, 10, 12). */
  week: number;
  /** "due" = not yet booked; "booked" = slot chosen; "done" = happened;
   *  "late" = past its window without happening. */
  status: "due" | "booked" | "done" | "late";
  /** Human-readable slot label, e.g. "Tomorrow · 10:00 AM". */
  slot?: string | undefined;
  /** When the call was booked (ISO). */
  bookedAt?: string | undefined;
  /** When the call happened (ISO), set by the CSM. */
  completedAt?: string | undefined;
  /** Whether the call happened within its on-time window. */
  onTime?: boolean | undefined;
  /** Free-text notes the CSM recorded during/after the call. */
  notes?: string | undefined;
  /** Structured documentation form fields (guidebook section 04). */
  docFields?: Record<string, string> | undefined;
  /** The drafted Saudi Arabic follow-up message (from the template library). */
  followupDraft?: string | undefined;
  /** When the follow-up was sent (ISO), if the CSM marked it sent. */
  followupSentAt?: string | undefined;
  /** True if a CSM waived this call (e.g. staff unavailable) so it no longer
   *  blocks the student's coaching booking gate. The call is treated as
   *  satisfied without being marked "done". */
  waived?: boolean | undefined;
  /** When the call was waived (ISO), if applicable. */
  waivedAt?: string | undefined;
  /** The CSM staff id who waived the call. */
  waivedBy?: string | undefined;
  /** The reason the CSM gave for waiving the call. */
  waivedReason?: string | undefined;
}

/** The six milestone weeks. */
export const CSM_CALL_WEEKS = [0, 2, 4, 7, 10, 12] as const;

export const CSM_CALL_LABELS: Record<number, string> = {
  0: "Onboarding call",
  2: "Week 2 check-in",
  4: "Week 4 check-in",
  7: "Midpoint review",
  10: "Week 10 check-in",
  12: "Graduation call",
};

/** The guidebook's purpose for each call — shown in the call workspace prep. */
export const CSM_CALL_PURPOSE: Record<number, string> = {
  0: "Welcome the student, confirm their goal, set expectations, and book the first coaching session.",
  2: "Check early progress: CV and LinkedIn started, first homework done, any blockers.",
  4: "Review applications and outreach momentum; coach the student through early friction.",
  7: "Midpoint review: full journey so far — attendance, homework, outcomes, sentiment, payment.",
  10: "Final stretch: interviews, offers, salary negotiation; prepare the graduation report.",
  12: "Graduation call: review verified outcomes, deliver the before-and-after, agree next steps.",
};

/** On-time window: a call is "late" once the student passes week + 1. */
export const CSM_CALL_WINDOW_WEEKS = 1;

export type CsmCallStatus = "due" | "booked" | "done" | "late";

/** Compute the status of a single CSM call, deriving "late" when overdue. */
export function csmCallStatus(s: Student, week: number): CsmCallStatus {
  const recorded = s.csmCalls?.[week];
  if (recorded?.status === "done") return "done";
  if (recorded?.status === "booked") return "booked";
  if (s.currentWeek > week + CSM_CALL_WINDOW_WEEKS) return "late";
  return "due";
}

/** All six calls for a student with derived status, in week order. */
export function csmCallSchedule(
  s: Student,
): { week: number; status: CsmCallStatus; label: string; purpose: string }[] {
  return CSM_CALL_WEEKS.map((w) => ({
    week: w,
    status: csmCallStatus(s, w),
    label: CSM_CALL_LABELS[w] ?? `Week ${w} call`,
    purpose: CSM_CALL_PURPOSE[w] ?? "",
  }));
}

/**
 * The next actionable CSM call for a student: the student has reached the
 * milestone week (week 0 is always actionable) and the call isn't done yet.
 * Returns the first such call, or null.
 */
export function csmCallDue(
  s: Student,
): { week: number; label: string; status: CsmCallStatus } | null {
  for (const w of CSM_CALL_WEEKS) {
    const status = csmCallStatus(s, w);
    if (status === "done") continue;
    if (w === 0 || s.currentWeek >= w) {
      return { week: w, label: CSM_CALL_LABELS[w] ?? `Week ${w} call`, status };
    }
  }
  return null;
}

/** Whether any CSM call is overdue (late) for a student. */
export function hasLateCsmCall(s: Student): boolean {
  return CSM_CALL_WEEKS.some((w) => csmCallStatus(s, w) === "late");
}

/**
 * Whether a CSM call is satisfied for gate purposes: it's done, OR it has been
 * waived by a CSM (so the student is never blocked by staff availability).
 */
export function csmCallSatisfied(s: Student, week: number): boolean {
  const status = csmCallStatus(s, week);
  if (status === "done") return true;
  if (s.csmCalls?.[week]?.waived) return true;
  return false;
}

/**
 * The CSM-call booking gate (guidebook section 04). At a mandatory CSM call
 * week, the student's NEXT coaching session can't be booked until that CSM
 * call has happened (or been waived). Returns the blocking call week + label,
 * or null if no call blocks the student's current week.
 *
 * A call "blocks" when the student has reached its milestone week but it
 * isn't satisfied yet. We check the highest applicable milestone at or before
 * the student's current week.
 */
export function csmCallGate(
  s: Student,
): { week: number; label: string } | null {
  for (const w of CSM_CALL_WEEKS) {
    // Week 0 (onboarding call) must always be satisfied before any coaching.
    if (w === 0) {
      if (!csmCallSatisfied(s, 0)) {
        return { week: 0, label: CSM_CALL_LABELS[0] ?? "Onboarding call" };
      }
      continue;
    }
    // For later milestones: once the student has reached that week, the call
    // must be satisfied before booking the coaching session FOR that week.
    if (s.currentWeek >= w && !csmCallSatisfied(s, w)) {
      return { week: w, label: CSM_CALL_LABELS[w] ?? `Week ${w} call` };
    }
  }
  return null;
}

/** Build the initial empty csmCalls record for a new student. */
export function emptyCsmCalls(): Record<number, CsmCall> {
  const out: Record<number, CsmCall> = {};
  for (const w of CSM_CALL_WEEKS) {
    out[w] = { week: w, status: "due" };
  }
  return out;
}

/**
 * Waive a mandatory CSM call (guidebook section 04) so it no longer blocks
 * the student's coaching booking gate. The call is treated as satisfied
 * without being marked "done" — used when a CSM is unavailable so a student
 * is never blocked by staff availability. Records who waived it and why.
 */
export function waiveCsmCall(
  s: Student,
  week: number,
  by: string,
  reason: string,
): Student {
  const calls = s.csmCalls ?? {};
  const existing = calls[week] ?? { week, status: "due" as const };
  return {
    ...s,
    csmCalls: {
      ...calls,
      [week]: {
        ...existing,
        week,
        waived: true,
        waivedAt: new Date().toISOString(),
        waivedBy: by,
        waivedReason: reason || undefined,
      },
    },
    lastActivityDate: new Date().toISOString(),
  };
}
