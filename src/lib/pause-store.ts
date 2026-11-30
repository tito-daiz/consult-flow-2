import type { Student } from "./types";
// isProgramPaused not needed here — applyDecidePauseRequest sets "paused"
// (approved request) which is correct. Payment pauses are set by the Day 7
// escalation flow, not the pause-request flow.

/**
 * Pure mutation helpers for Level 2 pause-request / onboarding flows.
 * The store calls these so it stays thin; the logic lives here.
 */

export function applyRequestPause(s: Student, reason: string, resumeDate: string): Student {
  return {
    ...s,
    pauseRequest: {
      status: "request",
      requestedAt: new Date().toISOString(),
      reason: reason.trim(),
      resumeDate,
      csmId: s.csmId,
    },
  };
}

export function applyDecidePauseRequest(
  s: Student,
  decision: "approved" | "denied",
  csmId: string,
  note?: string,
): Student {
  if (!s.pauseRequest) return s;
  const nowIso = new Date().toISOString();
  if (decision === "approved") {
    // Record when the pause starts, so reactivation can shift weekStartedDate
    // by the actual number of days paused. Do NOT shift weekStartedDate here —
    // the shift happens at reactivation time (when the student resumes).
    return {
      ...s,
      programStatus: "paused",
      pausedUntil: s.pauseRequest.resumeDate,
      pauseRequest: {
        ...s.pauseRequest,
        status: "approved",
        decidedAt: nowIso,
        decidedBy: csmId,
        decisionNote: note,
      },
    };
  }
  return {
    ...s,
    pauseRequest: {
      ...s.pauseRequest,
      status: "denied",
      decidedAt: nowIso,
      decidedBy: csmId,
      decisionNote: note,
    },
  };
}

export function applyCompleteOnboarding(s: Student): Student {
  return { ...s, onboarded: true };
}

/** Set program status with pause-aware weekStartedDate shifting.
 *  When pausing, records when the pause starts (pausedAt). When resuming
 *  to active, shifts weekStartedDate forward by the actual pause duration
 *  so "days on current week" doesn't accumulate while paused. Applies to
 *  both approved pauses and payment pauses. */
export function applySetProgramStatus(
  s: Student,
  status: import("./types").ProgramStatus,
  until?: string,
): Student {
  const isPause = status === "paused" || status === "paused_payment";
  let weekStartedDate = s.weekStartedDate;
  let pausedAt: string | undefined = s.pausedAt;
  if (isPause && !s.pausedAt) {
    pausedAt = new Date().toISOString();
  } else if (!isPause && s.pausedAt) {
    const pauseMs = Date.now() - new Date(s.pausedAt).getTime();
    weekStartedDate = new Date(new Date(s.weekStartedDate).getTime() + pauseMs).toISOString();
    pausedAt = undefined;
  }
  return {
    ...s,
    programStatus: status,
    pausedUntil: isPause ? (until ?? undefined) : undefined,
    weekStartedDate,
    pausedAt,
  };
}
