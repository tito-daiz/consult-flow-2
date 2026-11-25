import { useState } from "react";
import { CheckCircle2, FileText, Linkedin, Lock } from "lucide-react";
import { useStore } from "@/lib/store";
import {
  MILESTONE_LABELS,
  type MilestoneKey,
  type Milestone,
  type Student,
  type Staff,
} from "@/lib/types";
import type { AuthRole } from "@/lib/auth";
import { daysSince } from "@/lib/demo-store";
import { cn } from "@/lib/utils";

const MILESTONE_KEYS: MilestoneKey[] = ["cv_complete", "linkedin_complete"];

const MILESTONE_ICONS: Record<MilestoneKey, React.ReactNode> = {
  cv_complete: <FileText className="h-4 w-4" strokeWidth={1.75} />,
  linkedin_complete: <Linkedin className="h-4 w-4" strokeWidth={1.75} />,
};

/**
 * Coach-confirmed milestones (guidebook section 06, item 16).
 * The coach confirms CV and LinkedIn completion with a date from their
 * session notes. The CSM can see these but not change them.
 */
export function MilestonesSection({
  student,
  staff,
  role,
  currentStaffId,
}: {
  student: Student;
  staff: Staff[];
  role: AuthRole;
  currentStaffId: string;
}) {
  const isCoach = role === "coach";
  const { confirmMilestone } = useStore();
  const milestones: Record<MilestoneKey, Milestone> =
    student.milestones ?? ({} as Record<MilestoneKey, Milestone>);
  const [confirming, setConfirming] = useState<MilestoneKey | null>(null);
  const [note, setNote] = useState("");
  const [justConfirmed, setJustConfirmed] = useState(false);

  const handleConfirm = (key: MilestoneKey) => {
    void confirmMilestone(student.id, key, currentStaffId, note.trim() || undefined);
    setNote("");
    setConfirming(null);
    setJustConfirmed(true);
    setTimeout(() => setJustConfirmed(false), 2500);
  };

  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="section-label mb-1">Coach-confirmed milestones</div>
      <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
        Program milestones
      </h2>
      <p className="mt-1 text-[13px] text-muted-foreground">
        {isCoach
          ? "Confirm CV and LinkedIn completion with a date from your session notes. The CSM can see these but not change them."
          : "Confirmed by the coach. Read-only — the CSM cannot change these."}
      </p>

      <div className="mt-4 space-y-3">
        {MILESTONE_KEYS.map((key) => {
          const milestone = milestones[key];
          const confirmer = milestone
            ? staff.find((s) => s.id === milestone.confirmedBy)
            : undefined;
          return (
            <div
              key={key}
              className={cn(
                "rounded-[8px] border p-4",
                milestone ? "border-border" : "border-border bg-secondary/20",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  {MILESTONE_ICONS[key]}
                  <span className="text-[14px] font-semibold text-foreground">
                    {MILESTONE_LABELS[key]}
                  </span>
                </div>
                {milestone ? (
                  <span className="inline-flex items-center gap-1.5 rounded-[4px] bg-[var(--signal)]/15 px-2 py-0.5 text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--signal)]">
                    <CheckCircle2 className="h-3 w-3" strokeWidth={2} />
                    Confirmed
                  </span>
                ) : (
                  <span className="text-[11px] font-medium uppercase tracking-[0.04em] text-muted-foreground">
                    Not yet
                  </span>
                )}
              </div>

              {milestone ? (
                <div className="mt-2">
                  <div className="text-[13px] tabular-nums text-foreground">
                    Confirmed{" "}
                    {new Date(milestone.confirmedAt).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}{" "}
                    · {daysSince(milestone.confirmedAt)}d ago
                  </div>
                  <div className="mt-0.5 text-[12px] text-muted-foreground">
                    by {confirmer?.name ?? "Coach"}
                  </div>
                  {milestone.note && (
                    <p className="mt-1.5 text-[13px] text-muted-foreground">{milestone.note}</p>
                  )}
                </div>
              ) : isCoach ? (
                <div className="mt-3">
                  {confirming === key ? (
                    <div className="space-y-2">
                      <textarea
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Optional note (e.g. 'Final draft approved')"
                        rows={2}
                        className="block w-full rounded-[6px] border border-border bg-card px-3 py-2 text-[14px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none"
                      />
                      <div className="flex gap-2">
                        <button onClick={() => handleConfirm(key)} className="btn-primary">
                          Confirm {MILESTONE_LABELS[key]}
                        </button>
                        <button
                          onClick={() => {
                            setConfirming(null);
                            setNote("");
                          }}
                          className="rounded-[6px] border border-border px-3 py-2 text-[13px] font-medium text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirming(key)}
                      className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-card px-3 py-2 text-[13px] font-medium text-foreground transition-colors hover:border-foreground"
                    >
                      <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                      Confirm completion
                    </button>
                  )}
                </div>
              ) : (
                <div className="mt-2 flex items-center gap-1.5 text-[12px] text-muted-foreground">
                  <Lock className="h-3 w-3" strokeWidth={1.75} />
                  Awaiting coach confirmation
                </div>
              )}
            </div>
          );
        })}
      </div>

      {justConfirmed && (
        <div className="mt-3 flex items-center gap-2 text-[13px] text-foreground">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: "var(--signal)" }}
            aria-hidden
          />
          Milestone confirmed.
        </div>
      )}
    </div>
  );
}
