/**
 * Daily morning-sweep report (audit item A16).
 *
 * A read-only digest the CSM team runs each morning: priorities, urgent
 * students and actions, payment collection status, and escalations. Visible
 * to operations/leadership. Everything is derived from existing student
 * fields and the Today-queue / payment engines — no new data is stored.
 */

import type { Student, Staff } from "./types";
import { isProgramActive, isProgramPaused, isProgramExited } from "./types";
import { buildTodayQueue, type QueueItem } from "./today-queue";
import {
  buildDailyPaymentsView,
  isDay7Overdue,
  findDay7Overdue,
  instalmentOverdueDays,
  isInstalmentOverdue,
} from "./payments";
import { daysSince } from "./demo-store";

export interface SweepSection<T> {
  title: string;
  count: number;
  items: T[];
}

export interface SweepUrgentItem {
  studentId: string;
  studentName: string;
  reason: string;
  kind: string;
  priority: number;
}

export interface SweepPaymentItem {
  studentId: string;
  studentName: string;
  instalmentLabel: string;
  amount: string;
  overdueDays: number;
  status: "overdue" | "failed" | "day7";
}

export interface SweepEscalationItem {
  studentId: string;
  studentName: string;
  type: "payment" | "refund" | "approval";
  status: string;
  summary: string;
  since: string;
}

export interface MorningSweep {
  generatedAt: string;
  csmId?: string | undefined;
  priorities: SweepSection<QueueItem>;
  urgent: SweepSection<SweepUrgentItem>;
  payments: {
    overdue: SweepPaymentItem[];
    failed: SweepPaymentItem[];
    day7: SweepPaymentItem[];
    due7: SweepPaymentItem[];
  };
  escalations: SweepSection<SweepEscalationItem>;
  onboardingLate: SweepSection<SweepUrgentItem>;
  paused: SweepSection<{ studentId: string; studentName: string; reason: string }>;
}

/** Build the morning sweep for a CSM-scoped (or whole-team) list of students. */
export function buildMorningSweep(
  students: Student[],
  _staff: Staff[],
  csmId?: string,
): MorningSweep {
  const active = students.filter((s) => isProgramActive(s));
  const paused = students.filter((s) => isProgramPaused(s));

  // 1. Priorities — the Today queue, top items only (priority <= 3).
  const queue = buildTodayQueue(students);
  const priorities = queue.filter((q) => q.priority <= 3);

  // 2. Urgent students & actions — red alerts, coach flags, overdue follow-ups,
  //    onboarding late, 48-hour reply-due. Collapsed to one row per student.
  const urgentMap = new Map<string, SweepUrgentItem>();
  for (const q of queue) {
    if (q.priority > 3) continue;
    const existing = urgentMap.get(q.studentId);
    if (!existing || q.priority < existing.priority) {
      urgentMap.set(q.studentId, {
        studentId: q.studentId,
        studentName: q.studentName,
        reason: q.reason,
        kind: q.kind,
        priority: q.priority,
      });
    }
  }
  const urgent = [...urgentMap.values()].sort((a, b) => a.priority - b.priority);

  // 3. Payments — overdue, failed, Day-7 escalation candidates, due in 7 days.
  const payView = buildDailyPaymentsView(students);
  const overdue: SweepPaymentItem[] = payView.overdue.map((p) => ({
    studentId: p.studentId,
    studentName: p.studentName,
    instalmentLabel: p.instalment.label,
    amount: p.instalment.amount,
    overdueDays: p.overdueDays,
    status: "overdue" as const,
  }));
  const failed: SweepPaymentItem[] = payView.failed.map((p) => ({
    studentId: p.studentId,
    studentName: p.studentName,
    instalmentLabel: p.instalment.label,
    amount: p.instalment.amount,
    overdueDays: p.overdueDays,
    status: "failed" as const,
  }));
  // Day-7: overdue by 7+ days and not yet escalated.
  const day7: SweepPaymentItem[] = [];
  for (const s of active) {
    if (s.paymentEscalation && s.paymentEscalation.status === "pending") continue;
    const inst = findDay7Overdue(s);
    if (inst) {
      day7.push({
        studentId: s.id,
        studentName: s.name,
        instalmentLabel: inst.label,
        amount: inst.amount,
        overdueDays: instalmentOverdueDays(inst),
        status: "day7",
      });
    }
  }
  const due7: SweepPaymentItem[] = payView.due7.map((p) => ({
    studentId: p.studentId,
    studentName: p.studentName,
    instalmentLabel: p.instalment.label,
    amount: p.instalment.amount,
    overdueDays: 0,
    status: "overdue",
  }));

  // 4. Escalations — pending payment escalations, refund requests, approvals.
  const escalations: SweepEscalationItem[] = [];
  for (const s of students) {
    if (s.paymentEscalation && s.paymentEscalation.status === "pending") {
      escalations.push({
        studentId: s.id,
        studentName: s.name,
        type: "payment",
        status: "pending",
        summary: s.paymentEscalation.summary || `${s.paymentEscalation.instalmentLabel} overdue`,
        since: s.paymentEscalation.escalatedAt,
      });
    }
    for (const a of s.approvals ?? []) {
      if (a.status === "pending") {
        escalations.push({
          studentId: s.id,
          studentName: s.name,
          type: a.type === "refund" ? "refund" : "approval",
          status: "pending",
          summary: a.summary,
          since: a.requestedAt,
        });
      }
    }
  }

  // 5. Onboarding late.
  const onboardingLate: SweepUrgentItem[] = queue
    .filter((q) => q.kind === "onboarding-late")
    .map((q) => ({
      studentId: q.studentId,
      studentName: q.studentName,
      reason: q.reason,
      kind: q.kind,
      priority: q.priority,
    }));

  // 6. Paused students (for awareness — who's out and why).
  const pausedItems = paused.map((s) => ({
    studentId: s.id,
    studentName: s.name,
    reason:
      s.programStatus === "paused_payment"
        ? "Paused for payment"
        : s.pauseRequest?.reason || "Paused (approved)",
  }));

  return {
    generatedAt: new Date().toISOString(),
    csmId,
    priorities: {
      title: "Today's priorities",
      count: priorities.length,
      items: priorities,
    },
    urgent: {
      title: "Urgent students & actions",
      count: urgent.length,
      items: urgent,
    },
    payments: { overdue, failed, day7, due7 },
    escalations: {
      title: "Pending escalations",
      count: escalations.length,
      items: escalations.sort((a, b) => new Date(a.since).getTime() - new Date(b.since).getTime()),
    },
    onboardingLate: {
      title: "Onboarding overdue",
      count: onboardingLate.length,
      items: onboardingLate,
    },
    paused: {
      title: "Paused students",
      count: pausedItems.length,
      items: pausedItems,
    },
  };
}
