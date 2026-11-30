import { useState } from "react";
import { ArrowRight, Flag, Share2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { daysSince } from "@/lib/demo-store";
import { cn } from "@/lib/utils";
import type { Student, Staff, CallOutcome, ProgressRating } from "@/lib/types";
import type { AuthRole } from "@/lib/auth";

const inputCls =
  "block w-full rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2";

export function SessionNotesSection({ student, role }: { student: Student; role: AuthRole }) {
  const isCoach = role === "coach";
  const isCsm = role === "csm" || role === "leadership";

  // Read-only view for CSM/leadership: they see all notes, including the
  // private notes and the shared summary, but cannot log.
  if (!isCoach) {
    return <SessionNotesReadOnly student={student} showShared={isCsm} />;
  }

  return <SessionNotesCoachForm student={student} />;
}

function SessionNotesReadOnly({ student, showShared }: { student: Student; showShared: boolean }) {
  const recentNotes = [...student.sessionNotes]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 8);
  if (recentNotes.length === 0) {
    return null;
  }
  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="section-label mb-3">Session notes</div>
      <p className="mb-4 text-[13px] text-muted-foreground">
        Logged by the coach after each call. Private notes are for internal use.
      </p>
      <div className="space-y-3">
        {recentNotes.map((n) => (
          <div key={n.id} className="rounded-[8px] border border-border p-4">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-foreground">
                Week {n.week} · {n.outcome} · {n.progress}
              </span>
              <span className="text-[11px] tabular-nums text-muted-foreground">
                {daysSince(n.at)}d ago
              </span>
            </div>
            {n.notes && (
              <div className="mt-2">
                <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
                  Private notes
                </span>
                <p className="mt-0.5 text-[13px] text-muted-foreground">{n.notes}</p>
              </div>
            )}
            {showShared && n.sharedSummary && (
              <div className="mt-2 rounded-[6px] bg-secondary/40 px-3 py-2">
                <div className="flex items-center gap-1.5">
                  <Share2 className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                  <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
                    Shared with student
                  </span>
                </div>
                <p className="mt-1 text-[13px] text-foreground">{n.sharedSummary}</p>
                {n.actionItems && n.actionItems.length > 0 && (
                  <ul className="mt-2 space-y-1">
                    {n.actionItems.map((a, i) => (
                      <li key={i} className="flex gap-2 text-[13px] text-foreground">
                        <span className="tabular-nums text-muted-foreground">{i + 1}.</span>
                        {a}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function SessionNotesCoachForm({ student }: { student: Student }) {
  const { logSessionNote } = useStore();
  const [outcome, setOutcome] = useState<CallOutcome>("Showed");
  const [progress, setProgress] = useState<ProgressRating>("On Track");
  const [notes, setNotes] = useState("");
  const [recordingUrl, setRecordingUrl] = useState("");
  const [summary, setSummary] = useState("");
  const [items, setItems] = useState<string[]>(["", "", ""]);
  const [shareOpen, setShareOpen] = useState(false);
  const [justLogged, setJustLogged] = useState(false);
  const recentNotes = [...student.sessionNotes]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 5);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const shared =
      shareOpen && summary.trim().length > 0 ? { summary, actionItems: items } : undefined;
    logSessionNote(
      student.id,
      student.currentWeek,
      outcome,
      progress,
      notes.trim(),
      shared,
      recordingUrl.trim() || undefined,
    );
    setOutcome("Showed");
    setProgress("On Track");
    setNotes("");
    setRecordingUrl("");
    setSummary("");
    setItems(["", "", ""]);
    setShareOpen(false);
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
            <span className="mb-1.5 block text-[13px] font-medium text-foreground">
              Private notes
            </span>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Internal notes — the student never sees these."
              rows={4}
              className={cn(inputCls, "resize-none")}
            />
          </div>
          <div>
            <span className="mb-1.5 block text-[13px] font-medium text-foreground">
              Session recording link (optional)
            </span>
            <input
              value={recordingUrl}
              onChange={(e) => setRecordingUrl(e.target.value)}
              placeholder="Paste the Fathom (or other) recording URL…"
              className={inputCls}
            />
            <p className="mt-1 text-[12px] text-muted-foreground">
              The student sees this on their week page, above your shared summary.
            </p>
          </div>

          {/* Shared summary + action items (optional, student-visible) */}
          <div className="rounded-[8px] border border-border p-4">
            <button
              type="button"
              onClick={() => setShareOpen((v) => !v)}
              className="flex w-full items-center gap-2 text-[13px] font-medium text-foreground"
            >
              <Share2 className="h-[18px] w-[18px] text-muted-foreground" strokeWidth={1.75} />
              {shareOpen ? "Hide" : "Add"} a summary for the student
            </button>
            {shareOpen && (
              <div className="mt-3 space-y-3">
                <p className="text-[12px] text-muted-foreground">
                  This summary and up to three action items appear on the student's week page as
                  "From your call with [you]". Private notes stay private.
                </p>
                <div>
                  <label className="mb-1 block text-[13px] font-medium text-foreground">
                    Shared summary
                  </label>
                  <textarea
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="A short recap the student will see…"
                    rows={2}
                    className={cn(inputCls, "resize-none")}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[13px] font-medium text-foreground">
                    Action items (up to 3)
                  </label>
                  <div className="space-y-2">
                    {items.map((it, i) => (
                      <input
                        key={i}
                        value={it}
                        onChange={(e) =>
                          setItems((prev) => prev.map((p, idx) => (idx === i ? e.target.value : p)))
                        }
                        placeholder={`Action ${i + 1}`}
                        className={inputCls}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}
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
                {n.sharedSummary && (
                  <p className="mt-1.5 text-[12px] text-muted-foreground">
                    <span className="font-medium text-foreground">Shared:</span> {n.sharedSummary}
                  </p>
                )}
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
  const [resolveOpen, setResolveOpen] = useState(false);
  const [resolveNote, setResolveNote] = useState("");
  const csmFirst = csm?.name.split(" ")[0] ?? "CSM";
  const flag = student.coachFlag;
  const flagActive = flag && !flag.resolvedAt;

  if (!isCoach && !isCsm) return null;

  // Resolved flag — show the outcome to both coach and CSM.
  if (flag && flag.resolvedAt) {
    return (
      <div className="mt-4 rounded-[8px] border border-border bg-card p-4">
        <div className="flex items-start gap-2">
          <Flag
            className="mt-0.5 h-[18px] w-[18px] flex-none text-muted-foreground"
            strokeWidth={1.75}
          />
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-semibold text-muted-foreground">
              Flag resolved by {csmFirst}
            </div>
            <p className="mt-1 text-[14px] leading-relaxed text-foreground">{flag.note}</p>
            {flag.resolutionNote && (
              <div className="mt-2 rounded-[6px] bg-secondary/40 px-3 py-2">
                <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
                  Resolution
                </span>
                <p className="mt-0.5 text-[13px] text-foreground">{flag.resolutionNote}</p>
              </div>
            )}
            <p className="mt-1 text-[12px] tabular-nums text-muted-foreground">
              Resolved {daysSince(flag.resolvedAt)}d ago
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (flagActive) {
    return (
      <div className="mt-4 rounded-[8px] border border-border bg-secondary/40 p-4">
        <div className="flex items-start gap-2">
          <Flag className="mt-0.5 h-[18px] w-[18px] flex-none text-foreground" strokeWidth={1.75} />
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-semibold text-foreground">
              {isCoach ? `Flagged to ${csmFirst}` : "Coach flagged this student"}
            </div>
            <p className="mt-1 text-[14px] leading-relaxed text-foreground">{flag!.note}</p>
            <p className="mt-1 text-[12px] tabular-nums text-muted-foreground">
              {daysSince(flag!.flaggedAt)}d ago
            </p>
          </div>
          {isCsm && !resolveOpen && (
            <button
              onClick={() => setResolveOpen(true)}
              className="flex-none rounded-[6px] border border-border bg-card px-3 py-2 text-[13px] font-medium text-foreground transition-colors hover:border-foreground"
            >
              Resolve
            </button>
          )}
        </div>
        {isCsm && resolveOpen && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              resolveCoachFlag(student.id, resolveNote);
              setResolveNote("");
              setResolveOpen(false);
            }}
            className="mt-3"
          >
            <label className="mb-1 block text-[13px] font-medium text-foreground">
              Resolution note (the coach will see this)
            </label>
            <textarea
              value={resolveNote}
              onChange={(e) => setResolveNote(e.target.value)}
              placeholder="What did you do, and what's the outcome?"
              rows={2}
              className={cn(inputCls, "resize-none")}
              autoFocus
            />
            <div className="mt-2 flex gap-2">
              <button type="submit" className="btn-primary">
                Resolve flag
                <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={() => setResolveOpen(false)}
                className="rounded-[6px] border border-border px-4 py-2.5 text-[14px] font-medium text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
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
        Flag a concern to {csmFirst} (Customer Success Manager)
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
  const [shareWithCoach, setShareWithCoach] = useState(false);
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
      shareWithCoach,
    );
    setReason("");
    setOutcome("");
    setFollowUp("");
    setShareWithCoach(false);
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
          <label className="flex items-center gap-2 text-[13px] text-foreground">
            <input
              type="checkbox"
              checked={shareWithCoach}
              onChange={(e) => setShareWithCoach(e.target.checked)}
              className="h-4 w-4 rounded-[4px] border-border accent-foreground"
            />
            Share this with the student's coach
          </label>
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
                {iv.shareWithCoach && (
                  <span className="mt-1 inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                    <Share2 className="h-3 w-3" strokeWidth={1.75} />
                    Shared with coach
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** Read-only view of CSM interventions the CSM chose to share with the coach. */
export function SharedInterventionsSection({ student }: { student: Student }) {
  const shared = student.interventions
    .filter((iv) => iv.shareWithCoach)
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 5);
  if (shared.length === 0) return null;
  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="section-label mb-3">Updates from the CSM</div>
      <p className="mb-4 text-[13px] text-muted-foreground">
        Notes your CSM chose to share with you.
      </p>
      <div className="space-y-2">
        {shared.map((iv) => (
          <div key={iv.id} className="rounded-[8px] border border-border p-3">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-foreground">{iv.reason}</span>
              <span className="text-[11px] tabular-nums text-muted-foreground">
                {daysSince(iv.at)}d ago
              </span>
            </div>
            <p className="mt-1 text-[13px] text-muted-foreground">
              {iv.action} → {iv.outcome}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
