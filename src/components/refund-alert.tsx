import { useState } from "react";
import { AlertTriangle, ArrowRight, ShieldAlert } from "lucide-react";
import { useStore } from "@/lib/store";
import { isProgramActive, type Student, type Staff } from "@/lib/types";
import { daysSince } from "@/lib/demo-store";
import { cn } from "@/lib/utils";

const inputCls =
  "block w-full rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2";

/**
 * Refund request alert (guidebook section 09, item 13).
 *
 * A dedicated "Refund requested" button that immediately alerts the Head of
 * CSMs with an auto-built case summary, while the student continues to
 * receive support. This reuses the existing approval infrastructure: it
 * creates a `refund` approval request with a structured case summary so the
 * leadership dashboard and the approval history both surface it.
 *
 * The CSM never determines eligibility — the system shows facts and routes
 * the decision to management.
 */
export function RefundAlertSection({
  student,
  staff,
  role,
}: {
  student: Student;
  staff: Staff[];
  role: "student" | "coach" | "csm" | "head_csm" | "leadership";
}) {
  const { createApproval, openRefundCase } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [reason, setReason] = useState("");
  const [justCreated, setJustCreated] = useState(false);

  const isCsm = role === "csm";

  // Existing refund requests (pending or decided) for this student.
  const refundApprovals = (student.approvals ?? []).filter((a) => a.type === "refund");
  const pendingRefund = refundApprovals.some((a) => a.status === "pending");

  // Only CSMs see the button. Leadership sees the alert via the dashboard.
  if (!isCsm) return null;

  const coach = staff.find((s) => s.id === student.coachId);
  const csm = staff.find((s) => s.id === student.csmId);

  // Build the case summary from the facts the guidebook requires.
  const buildSummary = (extra: string) => {
    const lines = [
      `Refund requested for ${student.name}.`,
      `Program: ${student.program} · Week ${student.currentWeek} of 12.`,
      `Health: ${student.healthStatus}${student.healthReason ? ` (${student.healthReason})` : ""}.`,
      `Coach: ${coach?.name ?? "—"} · CSM: ${csm?.name ?? "—"}.`,
      `No-shows: ${student.noShowCount} · Late homework: ${student.lateHomeworkCount}.`,
      `Active: ${isProgramActive(student) ? "yes" : "no"}.`,
      extra.trim() ? `CSM note: ${extra.trim()}` : "",
    ].filter(Boolean);
    return lines.join("\n");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createApproval(student.id, "refund", buildSummary(reason), {
      Source: "Refund alert button",
    }).then(() => {
      // Open a refund case file linked to the just-created approval.
      // The approval is the last refund approval on the student.
      const refundApprovalsNow = (student.approvals ?? []).filter((a) => a.type === "refund");
      const latest = refundApprovalsNow[refundApprovalsNow.length - 1];
      if (latest) void openRefundCase(student.id, latest.id, csm?.id ?? "");
    });
    setReason("");
    setShowForm(false);
    setJustCreated(true);
    setTimeout(() => setJustCreated(false), 3000);
  };

  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="section-label mb-1">Refund request</div>
          <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
            Escalate a refund request
          </h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Immediately alerts the Head of CSMs with a case summary. The student continues to
            receive support while management reviews.
          </p>
        </div>
        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            disabled={pendingRefund}
            className={cn(
              "flex-none rounded-[6px] border px-3.5 py-2.5 text-[13px] font-medium transition-colors",
              pendingRefund
                ? "cursor-not-allowed border-border text-muted-foreground"
                : "border-[var(--danger)]/40 text-[var(--danger)] hover:bg-[var(--danger)]/8",
            )}
          >
            <AlertTriangle className="mr-1.5 inline h-[16px] w-[16px]" strokeWidth={1.75} />
            Refund requested
          </button>
        )}
      </div>

      {pendingRefund && (
        <div className="mt-3 flex items-start gap-2 rounded-[6px] border border-[var(--danger)]/20 bg-[var(--danger)]/5 px-3.5 py-2.5 text-[13px] text-foreground">
          <ShieldAlert
            className="mt-0.5 h-4 w-4 shrink-0"
            strokeWidth={1.75}
            style={{ color: "var(--danger)" }}
          />
          <span>
            A refund request is already pending with the Head of CSMs. The student continues to
            receive support until a decision is made.
          </span>
        </div>
      )}

      {showForm && (
        <form onSubmit={handleSubmit} className="mt-4 space-y-3" noValidate>
          <div className="rounded-[6px] border border-border bg-secondary/30 px-3.5 py-3 text-[13px] text-muted-foreground">
            <span className="font-medium text-foreground">Auto-built case summary includes:</span>{" "}
            program, week, health, coach, CSM, no-shows, late homework, and active status.
          </div>
          <div>
            <label className="mb-1 block text-[13px] font-medium text-foreground">
              Additional context <span className="text-muted-foreground">(optional)</span>
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Why is the student requesting a refund? Add any context the Head of CSMs needs."
              rows={3}
              className={cn(inputCls, "resize-none")}
              autoFocus
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="btn-primary">
              Send to Head of CSMs
              <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-[6px] border border-border px-4 py-2.5 text-[14px] font-medium text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {justCreated && (
        <div className="mt-3 flex items-center gap-2 text-[13px] text-foreground">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: "var(--signal)" }}
            aria-hidden
          />
          Refund request sent. The Head of CSMs has been alerted. Continue supporting the student.
        </div>
      )}

      {/* Decided refund history */}
      {refundApprovals.filter((a) => a.status !== "pending").length > 0 && (
        <div className="mt-5 space-y-2">
          <div className="text-[12px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
            Refund history
          </div>
          {refundApprovals
            .filter((a) => a.status !== "pending")
            .sort((a, b) => (b.decidedAt ?? "").localeCompare(a.decidedAt ?? ""))
            .map((a) => (
              <div key={a.id} className="rounded-[8px] border border-border p-3">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "rounded-[4px] px-2 py-0.5 text-[11px] font-medium uppercase tracking-[0.04em]",
                      a.status === "approved"
                        ? "bg-[var(--signal)]/15 text-[var(--signal)]"
                        : "bg-[var(--danger)]/10 text-[var(--danger)]",
                    )}
                  >
                    {a.status}
                  </span>
                  <span className="text-[11px] tabular-nums text-muted-foreground">
                    {a.decidedAt ? `${daysSince(a.decidedAt)}d ago` : ""}
                  </span>
                </div>
                {a.decisionNote && (
                  <p className="mt-1.5 text-[13px] text-foreground">{a.decisionNote}</p>
                )}
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
