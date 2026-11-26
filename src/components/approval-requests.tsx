import { useState } from "react";
import { ArrowRight, CheckCircle2, XCircle, Clock, ShieldCheck } from "lucide-react";
import { useStore } from "@/lib/store";
import { APPROVAL_TYPE_LABELS, type Student, type Staff, type ApprovalType } from "@/lib/types";
import { daysSince } from "@/lib/demo-store";
import { cn } from "@/lib/utils";

const inputCls =
  "block w-full rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2";

const APPROVAL_TYPES: ApprovalType[] = [
  "pause",
  "coach_change",
  "extra_coaching",
  "discount",
  "refund",
];

/**
 * Approval requests — one place to request management approval for pause,
 * coach change, extra coaching, discount, or refund (guidebook section 09).
 * CSMs create requests; leadership (Head of CSMs / Ops Manager) decides.
 */
export function ApprovalRequestsSection({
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
  const { createApproval, decideApproval } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [type, setType] = useState<ApprovalType>("pause");
  const [summary, setSummary] = useState("");
  const [detailKey, setDetailKey] = useState("");
  const [detailValue, setDetailValue] = useState("");
  const [justCreated, setJustCreated] = useState(false);

  const isCsm = role === "csm";
  const isLeadership = role === "leadership" || role === "head_csm";
  const canRequest = isCsm;
  const canDecide = isLeadership;

  const approvals = student.approvals ?? [];
  const pending = approvals.filter((a) => a.status === "pending");
  const decided = approvals
    .filter((a) => a.status !== "pending")
    .sort((a, b) => (b.decidedAt ?? "").localeCompare(a.decidedAt ?? ""));

  // Hide entirely if no approvals and the viewer can't create one.
  if (approvals.length === 0 && !canRequest) return null;

  const staffName = (id?: string) => staff.find((s) => s.id === id)?.name ?? "—";

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!summary.trim()) return;
    const detail =
      detailKey.trim() && detailValue.trim()
        ? { [detailKey.trim()]: detailValue.trim() }
        : undefined;
    createApproval(student.id, type, summary.trim(), detail);
    setSummary("");
    setDetailKey("");
    setDetailValue("");
    setShowForm(false);
    setJustCreated(true);
    setTimeout(() => setJustCreated(false), 2500);
  };

  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="section-label mb-1">Approval requests</div>
          <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
            Management approvals
          </h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Pause, coach change, extra coaching, discount, or refund — routed to the Head of CSMs.
          </p>
        </div>
        {canRequest && !showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="flex-none rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[13px] font-medium text-foreground transition-colors hover:border-foreground"
          >
            Request approval
          </button>
        )}
      </div>

      {canRequest && showForm && (
        <form onSubmit={handleCreate} className="mt-4 space-y-3" noValidate>
          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-foreground">
              Approval type
            </label>
            <div className="flex flex-wrap gap-2">
              {APPROVAL_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={cn(
                    "rounded-[6px] border px-3 py-2 text-[13px] font-medium transition-colors",
                    type === t
                      ? "border-foreground bg-secondary text-foreground"
                      : "border-border text-muted-foreground hover:border-foreground",
                  )}
                >
                  {APPROVAL_TYPE_LABELS[t]}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="mb-1 block text-[13px] font-medium text-foreground">
              Case summary <span className="text-muted-foreground">(required)</span>
            </label>
            <textarea
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Why is this approval needed? Include the facts."
              rows={3}
              className={cn(inputCls, "resize-none")}
              required
              autoFocus
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[13px] font-medium text-foreground">
                Detail label <span className="text-muted-foreground">(optional)</span>
              </label>
              <input
                value={detailKey}
                onChange={(e) => setDetailKey(e.target.value)}
                placeholder="e.g. New coach, Amount"
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-medium text-foreground">
                Detail value
              </label>
              <input
                value={detailValue}
                onChange={(e) => setDetailValue(e.target.value)}
                placeholder="e.g. Maya Chen, SAR 1,000"
                className={inputCls}
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button type="submit" className="btn-primary">
              Submit request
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
          Request submitted to the Head of CSMs.
        </div>
      )}

      {/* Pending requests */}
      {pending.length > 0 && (
        <div className="mt-5 space-y-3">
          <div className="text-[12px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
            Pending
          </div>
          {pending.map((a) => (
            <div key={a.id} className="rounded-[8px] border border-border bg-secondary/30 p-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                <span className="text-[13px] font-semibold text-foreground">
                  {APPROVAL_TYPE_LABELS[a.type]}
                </span>
                <span className="text-[11px] tabular-nums text-muted-foreground">
                  {daysSince(a.requestedAt)}d ago · requested by {staffName(a.requestedBy)}
                </span>
              </div>
              <p className="mt-2 text-[14px] leading-relaxed text-foreground">{a.summary}</p>
              {a.detail && (
                <div className="mt-2 space-y-1">
                  {Object.entries(a.detail).map(([k, v]) => (
                    <div key={k} className="text-[13px] text-muted-foreground">
                      <span className="font-medium text-foreground">{k}:</span> {v}
                    </div>
                  ))}
                </div>
              )}
              {canDecide && (
                <DecideForm
                  onApprove={(note) =>
                    decideApproval(student.id, a.id, "approved", currentStaffId, note)
                  }
                  onDecline={(note) =>
                    decideApproval(student.id, a.id, "declined", currentStaffId, note)
                  }
                />
              )}
            </div>
          ))}
        </div>
      )}

      {/* Decided requests */}
      {decided.length > 0 && (
        <div className="mt-5 space-y-3">
          <div className="text-[12px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
            History
          </div>
          {decided.map((a) => (
            <div key={a.id} className="rounded-[8px] border border-border p-4">
              <div className="flex items-center gap-2">
                {a.status === "approved" ? (
                  <CheckCircle2
                    className="h-4 w-4"
                    strokeWidth={1.75}
                    style={{ color: "var(--signal)" }}
                  />
                ) : (
                  <XCircle
                    className="h-4 w-4"
                    strokeWidth={1.75}
                    style={{ color: "var(--danger)" }}
                  />
                )}
                <span className="text-[13px] font-semibold text-foreground">
                  {APPROVAL_TYPE_LABELS[a.type]}
                </span>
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
                  {a.decidedAt ? `${daysSince(a.decidedAt)}d ago` : ""} · by{" "}
                  {staffName(a.decidedBy)}
                </span>
              </div>
              <p className="mt-2 text-[14px] leading-relaxed text-foreground">{a.summary}</p>
              {a.decisionNote && (
                <div className="mt-2 rounded-[6px] bg-secondary/40 px-3 py-2">
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                    <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
                      Approver note
                    </span>
                  </div>
                  <p className="mt-0.5 text-[13px] text-foreground">{a.decisionNote}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {approvals.length === 0 && !showForm && canRequest && (
        <p className="mt-4 text-[13px] text-muted-foreground">
          No approval requests yet. Click "Request approval" to route a pause, coach change, extra
          coaching, discount, or refund to the Head of CSMs.
        </p>
      )}
    </div>
  );
}

function DecideForm({
  onApprove,
  onDecline,
}: {
  onApprove: (note: string) => void;
  onDecline: (note: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");

  if (!open) {
    return (
      <div className="mt-3 flex gap-2">
        <button
          onClick={() => setOpen(true)}
          className="rounded-[6px] border border-border bg-card px-3 py-2 text-[13px] font-medium text-foreground transition-colors hover:border-foreground"
        >
          Decide
        </button>
      </div>
    );
  }

  return (
    <div className="mt-3 space-y-2">
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Your note (optional)"
        rows={2}
        className={cn(inputCls, "resize-none")}
        autoFocus
      />
      <div className="flex gap-2">
        <button
          onClick={() => {
            onApprove(note);
            setNote("");
            setOpen(false);
          }}
          className="inline-flex items-center gap-1.5 rounded-[6px] border px-4 py-2.5 text-[14px] font-medium transition-colors"
          style={{ borderColor: "var(--signal)", color: "var(--signal)" }}
        >
          <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
          Approve
        </button>
        <button
          onClick={() => {
            onDecline(note);
            setNote("");
            setOpen(false);
          }}
          className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--danger)]/40 px-4 py-2.5 text-[14px] font-medium text-[var(--danger)] transition-colors hover:bg-[var(--danger)]/8"
        >
          <XCircle className="h-4 w-4" strokeWidth={1.75} />
          Decline
        </button>
        <button
          onClick={() => setOpen(false)}
          className="rounded-[6px] border border-border px-4 py-2.5 text-[14px] font-medium text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
