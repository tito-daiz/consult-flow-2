/**
 * Today queue builder — extracted from metrics.ts so the queue logic
 * stays in a focused module (the parent file grew too large for inline edits).
 *
 * Build the Today queue for a CSM-scoped list of students. Paused students
 * are excluded from the G/Y/R queue items (they appear only via the
 * pause-ending reminder 2 days before their pause ends).
 */

import type { Student } from "./types";
import { isProgramPaused, isProgramExited } from "./types";
import { timeRequestOverdue, coachReviewOverdue, FEEDBACK_TURNAROUND_HOURS } from "./metrics";
import { csmCallDue } from "./csm-calls";
import { computeOnboardingTracker } from "./onboarding-tracker";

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
  | "followup-reply-due"
  | "onboarding-late"
  | "coach-review-overdue";

export interface QueueItem {
  id: string;
  studentId: string;
  studentName: string;
  kind: QueueKind;
  reason: string;
  priority: number;
  sortKey: number;
}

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

    // 4c. Onboarding tracker — late steps (guidebook section 03).
    if (s.onboardingStatus && s.onboardingStatus !== "week1_call_booked") {
      for (const step of computeOnboardingTracker(s)) {
        if (step.status === "late") {
          const mins = step.minutesLate ?? 0;
          const hrs = Math.round(mins / 60);
          items.push({
            id: `${s.id}:onboarding:${step.key}`,
            studentId: s.id,
            studentName: s.name,
            kind: "onboarding-late",
            reason: `Onboarding overdue: ${step.label}${hrs > 0 ? ` (${hrs}h late)` : ` (${mins}m late)`}`,
            priority: 3,
            sortKey: Date.now(),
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
