/**
 * Twice-weekly follow-up queue (guidebook section 05).
 *
 * Two follow-ups per coaching week:
 *   1. "After session" — created when the coach logs session notes. Shows
 *      the coach's action items so the CSM can follow up with the student.
 *   2. "Before next session" — created 24–48 hours before the next booked
 *      coaching session. Shows the date and the task to check.
 *
 * Each follow-up has a ready-to-paste Saudi Arabic draft (from the message
 * template library) and a one-tap "sent" button with an optional note.
 *
 * The 48-hour response tracker: 48 hours after a follow-up is marked sent,
 * a "Did they reply?" prompt appears as a Today item. The answer feeds the
 * communication health signal (one gap = Yellow; 7+ days or repeated gaps =
 * Red) and keeps a running count with dates (three gaps are contract-relevant).
 *
 * Payment reminders never count as a follow-up.
 */

import type { Student, Followup } from "./types";
import { isProgramActive, isProgramPaused } from "./types";
import { daysSince } from "./demo-store";

/** Auto-detect a student reply: when a student sends a portal chat message,
 *  mark all "sent" follow-ups as "replied" — replacing the manual
 *  "Did they reply?" tap. Returns the student unchanged if there are no
 *  sent follow-ups to update. */
export function mutateAutoMarkReplied(s: Student): Student {
  const followups = s.followups ?? [];
  if (!followups.some((f) => f.status === "sent")) return s;
  const nowIso = new Date().toISOString();
  return {
    ...s,
    followups: followups.map((f) =>
      f.status === "sent" ? { ...f, status: "replied", repliedAt: nowIso } : f,
    ),
  };
}

export type FollowupKind = "after_session" | "before_next";

export type FollowupStatus = "draft" | "sent" | "replied" | "no_reply";

/** The 48-hour window for reply tracking. */
export const REPLY_WINDOW_HOURS = 48;

/** Number of reply gaps that are contract-relevant. */
export const CONTRACT_GAP_THRESHOLD = 3;

/** Days of no reply that trigger Red communication. */
export const NO_REPLY_RED_DAYS = 7;

/** Hours before the next session to surface the "before next session" follow-up. */
export const BEFORE_SESSION_WINDOW_HOURS = 48;

/**
 * All follow-ups for a student, sorted newest-first.
 */
export function studentFollowups(s: Student): Followup[] {
  return [...(s.followups ?? [])].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

/**
 * Follow-ups that are actionable right now: draft (needs to be sent) or
 * sent-but-no-reply-yet (the 48-hour prompt).
 */
export function actionableFollowups(s: Student): Followup[] {
  return studentFollowups(s).filter((f) => f.status === "draft" || f.status === "sent");
}

/**
 * Whether the 48-hour "Did they reply?" prompt is due for a sent follow-up.
 */
export function replyPromptDue(f: Followup): boolean {
  if (f.status !== "sent" || !f.sentAt) return false;
  const elapsed = (Date.now() - new Date(f.sentAt).getTime()) / 3600000;
  return elapsed >= REPLY_WINDOW_HOURS;
}

/**
 * Count of reply gaps (follow-ups marked "no_reply") — contract-relevant
 * at 3.
 */
export function replyGapCount(s: Student): number {
  return (s.followups ?? []).filter((f) => f.status === "no_reply").length;
}

/**
 * Whether any follow-up has been unanswered for 7+ days (Red trigger).
 */
export function hasStaleNoReply(s: Student): boolean {
  return (s.followups ?? []).some(
    (f) => f.status === "no_reply" && f.sentAt && daysSince(f.sentAt) >= NO_REPLY_RED_DAYS,
  );
}

/**
 * The communication signal level from follow-up reply tracking.
 * Returns null if there are no follow-ups yet (not_tracked).
 */
export function communicationLevel(s: Student): "green" | "yellow" | "red" | null {
  const followups = s.followups ?? [];
  if (followups.length === 0) return null;

  const gaps = replyGapCount(s);
  if (hasStaleNoReply(s) || gaps >= 2) return "red";
  if (gaps >= 1) return "yellow";
  return "green";
}

/**
 * Whether a student should have follow-ups generated (active, not paused).
 */
export function shouldTrackFollowups(s: Student): boolean {
  return isProgramActive(s) && !isProgramPaused(s);
}

/**
 * Build a "before next session" follow-up if the next coaching session is
 * within 48 hours and one doesn't already exist for it.
 */
export function maybeCreateBeforeSessionFollowup(s: Student): Followup | null {
  if (!shouldTrackFollowups(s)) return null;
  if (!s.bookedCall) return null;

  const slotIso = s.bookedCall.at;
  if (!slotIso) return null;

  const hoursUntil = (new Date(slotIso).getTime() - Date.now()) / 3600000;
  if (hoursUntil < 0 || hoursUntil > BEFORE_SESSION_WINDOW_HOURS) return null;

  // Don't duplicate if one already exists for this session
  const existing = (s.followups ?? []).some(
    (f) => f.kind === "before_next" && f.sessionWeek === s.bookedCall!.week,
  );
  if (existing) return null;

  return {
    id: `fu-${Date.now()}-before`,
    kind: "before_next",
    studentId: s.id,
    week: s.currentWeek,
    sessionWeek: s.bookedCall.week,
    status: "draft",
    draft: "",
    createdAt: new Date().toISOString(),
  };
}

/**
 * Build an "after session" follow-up from a coach's session notes.
 */
export function createAfterSessionFollowup(
  s: Student,
  week: number,
  actionItems: string[],
): Followup | null {
  if (!shouldTrackFollowups(s)) return null;
  if (actionItems.length === 0) return null;

  const existing = (s.followups ?? []).some(
    (f) => f.kind === "after_session" && f.sessionWeek === week,
  );
  if (existing) return null;

  return {
    id: `fu-${Date.now()}-after`,
    kind: "after_session",
    studentId: s.id,
    week: s.currentWeek,
    sessionWeek: week,
    status: "draft",
    draft: "",
    createdAt: new Date().toISOString(),
  };
}
