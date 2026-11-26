/**
 * Payment panel (guidebook section 09, item 10).
 *
 * Shows the student's instalment schedule (mirrored from CRM — display
 * only, since CRM is the source of truth for money), the status of each
 * instalment, reminders sent, and the health effect. Includes the Day-7
 * overdue escalation button (item 11).
 *
 * Visible to CSM and leadership only.
 */

import { useState } from "react";
import { CreditCard, AlertTriangle, Clock, CheckCircle2, Send, ArrowRight } from "lucide-react";
import { useStore } from "@/lib/store";
import type { Student, Staff, Instalment } from "@/lib/types";
import {
  isInstalmentOverdue,
  instalmentOverdueDays,
  isDay7Overdue,
  findDay7Overdue,
} from "@/lib/payments";
import { daysSince } from "@/lib/demo-store";
import { cn } from "@/lib/utils";
import { PaymentEscalationCard } from "@/components/payment-escalation";

export function PaymentPanel({
  student,
  staff,
  role,
  currentStaffId,
}: {
  student: Student;
  staff: Staff[];
  role: "student" | "coach" | "csm" | "head_csm" | "leadership";
  currentStaffId: string;
}) {
  const { sendPaymentReminder } = useStore();
  const [sending, setSending] = useState<string | null>(null);

  const instalments = student.instalments ?? [];
  const day7 = findDay7Overdue(student);
  const canAct = role === "csm" || role === "leadership" || role === "head_csm";

  if (instalments.length === 0) {
    return (
      <div className="rounded-[14px] border border-border bg-card p-6">
        <div className="section-label mb-1">Payments</div>
        <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
          Instalment schedule
        </h2>
        <p className="mt-1 text-[13px] text-muted-foreground">
          No instalment schedule mirrored from CRM yet. The schedule appears here once the enrolment
          payment plan is set up in CRM and payment webhooks are connected.
        </p>
      </div>
    );
  }

  const handleReminder = (label: string) => {
    setSending(label);
    void sendPaymentReminder(student.id, label).then(() => setSending(null));
  };

  return (
    <div className="space-y-4">
      <div className="rounded-[14px] border border-border bg-card p-6">
        <div className="section-label mb-1">Payments</div>
        <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
          Instalment schedule
        </h2>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Mirrored from CRM — payment status is the source of truth there. This is display only.
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted-foreground">
                <th className="py-2 pr-3 font-medium">Instalment</th>
                <th className="py-2 pr-3 font-medium">Amount</th>
                <th className="py-2 pr-3 font-medium">Due</th>
                <th className="py-2 pr-3 font-medium">Status</th>
                <th className="py-2 pr-3 font-medium">Reminders</th>
                {canAct && <th className="py-2 pr-3 font-medium">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {instalments.map((inst, i) => (
                <tr key={i} className="border-b border-border/60">
                  <td className="py-2.5 pr-3 font-medium text-foreground">{inst.label}</td>
                  <td className="py-2.5 pr-3 text-muted-foreground">{inst.amount}</td>
                  <td className="py-2.5 pr-3 tabular-nums text-muted-foreground">
                    {new Date(inst.dueDate).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </td>
                  <td className="py-2.5 pr-3">
                    <InstalmentStatusBadge inst={inst} />
                  </td>
                  <td className="py-2.5 pr-3 tabular-nums text-muted-foreground">
                    {inst.remindersSent ? `${inst.remindersSent} sent` : "—"}
                    {inst.lastReminderAt && ` · ${daysSince(inst.lastReminderAt)}d ago`}
                  </td>
                  {canAct && (
                    <td className="py-2.5 pr-3">
                      {inst.status !== "paid" && (
                        <button
                          onClick={() => handleReminder(inst.label)}
                          disabled={sending === inst.label}
                          className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-card px-2.5 py-1.5 text-[12px] font-medium text-foreground transition-colors hover:border-foreground disabled:opacity-50"
                        >
                          <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
                          {sending === inst.label ? "Sending…" : "Reminder"}
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-3 text-[12px] text-muted-foreground">
          Health effect: late but engaged = Yellow; Red only with refusal, disengagement, or serious
          stop-payment risk. Payment reminders never count as a follow-up.
        </p>
      </div>

      {day7 && canAct && (
        <PaymentEscalationCard
          student={student}
          instalment={day7}
          role={role}
          currentStaffId={currentStaffId}
        />
      )}
    </div>
  );
}

function InstalmentStatusBadge({ inst }: { inst: Instalment }) {
  const overdue = isInstalmentOverdue(inst);
  const days = instalmentOverdueDays(inst);

  if (inst.status === "paid") {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-[6px] border px-2 py-0.5 text-[12px] font-medium"
        style={{ borderColor: "var(--signal)", color: "var(--signal)" }}
      >
        <CheckCircle2 className="h-3 w-3" strokeWidth={2} />
        Paid
      </span>
    );
  }
  if (inst.status === "failed") {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-[6px] border px-2 py-0.5 text-[12px] font-medium"
        style={{ borderColor: "var(--danger)", color: "var(--danger)" }}
      >
        <AlertTriangle className="h-3 w-3" strokeWidth={2} />
        Failed
      </span>
    );
  }
  if (overdue) {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-[6px] border px-2 py-0.5 text-[12px] font-medium"
        style={{ borderColor: "var(--danger)", color: "var(--danger)" }}
      >
        <Clock className="h-3 w-3" strokeWidth={2} />
        Overdue · {days}d
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-border px-2 py-0.5 text-[12px] font-medium text-muted-foreground">
      <Clock className="h-3 w-3" strokeWidth={2} />
      Pending
    </span>
  );
}
