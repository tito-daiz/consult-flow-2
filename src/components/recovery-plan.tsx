import { useState } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { computeHealth, SIGNAL_ORDER } from "@/lib/health";
import { SIGNAL_LABELS, type Student, type Staff } from "@/lib/types";
import { HealthBadge } from "@/components/status";
import { daysSince } from "@/lib/demo-store";
import { cn } from "@/lib/utils";

const inputCls =
  "block w-full rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2";

/**
 * Recovery plan — extends the existing intervention structure.
 * Shows for Yellow/Red students: issue (pre-filled from triggering signals),
 * cause, actions, owner, follow-up date, and outcome.
 * Created automatically with the triggering signals pre-filled.
 */
export function RecoveryPlanSection({ student, staff }: { student: Student; staff: Staff[] }) {
  const { logIntervention, updateIntervention } = useStore();
  const [cause, setCause] = useState("");
  const [action, setAction] = useState("");
  const [ownerId, setOwnerId] = useState("");
  const [followUp, setFollowUp] = useState("");
  const [outcome, setOutcome] = useState("");
  const [showOutcome, setShowOutcome] = useState(false);
  const [justCreated, setJustCreated] = useState(false);
  const [justUpdated, setJustUpdated] = useState(false);

  const h = computeHealth(student);
  const isYellowOrRed = h.status === "Yellow" || h.status === "Red";

  // Triggering signals — Yellow/Red from the health engine.
  const triggeringSignals = SIGNAL_ORDER.filter(
    (k) => h.signals[k]?.level === "yellow" || h.signals[k]?.level === "red",
  )
    .map((k) => `${SIGNAL_LABELS[k]}: ${h.signals[k]?.reason}`)
    .join("; ");

  // Recovery plans = interventions flagged isRecoveryPlan.
  const recoveryPlans = student.interventions.filter((iv) => iv.isRecoveryPlan);
  const activePlan = recoveryPlans.find((iv) => !iv.outcome || iv.outcome === "In progress");
  const completedPlans = recoveryPlans.filter((iv) => iv.outcome && iv.outcome !== "In progress");

  // Hide entirely if student is Green and has no recovery history.
  if (!isYellowOrRed && recoveryPlans.length === 0) return null;

  const staffOptions = staff.filter((s) => s.role === "csm" || s.role === "coach");

  // --- Create form (no active plan, student is Yellow/Red) ---
  if (!activePlan && isYellowOrRed) {
    const handleCreate = (e: React.FormEvent) => {
      e.preventDefault();
      if (!action.trim()) return;
      logIntervention(
        student.id,
        triggeringSignals || h.reason || "Health issue",
        action.trim(),
        "In progress",
        followUp || undefined,
        false,
        {
          cause: cause.trim() || undefined,
          ownerId: ownerId || undefined,
          isRecoveryPlan: true,
        } as {
          cause?: string;
          ownerId?: string;
          isRecoveryPlan?: boolean;
        },
      );
      setCause("");
      setAction("");
      setOwnerId("");
      setFollowUp("");
      setJustCreated(true);
      setTimeout(() => setJustCreated(false), 2500);
    };

    return (
      <div className="rounded-[14px] border border-border bg-card p-6">
        <div className="section-label mb-1">Recovery plan</div>
        <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
          {student.name.split(" ")[0]} needs a recovery plan
        </h2>
        <div className="mt-2 flex items-center gap-2">
          <HealthBadge status={h.status} size="sm" reason={h.reason} />
        </div>

        <div className="mt-4 rounded-[8px] border border-border bg-secondary/40 p-4">
          <div className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
            Triggering signals
          </div>
          <p className="mt-1 text-[14px] text-foreground">{triggeringSignals || h.reason}</p>
        </div>

        <form onSubmit={handleCreate} className="mt-4 space-y-3" noValidate>
          <div>
            <label className="mb-1 block text-[13px] font-medium text-foreground">Root cause</label>
            <input
              value={cause}
              onChange={(e) => setCause(e.target.value)}
              placeholder="What's causing the issue?"
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-[13px] font-medium text-foreground">
              Actions <span className="text-muted-foreground">(required)</span>
            </label>
            <input
              value={action}
              onChange={(e) => setAction(e.target.value)}
              placeholder="What will you do?"
              className={inputCls}
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-[13px] font-medium text-foreground">Owner</label>
            <select
              value={ownerId}
              onChange={(e) => setOwnerId(e.target.value)}
              className={inputCls}
            >
              <option value="">Select owner…</option>
              {staffOptions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[13px] font-medium text-foreground">
              Follow-up date
            </label>
            <input
              type="date"
              value={followUp}
              onChange={(e) => setFollowUp(e.target.value)}
              className={cn(inputCls, "flex-1")}
            />
          </div>

          {justCreated && (
            <div className="flex items-center gap-2 text-[13px] text-foreground">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: "var(--signal)" }}
                aria-hidden
              />
              Recovery plan created.
            </div>
          )}
          <button type="submit" className="btn-primary w-full">
            Create recovery plan
            <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </button>
        </form>
      </div>
    );
  }

  // --- Active plan display ---
  if (activePlan) {
    const owner = staff.find((s) => s.id === activePlan.ownerId);
    const handleComplete = (e: React.FormEvent) => {
      e.preventDefault();
      if (!outcome.trim()) return;
      updateIntervention(student.id, activePlan.id, { outcome: outcome.trim() });
      setOutcome("");
      setShowOutcome(false);
      setJustUpdated(true);
      setTimeout(() => setJustUpdated(false), 2500);
    };

    return (
      <div className="rounded-[14px] border border-border bg-card p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="section-label mb-1">Recovery plan</div>
            <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
              {student.name.split(" ")[0]}&rsquo;s recovery plan
            </h2>
          </div>
          <HealthBadge status={h.status} size="sm" reason={h.reason} />
        </div>

        <div className="mt-4 space-y-3">
          <Field label="Issue" value={activePlan.reason} />
          <Field label="Root cause" value={activePlan.cause || "—"} />
          <Field label="Actions" value={activePlan.action} />
          <div className="flex items-baseline gap-2 text-[14px]">
            <span className="text-[12px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
              Owner
            </span>
            <span className="text-foreground">{owner?.name ?? "Unassigned"}</span>
          </div>
          {activePlan.followUpDate && (
            <Field
              label="Follow-up"
              value={new Date(activePlan.followUpDate).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
              })}
            />
          )}
          <Field label="Status" value={activePlan.outcome || "In progress"} />
        </div>

        {!showOutcome ? (
          <button
            onClick={() => setShowOutcome(true)}
            className="mt-4 inline-flex items-center gap-2 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
            Set outcome
          </button>
        ) : (
          <form onSubmit={handleComplete} className="mt-4 space-y-3">
            <label className="block text-[13px] font-medium text-foreground">
              What was the outcome?
            </label>
            <input
              value={outcome}
              onChange={(e) => setOutcome(e.target.value)}
              placeholder="e.g. Resolved, student back on track"
              className={inputCls}
              autoFocus
            />
            <div className="flex gap-2">
              <button type="submit" className="btn-primary">
                Complete
                <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={() => setShowOutcome(false)}
                className="rounded-[6px] border border-border px-4 py-2.5 text-[14px] font-medium text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {justUpdated && (
          <div className="mt-3 flex items-center gap-2 text-[13px] text-foreground">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: "var(--signal)" }}
              aria-hidden
            />
            Recovery plan completed.
          </div>
        )}

        {completedPlans.length > 0 && (
          <div className="mt-6">
            <div className="section-label mb-3">Previous plans</div>
            <div className="space-y-2">
              {completedPlans.map((iv) => (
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
        )}
      </div>
    );
  }

  // --- Completed plans only (student returned to Green) ---
  if (completedPlans.length > 0) {
    return (
      <div className="rounded-[14px] border border-border bg-card p-6">
        <div className="section-label mb-3">Recovery history</div>
        <div className="space-y-2">
          {completedPlans.map((iv) => (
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

  return null;
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline gap-2 text-[14px]">
      <span className="text-[12px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
        {label}
      </span>
      <span className="text-foreground">{value}</span>
    </div>
  );
}
