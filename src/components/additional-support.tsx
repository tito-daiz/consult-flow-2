/**
 * Additional support case (guidebook item 20) — UI component.
 *
 * An eligibility pack for management review, then a 3-month tracking mode
 * that keeps the private WhatsApp group and agreed access open while
 * progress and outcomes continue to be tracked.
 *
 * CSMs build the pack and request review; leadership (Head of CSMs /
 * Ops Manager) decides. On approval, the program status moves to
 * "additional_support" and a 90-day tracking window opens.
 *
 * Visible to CSM and leadership only, in the final stretch (Week 10+) or
 * after exit.
 */

import { useState } from "react";
import { LifeBuoy, ArrowRight, CheckCircle2, XCircle, Clock, Calendar } from "lucide-react";
import { useStore } from "@/lib/store";
import { isProgramExited, type Student, type Staff } from "@/lib/types";
import { computeGuaranteeFacts } from "@/lib/guarantee";
import { daysSince } from "@/lib/demo-store";
import { cn } from "@/lib/utils";

const inputCls =
  "block w-full rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2";

export function AdditionalSupportSection({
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
  const { startAdditionalSupport, decideAdditionalSupport, endAdditionalSupport } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [pack, setPack] = useState("");
  const [justCreated, setJustCreated] = useState(false);

  const isCsm = role === "csm";
  const isLeadership = role === "leadership" || role === "head_csm";
  const canRequest = isCsm;
  const canDecide = isLeadership;

  const support = student.additionalSupport;

  // Build an auto-eligibility pack from the student's facts.
  const buildAutoPack = () => {
    const facts = computeGuaranteeFacts(student);
    const coach = staff.find((s) => s.id === student.coachId);
    const csm = staff.find((s) => s.id === student.csmId);
    const lines = [
      `Additional support eligibility pack — ${student.name}`,
      `Program: ${student.program} · Week ${student.currentWeek} of 12.`,
      `Health: ${student.healthStatus}${student.healthReason ? ` (${student.healthReason})` : ""}.`,
      `Coach: ${coach?.name ?? "—"} · CSM: ${csm?.name ?? "—"}.`,
      `Attendance: ${facts.sessionsAttended}/${facts.sessionsBooked} (${facts.attendancePct}%).`,
      `48-hour gaps: ${facts.gap48Count}${facts.gapsContractRelevant ? " (contract-relevant)" : ""}.`,
      `Homework submitted: ${facts.homeworkSubmitted}/${facts.weeksReached} weeks reached.`,
      `Verified applications: ${facts.applicationsVerified}.`,
      `Verified interviews: ${facts.interviewsVerified} (target: 2).`,
      `Milestones confirmed: ${facts.milestonesConfirmed.join(", ") || "none"}.`,
      `Guarantee headline: needs management review.`,
    ];
    return lines.join("\n");
  };

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pack.trim()) return;
    startAdditionalSupport(student.id, pack.trim(), currentStaffId);
    setPack("");
    setShowForm(false);
    setJustCreated(true);
    setTimeout(() => setJustCreated(false), 3000);
  };

  const handleApprove = (note: string) => {
    decideAdditionalSupport(student.id, "approved", currentStaffId, note);
  };
  const handleDecline = (note: string) => {
    decideAdditionalSupport(student.id, "declined", currentStaffId, note);
  };

  const staffName = (id?: string) => staff.find((s) => s.id === id)?.name ?? "—";

  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="section-label mb-1">Additional support</div>
          <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
            3-month extended support
          </h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            An eligibility pack for management review. On approval, the private group and agreed
            access stay open while progress and outcomes continue to be tracked.
          </p>
        </div>
        {canRequest && !support && !showForm && (
          <button
            onClick={() => {
              setPack(buildAutoPack());
              setShowForm(true);
            }}
            className="flex-none rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[13px] font-medium text-foreground transition-colors hover:border-foreground"
          >
            <LifeBuoy className="mr-1.5 inline h-[16px] w-[16px]" strokeWidth={1.75} />
            Request additional support
          </button>
        )}
      </div>

      {justCreated && (
        <div className="mt-3 flex items-center gap-2 text-[13px] text-foreground">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: "var(--signal)" }}
            aria-hidden
          />
          Eligibility pack sent to the Head of CSMs for review.
        </div>
      )}

      {canRequest && showForm && (
        <form onSubmit={handleStart} className="mt-4 space-y-3" noValidate>
          <div>
            <label className="mb-1 block text-[13px] font-medium text-foreground">
              Eligibility pack <span className="text-muted-foreground">(required)</span>
            </label>
            <textarea
              value={pack}
              onChange={(e) => setPack(e.target.value)}
              placeholder="The facts management needs to review. Auto-filled — edit as needed."
              rows={10}
              className={cn(inputCls, "resize-none font-mono text-[13px]")}
              required
              autoFocus
            />
            <p className="mt-1 text-[12px] text-muted-foreground">
              Auto-built from the student's record. Edit to add context before sending.
            </p>
          </div>
          <div className="flex gap-2">
            <button type="submit" className="btn-primary">
              Send for review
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

      {support && (
        <div className="mt-4 space-y-3">
          <StatusBadge status={support.status} />

          {/* Requested */}
          <div className="rounded-[8px] border border-border bg-secondary/30 p-4">
            <div className="flex items-center gap-2 text-[13px]">
              <Clock className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
              <span className="font-semibold text-foreground">Requested</span>
              <span className="text-[11px] tabular-nums text-muted-foreground">
                {daysSince(support.requestedAt)}d ago · by {staffName(support.requestedBy)}
              </span>
            </div>
            <pre className="mt-2 whitespace-pre-wrap rounded-[6px] bg-card border border-border p-3 font-mono text-[12px] leading-relaxed text-foreground">
              {support.pack}
            </pre>
          </div>

          {/* Decision */}
          {support.decidedAt && (
            <div className="rounded-[8px] border border-border p-4">
              <div className="flex items-center gap-2">
                {support.status === "approved" ? (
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
                  {support.status === "approved" ? "Approved" : "Declined"}
                </span>
                <span className="text-[11px] tabular-nums text-muted-foreground">
                  {daysSince(support.decidedAt)}d ago · by {staffName(support.decidedBy)}
                </span>
              </div>
              {support.decisionNote && (
                <p className="mt-2 text-[13px] text-foreground">{support.decisionNote}</p>
              )}
            </div>
          )}

          {/* Active tracking window */}
          {support.status === "approved" && support.startedAt && support.endsAt && (
            <div className="rounded-[8px] border border-border p-4">
              <div className="flex items-center gap-2 text-[13px]">
                <Calendar className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                <span className="font-semibold text-foreground">3-month tracking active</span>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-3 text-[13px] text-muted-foreground">
                <div>
                  <span className="font-medium text-foreground">Started:</span>{" "}
                  {new Date(support.startedAt).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </div>
                <div>
                  <span className="font-medium text-foreground">Ends:</span>{" "}
                  {new Date(support.endsAt).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </div>
              </div>
              <p className="mt-2 text-[12px] text-muted-foreground">
                Private group and agreed access stay open. Progress and outcomes continue to be
                tracked.
              </p>
              {canRequest && (
                <button
                  onClick={() => endAdditionalSupport(student.id)}
                  className="mt-3 rounded-[6px] border border-border px-3.5 py-2 text-[13px] font-medium text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
                >
                  End tracking period
                </button>
              )}
            </div>
          )}

          {/* Ended */}
          {support.status === "ended" && support.endedAt && (
            <div className="rounded-[8px] border border-border p-4">
              <div className="flex items-center gap-2 text-[13px]">
                <Calendar className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                <span className="font-semibold text-foreground">Tracking ended</span>
                <span className="text-[11px] tabular-nums text-muted-foreground">
                  {daysSince(support.endedAt)}d ago
                </span>
              </div>
              {support.endNote && (
                <p className="mt-2 text-[13px] text-foreground">{support.endNote}</p>
              )}
            </div>
          )}

          {/* Leadership decide form */}
          {canDecide && support.status === "requested" && (
            <DecideForm onApprove={handleApprove} onDecline={handleDecline} />
          )}
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; color: string; bg: string }> = {
    requested: { label: "Pending review", color: "var(--foreground)", bg: "var(--secondary)" },
    approved: {
      label: "Approved · tracking",
      color: "var(--signal)",
      bg: "color-mix(in oklab, var(--signal) 15%, transparent)",
    },
    declined: {
      label: "Declined",
      color: "var(--danger)",
      bg: "color-mix(in oklab, var(--danger) 10%, transparent)",
    },
    ended: { label: "Ended", color: "var(--muted-foreground)", bg: "var(--secondary)" },
  };
  const s = map[status] ?? map["requested"]!;
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1 text-[12px] font-medium"
      style={{ color: s!.color, backgroundColor: s!.bg }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: s!.color }}
        aria-hidden
      />
      {s!.label}
    </span>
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
      <div>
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
    <div className="space-y-2 rounded-[8px] border border-border bg-secondary/30 p-4">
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
