/**
 * Payment mutations (guidebook section 09, items 10–11).
 *
 * GHL is the source of truth for money — the app never creates invoices.
 * Instalment status is mirrored from CRM payment webhooks. These mutations
 * handle the CSM-side actions: sending reminders, escalating a Day-7
 * overdue instalment to management, and reactivating after payment.
 */

import type { Student, Instalment, PaymentEscalation } from "./types";
import { applySetProgramStatus } from "./pause-store";
import { isProgramPaused } from "./types";
import { daysSince } from "./demo-store";

/** Whether an instalment is overdue (due date passed, not paid). */
export function isInstalmentOverdue(inst: Instalment): boolean {
  if (inst.status === "paid") return false;
  return new Date(inst.dueDate).getTime() < Date.now();
}

/** Days an instalment is overdue (0 if not overdue). */
export function instalmentOverdueDays(inst: Instalment): number {
  if (!isInstalmentOverdue(inst)) return 0;
  return daysSince(inst.dueDate);
}

/** Whether an instalment is 7+ days overdue and unpaid — eligible for
 *  the Day-7 escalation (guidebook section 09). */
export function isDay7Overdue(inst: Instalment): boolean {
  return isInstalmentOverdue(inst) && instalmentOverdueDays(inst) >= 7;
}

/** Find the first Day-7 overdue instalment on a student, if any. */
export function findDay7Overdue(s: Student): Instalment | undefined {
  return (s.instalments ?? []).find((i) => isDay7Overdue(i));
}

/** Evaluate the payment health signal from mirrored instalments.
 *  - No instalments → not_tracked (never green).
 *  - Any overdue but student is engaged → yellow.
 *  - Refusal, disengagement, or serious stop-payment risk → red.
 *  (Red is set manually by the CSM via the sentiment/delivery manual signals;
 *   the payment signal itself is yellow for overdue, red only for failed.) */
export function paymentSignalLevel(s: Student): "not_tracked" | "green" | "yellow" | "red" {
  const inst = s.instalments ?? [];
  if (inst.length === 0) return "not_tracked";
  const hasFailed = inst.some((i) => i.status === "failed");
  if (hasFailed) return "red";
  const hasOverdue = inst.some((i) => isInstalmentOverdue(i));
  if (hasOverdue) return "yellow";
  return "green";
}

/** Record that a payment reminder was sent for an instalment. */
export function mutateSendPaymentReminder(s: Student, instalmentLabel: string): Student {
  const instalments = s.instalments ?? [];
  return {
    ...s,
    instalments: instalments.map((i) =>
      i.label === instalmentLabel
        ? {
            ...i,
            remindersSent: (i.remindersSent ?? 0) + 1,
            lastReminderAt: new Date().toISOString(),
          }
        : i,
    ),
    lastActivityDate: new Date().toISOString(),
  };
}

/** Escalate a Day-7 overdue instalment to management (guidebook item 11).
 *  Builds the case summary and sets the escalation to pending. */
export function mutateEscalatePayment(
  s: Student,
  instalmentLabel: string,
  summary: string,
): Student {
  const escalation: PaymentEscalation = {
    instalmentLabel,
    status: "pending",
    summary: summary.trim(),
    escalatedAt: new Date().toISOString(),
  };
  return {
    ...s,
    paymentEscalation: escalation,
    lastActivityDate: new Date().toISOString(),
  };
}

/** Decide a payment escalation. After approval:
 *  - set program status to "paused_payment"
 *  - create a VA task to remove community access
 *  - the pause message is drafted (the CSM sends it from the template library)
 *  After decline: the escalation is closed, no status change. */
export function mutateDecidePaymentEscalation(
  s: Student,
  decision: "approved" | "declined",
  decidedBy: string,
  note?: string,
): Student {
  const esc = s.paymentEscalation;
  if (!esc) return s;

  const updatedEsc: PaymentEscalation = {
    ...esc,
    status: decision,
    decidedBy,
    decidedAt: new Date().toISOString(),
    decisionNote: note?.trim() || undefined,
  };

  let updated: Student = {
    ...s,
    paymentEscalation: updatedEsc,
    lastActivityDate: new Date().toISOString(),
  };

  if (decision === "approved") {
    // Pause for payment via applySetProgramStatus so pausedAt is recorded.
    // This ensures reactivation shifts weekStartedDate by the actual pause
    // duration. Open-ended until payment is confirmed (no pausedUntil).
    updated = applySetProgramStatus(updated, "paused_payment");
    // Create a VA task to remove community access (reuse the vaTasks array).
    const vaTasks = updated.vaTasks ?? [];
    updated = {
      ...updated,
      vaTasks: [
        ...vaTasks,
        {
          id: `va-${Date.now()}`,
          type: "remove_community_access",
          status: "open",
          requestedBy: decidedBy,
          requestedAt: new Date().toISOString(),
          note: `Payment escalation approved: ${esc.instalmentLabel} overdue. Remove community access.`,
        },
      ],
    };
  }

  return updated;
}

