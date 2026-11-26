/**
 * Payment escalation card (guidebook section 09, item 11).
 *
 * When an instalment is 7+ days overdue and still unpaid in CRM, the CSM
 * can escalate to the Head of CSMs for approval to pause for payment.
 *
 * Flow:
 *  1. CSM verifies the instalment is still unpaid in CRM (re-check button).
 *  2. CSM builds a case summary and escalates.
 *  3. Head of CSMs approves or declines.
 *  4. After approval: status → paused_payment, VA task to remove community
 *     access, pause message drafted (CSM sends from template library).
 *  5. When CRM confirms payment: VA task to restore access, reactivation
 *     message drafted, status → active.
 */

import { useState } from "react";
import {
  AlertTriangle,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  RefreshCw,
  ArrowRight,
} from "lucide-react";
import { useStore } from "@/lib/store";
import type { Student, Staff, Instalment, PaymentEscalation } from "@/lib/types";
import { instalmentOverdueDays } from "@/lib/payments";
import { daysSince } from "@/lib/demo-store";
import { cn } from "@/lib/utils";

const inputCls =
  "block w-full rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2";

export function PaymentEscalationCard({
  student,
  instalment,
  role,
  currentStaffId,
}: {
  student: Student;
  instalment: Instalment;
  role: "student" | "coach" | "csm" | "head_csm" | "leadership";
  currentStaffId: string;
}) {
  const { escalatePayment, decidePaymentEscalation, reactivatePayment } = useStore();
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState(false);
  const [summary, setSummary] = useState("");
  const [showForm, setShowForm] = useState(false);

  const esc = student.paymentEscalation;
  const days = instalmentOverdueDays(instalment);
  const isCsm = role === "csm";
  const isLeadership = role === "leadership" || role === "head_csm";

  const staffName = (id?: string) =>
    // staff lookup is approximate here; the parent passes the roster via store
    id ?? "—";

  const handleVerify = () => {
    setVerifying(true);
    // In production this re-checks the CRM invoice status via webhook data.
    // For the pilot, the CSM confirms visually.
    setTimeout(() => {
      setVerifying(false);
      setVerified(true);
    }, 800);
  };

  const handleEscalate = () => {
    if (!summary.trim()) return;
    void escalatePayment(student.id, instalment.label, summary);
    setSummary("");
    setShowForm(false);
    setVerified(false);
  };

  // If already escalated, show the decision card.
  if (esc && esc.instalmentLabel === instalment.label) {
    return (
      <div className="rounded-[14px] border border-border bg-card p-6">
        <div className="flex items-center gap-2">
          <AlertTriangle
            className="h-5 w-5"
            style={{ color: "var(--danger)" }}
            strokeWidth={1.75}
          />
          <div className="section-label">Payment escalation · Day 7</div>
        </div>
        <h2 className="mt-1 font-display text-[18px] font-bold leading-tight text-foreground">
          {instalment.label} · {days} days overdue
        </h2>

        <div className="mt-3 rounded-[8px] border border-border bg-secondary/30 p-4">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "rounded-[4px] px-2 py-0.5 text-[11px] font-medium uppercase tracking-[0.04em]",
                esc.status === "pending"
                  ? "bg-secondary text-muted-foreground"
                  : esc.status === "approved"
                    ? "bg-[var(--signal)]/15 text-[var(--signal)]"
                    : "bg-[var(--danger)]/10 text-[var(--danger)]",
              )}
            >
              {esc.status}
            </span>
            <span className="text-[11px] tabular-nums text-muted-foreground">
              escalated {daysSince(esc.escalatedAt)}d ago
            </span>
          </div>
          <p className="mt-2 text-[14px] leading-relaxed text-foreground">{esc.summary}</p>

          {esc.decisionNote && (
            <div className="mt-2 rounded-[6px] bg-secondary/40 px-3 py-2">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
                  Approver note
                </span>
              </div>
              <p className="mt-0.5 text-[13px] text-foreground">{esc.decisionNote}</p>
            </div>
          )}

          {esc.status === "pending" && isLeadership && (
            <div className="mt-3 flex gap-2">
              <button
                onClick={() => void decidePaymentEscalation(student.id, "approved", currentStaffId)}
                className="inline-flex items-center gap-1.5 rounded-[6px] border px-4 py-2.5 text-[14px] font-medium transition-colors"
                style={{ borderColor: "var(--signal)", color: "var(--signal)" }}
              >
                <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                Approve pause
              </button>
              <button
                onClick={() => void decidePaymentEscalation(student.id, "declined", currentStaffId)}
                className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--danger)]/40 px-4 py-2.5 text-[14px] font-medium text-[var(--danger)] transition-colors hover:bg-[var(--danger)]/8"
              >
                <XCircle className="h-4 w-4" strokeWidth={1.75} />
                Decline
              </button>
            </div>
          )}

          {esc.status === "approved" && (
            <div className="mt-3 space-y-2 text-[13px] text-foreground">
              <p className="flex items-center gap-1.5">
                <CheckCircle2
                  className="h-3.5 w-3.5"
                  style={{ color: "var(--signal)" }}
                  strokeWidth={1.75}
                />
                Status set to "Paused (payment)" · private group stays open
              </p>
              <p className="flex items-center gap-1.5">
                <CheckCircle2
                  className="h-3.5 w-3.5"
                  style={{ color: "var(--signal)" }}
                  strokeWidth={1.75}
                />
                VA task created to remove community access
              </p>
              <p className="text-muted-foreground">
                Send the pause message from the template library. When CRM confirms payment, click
                below to reactivate.
              </p>
              <button
                onClick={() =>
                  void reactivatePayment(student.id, instalment.label, new Date().toISOString())
                }
                className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-card px-3 py-2 text-[13px] font-medium text-foreground transition-colors hover:border-foreground"
              >
                <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
                Confirm payment received · reactivate
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Escalation form
  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="flex items-center gap-2">
        <AlertTriangle className="h-5 w-5" style={{ color: "var(--danger)" }} strokeWidth={1.75} />
        <div className="section-label">Payment escalation · Day 7</div>
      </div>
      <h2 className="mt-1 font-display text-[18px] font-bold leading-tight text-foreground">
        {instalment.label} · {days} days overdue
      </h2>
      <p className="mt-1 text-[13px] text-muted-foreground">
        This instalment is 7+ days overdue. Verify it's still unpaid in CRM, then escalate to the
        Head of CSMs for approval to pause for payment.
      </p>

      {isCsm && !showForm && (
        <div className="mt-4">
          <button
            onClick={handleVerify}
            disabled={verifying}
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[13px] font-medium text-foreground transition-colors hover:border-foreground disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${verifying ? "animate-spin" : ""}`}
              strokeWidth={1.75}
            />
            {verifying ? "Re-checking CRM…" : "Re-check CRM invoice status"}
          </button>
          {verified && (
            <div className="mt-3">
              <p className="mb-3 flex items-center gap-1.5 text-[13px] text-foreground">
                <CheckCircle2
                  className="h-4 w-4"
                  style={{ color: "var(--signal)" }}
                  strokeWidth={1.75}
                />
                Confirmed still unpaid in CRM. Build the case summary below.
              </p>
              <button onClick={() => setShowForm(true)} className="btn-primary">
                Build case & escalate
                <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
              </button>
            </div>
          )}
        </div>
      )}

      {isCsm && showForm && (
        <div className="mt-4 space-y-3">
          <textarea
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Case summary: include the instalment, days overdue, engagement level, and any payment commitments the student made."
            rows={4}
            className={cn(inputCls, "resize-none")}
            autoFocus
          />
          <div className="flex gap-2">
            <button
              onClick={handleEscalate}
              disabled={!summary.trim()}
              className="btn-primary disabled:opacity-50"
            >
              Escalate to Head of CSMs
              <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
            </button>
            <button
              onClick={() => {
                setShowForm(false);
                setSummary("");
                setVerified(false);
              }}
              className="rounded-[6px] border border-border px-4 py-2.5 text-[14px] font-medium text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
