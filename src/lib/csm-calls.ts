/**
 * The six mandatory CSM calls (guidebook section 04), replacing the old
 * milestone check-ins at Weeks 1, 6, 10, 11.
 *
 * Weeks 0, 2, 4, 7, 10, 12. Each call is tracked on the student record via
 * `csmCalls`, and surfaced in the CSM Today queue with a booking link to the
 * CSM's calendar.
 */
import type { Student, CsmCall } from "./types";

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

/** Build the initial empty csmCalls record for a new student. */
export function emptyCsmCalls(): Record<number, CsmCall> {
  const out: Record<number, CsmCall> = {};
  for (const w of CSM_CALL_WEEKS) {
    out[w] = { week: w, status: "due" };
  }
  return out;
}
