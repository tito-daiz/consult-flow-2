import { useState } from "react";
import { ArrowRight, Flag } from "lucide-react";
import { useStore } from "@/lib/store";
import { daysSince } from "@/lib/demo-store";
import { cn } from "@/lib/utils";
import type { Student, Staff, CallOutcome, ProgressRating } from "@/lib/types";

const inputCls =
  "block w-full rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2";

export function SessionNotesSection({ student }: { student: Student }) {
  const { logSessionNote } = useStore();
  const [outcome, setOutcome] = useState<CallOutcome>("Showed");
  const [progress, setProgress] = useState<ProgressRating>("On Track");
  const [notes, setNotes] = useState("");
  const [justLogged, setJustLogged] = useState(false);
  const recentNotes = [...student.sessionNotes]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 5);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    logSessionNote(student.id, student.currentWeek, outcome, progress, notes.trim());
    setOutcome("Showed");
    setProgress("On Track");
    setNotes("");
    setJustLogged(true);
    setTimeout(() => setJustLogged(false), 2500);
  };

  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <form onSubmit={handleSubmit} noValidate>
        <div className="section-label mb-3">Log session notes</div>
        <div className="space-y-4">
          <div>
            <span className="mb-2 block text-[13px] font-medium text-foreground">Call outcome</span>
            <div className="grid grid-cols-3 gap-2">
              {(["Showed", "No-Show", "Rescheduled"] as CallOutcome[]).map((o) => (
                <button
                  key={o}
                  type="button"
                  onClick={() => setOutcome(o)}
                  className={cn(
                    "rounded-[6px] border px-3 py-2.5 text-[14px] font-medium transition-colors",
                    outcome === o
                      ? "border-foreground bg-secondary text-foreground"
                      : "border-border text-muted-foreground hover:border-foreground",
                  )}
                >
                  {o}
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className="mb-2 block text-[13px] font-medium text-foreground">
              Progress rating
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(["On Track", "Needs Support", "Off Track"] as ProgressRating[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setProgress(p)}
                  className={cn(
                    "rounded-[6px] border px-3 py-2.5 text-[14px] font-medium transition-colors",
                    progress === p
                      ? "border-foreground bg-secondary text-foreground"
                      : "border-border text-muted-foreground hover:border-foreground",
                  )}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className="mb-1.5 block text-[13px] font-medium text-foreground">Notes</span>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Session notes, observations, next steps…"
              rows={4}
              className={cn(inputCls, "resize-none")}
            />
          </div>
          {justLogged && (
            <div className="flex items-center gap-2 text-[13px] text-foreground">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: "var(--signal)" }}
                aria-hidden
              />
              Session logged.
            </div>
          )}
          <button type="submit" className="btn-primary w-full">
            Log session
            <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </button>
        </div>
      </form>

      {recentNotes.length > 0 && (
        <div className="mt-6">
          <div className="section-label mb-3">Recent notes</div>
          <div className="space-y-2">
            {recentNotes.map((n) => (
              <div key={n.id} className="rounded-[8px] border border-border p-3">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-medium text-foreground">
                    Week {n.week} · {n.outcome} · {n.progress}
                  </span>
                  <span className="text-[11px] tabular-nums text-muted-foreground">
                    {daysSince(n.at)}d ago
                  </span>
                </div>
                {n.notes && <p className="mt-1.5 text-[13px] text-muted-foreground">{n.notes}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function CoachFlagBlock({
  student,
  csm,
  isCoach,
  isCsm,
}: {
  student: Student;
  csm?: Staff | undefined;
  isCoach: boolean;
  isCsm: boolean;
}) {
  const { setCoachFlag, resolveCoachFlag } = useStore();
  const [flagOpen, setFlagOpen] = useState(false);
  const [flagNote, setFlagNote] = useState("");
  const [flagSent, setFlagSent] = useState(false);
  const csmFirst = csm?.name.split(" ")[0] ?? "CSM";
  const flagActive = student.coachFlag && !student.coachFlag.resolvedAt;

  if (!isCoach && !isCsm) return null;

  if (flagActive) {
    return (
      <div className="mt-4 rounded-[8px] border border-border bg-secondary/40 p-4">
        <div className="flex items-start gap-2">
          <Flag className="mt-0.5 h-[18px] w-[18px] flex-none text-foreground" strokeWidth={1.75} />
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-semibold text-foreground">
              {isCoach ? `Flagged to ${csmFirst}` : "Coach flagged this student"}
            </div>
            <p className="mt-1 text-[14px] leading-relaxed text-foreground">
              {student.coachFlag!.note}
            </p>
            <p className="mt-1 text-[12px] tabular-nums text-muted-foreground">
              {daysSince(student.coachFlag!.flaggedAt)}d ago
            </p>
          </div>
          {isCsm && (
            <button
              onClick={() => resolveCoachFlag(student.id)}
              className="flex-none rounded-[6px] border border-border bg-card px-3 py-2 text-[13px] font-medium text-foreground transition-colors hover:border-foreground"
            >
              Resolve
            </button>
          )}
        </div>
      </div>
    );
  }

  if (isCoach && flagSent) {
    return (
      <div className="mt-4 flex items-center gap-2 text-[13px] text-foreground">
        <span
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: "var(--signal)" }}
          aria-hidden
        />
        Flag sent to {csmFirst}.
      </div>
    );
  }

  if (isCoach && flagOpen) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!flagNote.trim()) return;
          setCoachFlag(student.id, flagNote.trim(), student.coachId);
          setFlagNote("");
          setFlagSent(true);
          setFlagOpen(false);
          setTimeout(() => setFlagSent(false), 2500);
        }}
        className="mt-4 rounded-[8px] border border-border p-4"
      >
        <div className="flex items-center gap-2">
          <Flag className="h-[18px] w-[18px] text-foreground" strokeWidth={1.75} />
          <span className="text-[13px] font-semibold text-foreground">
            Flag a concern for {csmFirst}
          </span>
        </div>
        <textarea
          value={flagNote}
          onChange={(e) => setFlagNote(e.target.value)}
          placeholder="What's the concern? The CSM will see this immediately."
          rows={3}
          className={cn(inputCls, "mt-3 resize-none")}
          autoFocus
        />
        <div className="mt-3 flex gap-2">
          <button type="submit" className="btn-primary">
            Send to CSM
            <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => setFlagOpen(false)}
            className="rounded-[6px] border border-border px-4 py-2.5 text-[14px] font-medium text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
          >
            Cancel
          </button>
        </div>
      </form>
    );
  }

  if (isCoach) {
    return (
      <button
        onClick={() => setFlagOpen(true)}
        className="mt-4 inline-flex items-center gap-2 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <Flag className="h-4 w-4" strokeWidth={1.75} />
        Flag a concern for the CSM
      </button>
    );
  }

  return null;
}

