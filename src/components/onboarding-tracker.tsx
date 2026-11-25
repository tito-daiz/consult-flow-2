/**
 * Onboarding tracker — the guidebook's six onboarding steps with strict
 * time windows (section 03). Shows each step as done / due / late / waiting,
 * with a one-tap "mark done" button for the CSM.
 */

import { CheckCircle2, Clock, AlertTriangle, Circle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useStore } from "@/lib/store";
import { computeOnboardingTracker, type OnboardingStepState } from "@/lib/onboarding-tracker";
import { cn } from "@/lib/utils";
import type { Student, OnboardingStepKey } from "@/lib/types";

export function OnboardingTracker({ student }: { student: Student }) {
  const { completeOnboardingStep } = useStore();
  const steps = computeOnboardingTracker(student);

  const doneCount = steps.filter((s) => s.status === "done").length;
  const lateCount = steps.filter((s) => s.status === "late").length;

  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
            Onboarding tracker
          </h2>
          <p className="text-[13px] text-muted-foreground">
            {doneCount}/{steps.length} steps complete
            {lateCount > 0 && ` · ${lateCount} overdue`}
          </p>
        </div>
      </div>

      <div className="space-y-1">
        {steps.map((step, i) => (
          <StepRow
            key={step.key}
            step={step}
            isLast={i === steps.length - 1}
            onMarkDone={() =>
              void completeOnboardingStep(student.id, step.key).then(() =>
                toast.success(`${step.label} marked done`),
              )
            }
          />
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function StepRow({
  step,
  isLast,
  onMarkDone,
}: {
  step: OnboardingStepState;
  isLast: boolean;
  onMarkDone: () => void;
}) {
  const icon = <StepIcon status={step.status} onTime={step.onTime ?? false} />;

  return (
    <div className="flex gap-3">
      {/* Timeline node + connector */}
      <div className="flex flex-col items-center">
        <span className="mt-1 flex h-7 w-7 flex-none items-center justify-center">{icon}</span>
        {!isLast && (
          <span
            className={cn(
              "w-px flex-1",
              step.status === "done" ? "bg-[var(--signal)]/40" : "bg-border",
            )}
            style={{ minHeight: "20px" }}
          />
        )}
      </div>

      {/* Content */}
      <div className="flex-1 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p
              className={cn(
                "text-[14px] font-medium",
                step.status === "done" ? "text-muted-foreground" : "text-foreground",
              )}
            >
              {step.label}
            </p>
            <StepMeta step={step} />
          </div>
          {step.status !== "done" && step.status !== "waiting" && (
            <button
              onClick={onMarkDone}
              className="flex-none rounded-[6px] border border-border px-3 py-1.5 text-[12px] font-medium text-foreground transition-colors hover:border-foreground hover:bg-secondary"
            >
              Mark done
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function StepIcon({ status, onTime }: { status: OnboardingStepState["status"]; onTime?: boolean }) {
  if (status === "done") {
    return (
      <CheckCircle2
        className={cn("h-5 w-5", onTime ? "text-[var(--signal)]" : "text-muted-foreground")}
        strokeWidth={1.75}
      />
    );
  }
  if (status === "late") {
    return <AlertTriangle className="h-5 w-5 text-[var(--danger)]" strokeWidth={1.75} />;
  }
  if (status === "waiting") {
    return <Circle className="h-5 w-5 text-border" strokeWidth={1.75} />;
  }
  // due
  return <Clock className="h-5 w-5 text-muted-foreground" strokeWidth={1.75} />;
}

function StepMeta({ step }: { step: OnboardingStepState }) {
  if (step.status === "done") {
    return (
      <p className="mt-0.5 text-[12px] text-muted-foreground">
        {step.doneAt
          ? new Date(step.doneAt).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
            })
          : ""}
        {step.onTime === false && <span className="ml-1.5 text-[var(--danger)]">· late</span>}
      </p>
    );
  }
  if (step.status === "late") {
    const mins = step.minutesLate ?? 0;
    const hrs = Math.round(mins / 60);
    return (
      <p className="mt-0.5 text-[12px] font-medium text-[var(--danger)]">
        {hrs > 0 ? `${hrs}h overdue` : `${mins}m overdue`}
      </p>
    );
  }
  if (step.status === "waiting") {
    return <p className="mt-0.5 text-[12px] text-muted-foreground">Waiting for prior step</p>;
  }
  // due
  const mins = step.minutesUntilLate ?? 0;
  const hrs = Math.round(mins / 60);
  return (
    <p className="mt-0.5 text-[12px] text-muted-foreground">
      {hrs > 0 ? `${hrs}h remaining` : `${mins}m remaining`}
    </p>
  );
}
