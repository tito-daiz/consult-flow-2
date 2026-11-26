/**
 * Offboarding checklist (guidebook item 21) — UI component.
 *
 * The graduation checklist inside the profile, ending with a final status
 * (graduated / graduated with additional support / unresolved and
 * escalated), the next owner, and a final follow-up date.
 *
 * Visible to CSM and leadership, in the final stretch (Week 10+) or after
 * exit. CSMs start the checklist and tick steps; leadership can also act.
 */

import { useState } from "react";
import { ClipboardList, Check, Circle, ArrowRight, Lock } from "lucide-react";
import { useStore } from "@/lib/store";
import {
  OFFBOARDING_STEP_ORDER,
  OFFBOARDING_STEP_LABELS,
  OFFBOARDING_FINAL_STATUS_LABELS,
  type OffboardingStepKey,
  type OffboardingFinalStatus,
} from "@/lib/offboarding";
import { isProgramExited, type Student, type Staff } from "@/lib/types";
import { cn } from "@/lib/utils";

const inputCls =
  "block w-full rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2";

export function OffboardingChecklistSection({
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
  const { startOffboarding, toggleOffboardingStep, setOffboardingFinalStatus, setOffboardingMeta } =
    useStore();
  const checklist = student.offboardingChecklist;
  const [nextOwner, setNextOwner] = useState<string>(checklist?.nextOwner ?? "");
  const [followupDate, setFollowupDate] = useState<string>(checklist?.finalFollowupDate ?? "");

  const isCsm = role === "csm" || role === "leadership" || role === "head_csm";
  if (!isCsm) return null;
  if (student.currentWeek < 10 && !isProgramExited(student)) return null;

  const steps = checklist?.steps ?? {};
  const doneCount = OFFBOARDING_STEP_ORDER.filter((k) => steps[k]).length;
  const allDone = doneCount === OFFBOARDING_STEP_ORDER.length;

  const handleStart = () => startOffboarding(student.id);
  const handleToggle = (step: OffboardingStepKey) => toggleOffboardingStep(student.id, step);
  const handleSetStatus = (finalStatus: OffboardingFinalStatus) =>
    setOffboardingFinalStatus(student.id, finalStatus);
  const handleSetMeta = (e: React.FormEvent) => {
    e.preventDefault();
    setOffboardingMeta(student.id, nextOwner, followupDate);
  };

  const staffName = (id?: string) => staff.find((s) => s.id === id)?.name ?? "—";
  const isCompleted = !!checklist?.completedAt;

  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="section-label mb-1">Offboarding</div>
          <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
            Graduation checklist
          </h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            {checklist
              ? `${doneCount} of ${OFFBOARDING_STEP_ORDER.length} steps complete${
                  isCompleted ? " · checklist finalized" : ""
                }`
              : "Start the checklist as the student approaches graduation."}
          </p>
        </div>
        {!checklist && (
          <button
            onClick={handleStart}
            className="flex-none rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[13px] font-medium text-foreground transition-colors hover:border-foreground"
          >
            <ClipboardList className="mr-1.5 inline h-[16px] w-[16px]" strokeWidth={1.75} />
            Start checklist
          </button>
        )}
      </div>

      {/* Steps */}
      {checklist && (
        <div className="mt-4 space-y-1">
          {OFFBOARDING_STEP_ORDER.map((step) => {
            const done = !!steps[step];
            return (
              <button
                key={step}
                onClick={() => handleToggle(step)}
                disabled={isCompleted}
                className={cn(
                  "flex w-full items-center gap-3 rounded-[6px] border px-3.5 py-2.5 text-left text-[14px] transition-colors",
                  done
                    ? "border-border bg-secondary/30 text-muted-foreground"
                    : "border-border bg-card text-foreground hover:border-foreground",
                  isCompleted && "cursor-default opacity-60",
                )}
              >
                {done ? (
                  <Check
                    className="h-4 w-4 shrink-0"
                    strokeWidth={1.75}
                    style={{ color: "var(--signal)" }}
                  />
                ) : (
                  <Circle className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
                )}
                <span className={done ? "line-through" : ""}>{OFFBOARDING_STEP_LABELS[step]}</span>
                {done && steps[step] && (
                  <span className="ml-auto text-[11px] tabular-nums text-muted-foreground">
                    {new Date(steps[step]!).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Final status */}
      {checklist && (
        <div className="mt-5">
          <div className="mb-2 text-[13px] font-medium text-foreground">
            Final status {!allDone && !checklist.finalStatus && "(optional until all steps done)"}
          </div>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(OFFBOARDING_FINAL_STATUS_LABELS) as OffboardingFinalStatus[]).map(
              (fs) => (
                <button
                  key={fs}
                  onClick={() => handleSetStatus(fs)}
                  disabled={isCompleted}
                  className={cn(
                    "rounded-[6px] border px-3 py-2 text-[13px] font-medium transition-colors",
                    checklist.finalStatus === fs
                      ? "border-foreground bg-secondary text-foreground"
                      : "border-border bg-card text-muted-foreground hover:border-foreground hover:text-foreground",
                    isCompleted && "cursor-default opacity-60",
                  )}
                >
                  {OFFBOARDING_FINAL_STATUS_LABELS[fs]}
                </button>
              ),
            )}
          </div>
          {checklist.finalStatus && (
            <p className="mt-2 text-[12px] text-muted-foreground">
              Set to:{" "}
              <span className="font-medium text-foreground">
                {OFFBOARDING_FINAL_STATUS_LABELS[checklist.finalStatus]}
              </span>
            </p>
          )}
        </div>
      )}

      {/* Next owner + final follow-up date */}
      {checklist && (
        <form onSubmit={handleSetMeta} className="mt-5 space-y-3" noValidate>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="offboarding-next-owner"
                className="mb-1 block text-[13px] font-medium text-foreground"
              >
                Next owner
              </label>
              <select
                id="offboarding-next-owner"
                value={nextOwner}
                onChange={(e) => setNextOwner(e.target.value)}
                disabled={isCompleted}
                className={inputCls}
              >
                <option value="">Select a staff member…</option>
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.role})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="offboarding-followup-date"
                className="mb-1 block text-[13px] font-medium text-foreground"
              >
                Final follow-up date
              </label>
              <input
                id="offboarding-followup-date"
                type="date"
                value={followupDate}
                onChange={(e) => setFollowupDate(e.target.value)}
                disabled={isCompleted}
                className={inputCls}
              />
            </div>
          </div>
          {!isCompleted && (
            <button
              type="submit"
              disabled={!nextOwner || !followupDate}
              className="btn-secondary inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              Save owner &amp; follow-up date
            </button>
          )}
          {checklist.nextOwner && (
            <p className="text-[12px] text-muted-foreground">
              Next owner:{" "}
              <span className="font-medium text-foreground">{staffName(checklist.nextOwner)}</span>
              {checklist.finalFollowupDate && (
                <>
                  {" · "}Final follow-up:{" "}
                  <span className="font-medium text-foreground">
                    {new Date(checklist.finalFollowupDate).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </>
              )}
            </p>
          )}
        </form>
      )}

      {/* Completed banner */}
      {isCompleted && (
        <div className="mt-4 flex items-center gap-2 rounded-[8px] border border-border bg-secondary/30 px-3.5 py-2.5 text-[13px] text-foreground">
          <Lock className="h-4 w-4" strokeWidth={1.75} style={{ color: "var(--signal)" }} />
          Checklist finalized{" "}
          {new Date(checklist!.completedAt!).toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
          {currentStaffId && ` · by ${staffName(currentStaffId)}`}
        </div>
      )}
    </div>
  );
}