export function InterventionSection({ student }: { student: Student }) {
  const { logIntervention } = useStore();
  const [reason, setReason] = useState("");
  const [action, setAction] = useState("Outreach call");
  const [outcome, setOutcome] = useState("");
  const [followUp, setFollowUp] = useState("");
  const [justLogged, setJustLogged] = useState(false);
  const recent = [...student.interventions].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return;
    logIntervention(
      student.id,
      reason.trim(),
      action.trim() || "Outreach",
      outcome.trim() || "In progress",
      followUp || undefined,
    );
    setReason("");
    setOutcome("");
    setFollowUp("");
    setJustLogged(true);
    setTimeout(() => setJustLogged(false), 2500);
  };

  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <form onSubmit={handleSubmit} noValidate>
        <div className="section-label mb-3">Log intervention & follow-up</div>
        <div className="space-y-3">
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason for contact"
            className={inputCls}
          />
          <input
            value={action}
            onChange={(e) => setAction(e.target.value)}
            placeholder="Action taken"
            className={inputCls}
          />
          <input
            value={outcome}
            onChange={(e) => setOutcome(e.target.value)}
            placeholder="Outcome"
            className={inputCls}
          />
          <div className="flex items-center gap-2">
            <label htmlFor="followup" className="text-[13px] font-medium text-foreground">
              Follow-up
            </label>
            <input
              id="followup"
              type="date"
              value={followUp}
              onChange={(e) => setFollowUp(e.target.value)}
              className={cn(inputCls, "flex-1")}
            />
          </div>
          {justLogged && (
            <div className="flex items-center gap-2 text-[13px] text-foreground">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: "var(--signal)" }}
                aria-hidden
              />
              Intervention logged.
            </div>
          )}
          <button type="submit" className="btn-primary w-full">
            Log intervention
            <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </button>
        </div>
      </form>

      {recent.length > 0 && (
        <div className="mt-6">
          <div className="section-label mb-3">Recent touchpoints</div>
          <div className="space-y-2">
            {recent.map((iv) => (
              <div key={iv.id} className="rounded-[8px] border border-border p-3">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-medium text-foreground">{iv.reason}</span>
                  <span className="text-[11px] tabular-nums text-muted-foreground">
                    {daysSince(iv.at)}d ago
                  </span>
                </div>
                <p className="mt-1 text-[13px] text-muted-foreground">
                  {iv.action} → {iv.outcome}
                  {iv.followUpDate ? ` · follow-up ${daysSince(iv.followUpDate)}d` : ""}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
