/**
 * Head flags UI (Step 4 of the leadership roles plan).
 *
 * - FlagButton: shown on the student profile for a CSM to flag to the Head
 *   of CSMs, or a coach to flag to the Head Coach. Reason + short note.
 * - HeadFlagsList: shown on each head dashboard — open flags for their team,
 *   with a one-tap resolve + resolution note.
 */
import { useState } from "react";
import { Flag, ArrowRight, CheckCircle2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { daysSince } from "@/lib/demo-store";
import { HEAD_FLAG_REASONS } from "@/lib/head-flags";
import type { Student } from "@/lib/types";

const inputCls =
  "block w-full rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[14px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2";

export function FlagButton({
  student,
  flaggerRole,
}: {
  student: Student;
  /** "csm" flags to head_csm; "coach" flags to head_coach. */
  flaggerRole: "csm" | "coach";
}) {
  const { addHeadFlag } = useStore();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>(HEAD_FLAG_REASONS[0]);
  const [note, setNote] = useState("");
  const [sent, setSent] = useState(false);

  const to = flaggerRole === "csm" ? "head_csm" : "head_coach";
  const targetLabel = flaggerRole === "csm" ? "Head of CSMs" : "Head Coach";
  const flaggedBy = user?.staffId ?? "";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;
    void addHeadFlag(student.id, to, reason, note.trim(), flaggedBy);
    setNote("");
    setSent(true);
    setOpen(false);
    setTimeout(() => setSent(false), 2500);
  };

  if (sent) {
    return (
      <div className="mt-4 flex items-center gap-2 text-[13px] text-foreground">
        <span
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: "var(--signal)" }}
          aria-hidden
        />
        Flag sent to {targetLabel}.
      </div>
    );
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="mt-4 flex items-center gap-2 rounded-[6px] border border-border bg-card px-3 py-2 text-[13px] font-medium text-foreground transition-colors hover:border-foreground"
      >
        <Flag className="h-[16px] w-[16px]" strokeWidth={1.75} />
        {flaggerRole === "csm" ? "Escalate to the Head of CSMs" : "Escalate to the Head Coach"}
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 rounded-[8px] border border-border p-4">
      <div className="flex items-center gap-2">
        <Flag className="h-[18px] w-[18px] text-foreground" strokeWidth={1.75} />
        <span className="text-[13px] font-semibold text-foreground">
          Flag {student.name} to {targetLabel}
        </span>
      </div>
      <div className="mt-3 space-y-3">
        <div>
          <label className="mb-1 block text-[13px] font-medium text-foreground">Reason</label>
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className={cn(inputCls, "cursor-pointer")}
          >
            {HEAD_FLAG_REASONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[13px] font-medium text-foreground">Short note</label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="What's the concern?"
            rows={2}
            className={cn(inputCls, "resize-none")}
            autoFocus
          />
        </div>
        <div className="flex gap-2">
          <button type="submit" className="btn-primary" disabled={!note.trim()}>
            Send flag
            <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-[6px] border border-border px-4 py-2.5 text-[14px] font-medium text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
          >
            Cancel
          </button>
        </div>
      </div>
    </form>
  );
}