/** Reactivate after CRM confirms payment (guidebook item 11).
 *  - revert program status to "active"
 *  - create a VA task to restore community access
 *  - clear the escalation
 *  - mark the triggering instalment as paid */
export function mutateReactivatePayment(
  s: Student,
  instalmentLabel: string,
  paidAt: string,
): Student {
  const inst = s.instalments ?? [];
  let updated: Student = {
    ...s,
    instalments: inst.map((i) =>
      i.label === instalmentLabel ? { ...i, status: "paid" as const, paidAt } : i,
    ),
    paymentEscalation: undefined,
    lastActivityDate: new Date().toISOString(),
  };

  // Only reactivate if currently paused for payment. Use applySetProgramStatus
  // so weekStartedDate shifts forward by the actual pause duration.
  if (s.programStatus === "paused_payment") {
    updated = applySetProgramStatus(updated, "active");
    // VA task to restore community access.
    const vaTasks = updated.vaTasks ?? [];
    updated = {
      ...updated,
      vaTasks: [
        ...vaTasks,
        {
          id: `va-${Date.now()}`,
          type: "restore_community_access",
          status: "open",
          requestedBy: s.csmId,
          requestedAt: new Date().toISOString(),
          note: `Payment confirmed: ${instalmentLabel}. Restore community access.`,
        },
      ],
    };
  }

  return updated;
}

/** Whether the student is currently paused for payment. */
export function isPausedForPayment(s: Student): boolean {
  return s.programStatus === "paused_payment";
}

/** Whether the student's payments are clear for booking the next coaching
 *  session (audit item A4). When the payment booking gate is enabled, a
 *  student cannot book until payment issues are resolved — but only after
 *  the guidebook's Day-7 procedure, not on the first day an instalment is
 *  late. A failed payment blocks immediately; a merely overdue instalment
 *  blocks only once it's 7+ days overdue (the same threshold as the Day-7
 *  escalation → Head of CSMs approval → pause). A paused-for-payment student
 *  is always blocked. `enabled` is driven by config
 *  (VITE_PAYMENT_BOOKING_GATE). */
export function paymentsClearForBooking(
  s: Student,
  enabled: boolean,
): { clear: boolean; reason?: string } {
  if (!enabled) return { clear: true };
  if (isPausedForPayment(s)) {
    return { clear: false, reason: "Program is paused for payment." };
  }
  const instalments = s.instalments ?? [];
  const failed = instalments.find((i) => i.status === "failed");
  if (failed) {
    return {
      clear: false,
      reason: `${failed.label} payment failed — contact your Customer Success Manager.`,
    };
  }
  // Only block after the guidebook's Day-7 threshold (not the first day late).
  const day7Overdue = instalments.find((i) => isDay7Overdue(i));
  if (day7Overdue) {
    return {
      clear: false,
      reason: `${day7Overdue.label} is 7+ days overdue — settle it with your Customer Success Manager to book your next session.`,
    };
  }
  return { clear: true };
}

/** Build a daily CSM payments view: Due · Overdue · Next 7 days · Next 30 days. */
export interface PaymentViewItem {
  studentId: string;
  studentName: string;
  instalment: Instalment;
  overdueDays: number;
}

export function buildDailyPaymentsView(students: Student[]): {
  overdue: PaymentViewItem[];
  due7: PaymentViewItem[];
  due30: PaymentViewItem[];
  failed: PaymentViewItem[];
} {
  const overdue: PaymentViewItem[] = [];
  const due7: PaymentViewItem[] = [];
  const due30: PaymentViewItem[] = [];
  const failed: PaymentViewItem[] = [];
  const now = Date.now();

  for (const s of students) {
    if (isProgramPaused(s)) continue;
    for (const inst of s.instalments ?? []) {
      const item: PaymentViewItem = {
        studentId: s.id,
        studentName: s.name,
        instalment: inst,
        overdueDays: instalmentOverdueDays(inst),
      };
      if (inst.status === "failed") {
        failed.push(item);
      } else if (isInstalmentOverdue(inst)) {
        overdue.push(item);
      } else if (inst.status === "pending") {
        const daysUntil = (new Date(inst.dueDate).getTime() - now) / 86400000;
        if (daysUntil <= 7) due7.push(item);
        else if (daysUntil <= 30) due30.push(item);
      }
    }
  }

  return { overdue, due7, due30, failed };
}
