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
    const until = s.pauseRequest.resumeDate;
    const pauseDays = Math.max(0, (new Date(until).getTime() - Date.now()) / 86400000);
    return {
      ...s,
      programStatus: "paused",
      pausedUntil: until,
      weekStartedDate: new Date(
        new Date(s.weekStartedDate).getTime() + pauseDays * 86400000,
      ).toISOString(),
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