export function HeadFlagsList({
  students,
  headRole,
}: {
  students: Student[];
  headRole: "head_csm" | "head_coach";
}) {
  const { resolveHeadFlag } = useStore();
  const { user } = useAuth();
  const [resolving, setResolving] = useState<string | null>(null);
  const [resolutionNote, setResolutionNote] = useState("");

  const openFlags = students
    .flatMap((s) =>
      (s.headFlags ?? [])
        .filter((f) => f.to === headRole && f.status === "open")
        .map((f) => ({ student: s, flag: f })),
    )
    .sort((a, b) => new Date(b.flag.flaggedAt).getTime() - new Date(a.flag.flaggedAt).getTime());

  if (openFlags.length === 0) {
    return (
      <div className="rounded-[14px] border border-border bg-card p-6">
        <div className="mb-3 flex items-center gap-2 text-muted-foreground">
          <Flag className="h-4 w-4" />
          <h3 className="font-display text-[16px] font-bold text-foreground">
            Flags from your team
          </h3>
        </div>
        <p className="py-2 text-center text-[13px] text-muted-foreground">No open flags.</p>
      </div>
    );
  }

  const resolvedBy = user?.staffId ?? "";

  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="mb-3 flex items-center gap-2 text-muted-foreground">
        <Flag className="h-4 w-4" />
        <h3 className="font-display text-[16px] font-bold text-foreground">
          Flags from your team ({openFlags.length})
        </h3>
      </div>
      <ul className="space-y-3">
        {openFlags.map(({ student, flag }) => (
          <li
            key={flag.id}
            className="rounded-lg border border-[var(--danger)]/30 bg-[var(--danger)]/5 px-3 py-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="text-[14px] font-semibold text-foreground">
                  {student.name}
                  <span className="ml-1.5 text-[12px] font-normal text-muted-foreground">
                    · {flag.reason}
                  </span>
                </div>
                <p className="mt-1 text-[13px] leading-relaxed text-foreground">{flag.note}</p>
                <p className="mt-1 text-[12px] tabular-nums text-muted-foreground">
                  {daysSince(flag.flaggedAt)}d ago
                </p>
              </div>
              {resolving !== flag.id && (
                <button
                  onClick={() => {
                    setResolving(flag.id);
                    setResolutionNote("");
                  }}
                  className="flex-none rounded-[6px] border border-border bg-card px-3 py-2 text-[13px] font-medium text-foreground transition-colors hover:border-foreground"
                >
                  Resolve
                </button>
              )}
            </div>
            {resolving === flag.id && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void resolveHeadFlag(student.id, flag.id, resolvedBy, resolutionNote);
                  setResolving(null);
                  setResolutionNote("");
                }}
                className="mt-3 space-y-2"
              >
                <textarea
                  value={resolutionNote}
                  onChange={(e) => setResolutionNote(e.target.value)}
                  placeholder="Resolution note (the flagger will see this)"
                  rows={2}
                  className={cn(inputCls, "resize-none")}
                  autoFocus
                />
                <div className="flex gap-2">
                  <button type="submit" className="btn-primary">
                    <CheckCircle2 className="h-[16px] w-[16px]" strokeWidth={1.75} />
                    Resolve flag
                  </button>
                  <button
                    type="button"
                    onClick={() => setResolving(null)}
                    className="rounded-[6px] border border-border px-4 py-2.5 text-[14px] font-medium text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * MyFlagsList — shown on the student profile for the person who raised the
 * flags. Lists every head-flag this staff member raised (open or resolved),
 * with its status, who resolved it, and the resolution note — so the flagger
 * can see the outcome of their escalation.
 */
export function MyFlagsList({
  student,
  currentStaffId,
}: {
  student: Student;
  currentStaffId: string;
}) {
  const myFlags = (student.headFlags ?? [])
    .filter((f) => f.flaggedBy === currentStaffId)
    .sort((a, b) => new Date(b.flaggedAt).getTime() - new Date(a.flaggedAt).getTime());

  if (myFlags.length === 0) return null;

  return (
    <div className="mt-4 rounded-[8px] border border-border bg-card p-4">
      <div className="mb-3 flex items-center gap-2">
        <Flag className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
        <span className="text-[13px] font-semibold text-foreground">Your flags</span>
      </div>
      <ul className="space-y-2">
        {myFlags.map((f) => (
          <li key={f.id} className="rounded-[6px] border border-border px-3 py-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-foreground">{f.reason}</span>
              <span
                className="rounded-full px-2 py-0.5 text-[11px] font-medium"
                style={{
                  backgroundColor: f.status === "open" ? "var(--danger)" : "var(--accent)",
                  color: "var(--foreground)",
                }}
              >
                {f.status}
              </span>
            </div>
            <p className="mt-1 text-[13px] text-foreground">{f.note}</p>
            {f.status === "resolved" && (
              <div className="mt-1.5 rounded-[6px] bg-secondary/40 px-2.5 py-1.5">
                {f.resolutionNote && (
                  <p className="text-[12px] text-foreground">
                    <span className="font-medium">Resolution:</span> {f.resolutionNote}
                  </p>
                )}
                <p className="mt-0.5 text-[11px] tabular-nums text-muted-foreground">
                  Resolved {f.resolvedAt ? new Date(f.resolvedAt).toLocaleDateString() : ""}
                </p>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
