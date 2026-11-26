import { useNavigate } from "@tanstack/react-router";
import { Headphones, AlertTriangle, Clock, CheckCircle2, ClipboardList } from "lucide-react";
import { HeadFlagsList } from "@/components/head-flags";
import { AutoAlertsPanel } from "@/components/auto-alerts-panel";
import { buildCsmTeamRows, csmTeamTotals } from "@/lib/head-csm-dashboard";
import { cn } from "@/lib/utils";
import type { Student, Staff } from "@/lib/types";

export function HeadCsmDashboard({ students, staff }: { students: Student[]; staff: Staff[] }) {
  const rows = buildCsmTeamRows(students, staff);
  const totals = csmTeamTotals(rows);
  const navigate = useNavigate();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-[24px] font-extrabold leading-tight text-foreground">
          Head of CSMs dashboard
        </h1>
        <p className="mt-1 text-[15px] text-muted-foreground">
          Team-wide oversight of the guidebook's operational standards.
        </p>
      </div>

      {/* Team totals */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <TotalCard
          label="Active students"
          value={String(totals.totalActive)}
          icon={<Headphones className="h-4 w-4" />}
        />
        <TotalCard
          label="Calls on time"
          value={`${totals.callsOnTimePct}%`}
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
        <TotalCard
          label="Follow-ups sent (wk)"
          value={String(totals.followupsSentThisWeek)}
          icon={<ClipboardList className="h-4 w-4" />}
        />
        <TotalCard
          label="Reply prompts open"
          value={String(totals.replyPromptsOpen)}
          icon={<Clock className="h-4 w-4" />}
          warn={totals.replyPromptsOpen > 0}
        />
        <TotalCard
          label="Open recovery plans"
          value={String(totals.openRecoveryPlans)}
          icon={<AlertTriangle className="h-4 w-4" />}
          warn={totals.openRecoveryPlans > 0}
        />
      </div>

      {/* Onboarding standards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-[14px] border border-border bg-card p-5">
          <h3 className="text-[13px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
            5-minute welcome standard
          </h3>
          <p className="mt-1.5 font-display text-[24px] font-extrabold tabular-nums text-foreground">
            {totals.welcomeOnTimePct}%
          </p>
          <p className="text-[13px] text-muted-foreground">
            CSM welcomes sent within 5 minutes of the group being created.
          </p>
        </div>
        <div className="rounded-[14px] border border-border bg-card p-5">
          <h3 className="text-[13px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
            24-hour onboarding standard
          </h3>
          <p className="mt-1.5 font-display text-[24px] font-extrabold tabular-nums text-foreground">
            {totals.onboardingCallOnTimePct}%
          </p>
          <p className="text-[13px] text-muted-foreground">
            Onboarding calls completed within 24 hours of payment.
          </p>
        </div>
      </div>

      {/* Pending approvals & escalations */}
      {(totals.pendingApprovals > 0 || totals.pendingEscalations > 0) && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-[14px] border border-[var(--danger)]/30 bg-[var(--danger)]/5 p-5">
            <h3 className="text-[13px] font-medium uppercase tracking-[0.08em] text-foreground">
              Pending approvals
            </h3>
            <p className="mt-1.5 font-display text-[24px] font-extrabold tabular-nums text-foreground">
              {totals.pendingApprovals}
            </p>
            <p className="text-[13px] text-muted-foreground">
              Pause, coach change, extra coaching, discount, or refund requests awaiting a decision.
            </p>
          </div>
          <div className="rounded-[14px] border border-[var(--danger)]/30 bg-[var(--danger)]/5 p-5">
            <h3 className="text-[13px] font-medium uppercase tracking-[0.08em] text-foreground">
              Pending payment escalations
            </h3>
            <p className="mt-1.5 font-display text-[24px] font-extrabold tabular-nums text-foreground">
              {totals.pendingEscalations}
            </p>
            <p className="text-[13px] text-muted-foreground">
              Day-7 overdue escalations awaiting Head of CSMs approval.
            </p>
          </div>
        </div>
      )}

      {/* Per-CSM table */}
      <div className="overflow-x-auto rounded-[14px] border border-border bg-card p-6">
        <h2 className="font-display text-[18px] font-bold text-foreground">Per-CSM breakdown</h2>
        <p className="text-[13px] text-muted-foreground">
          Calls on time, follow-ups, onboarding standards, and open work.
        </p>
        <table className="mt-4 w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs text-muted-foreground">
              <th className="py-2 pr-3 font-medium">CSM</th>
              <th className="py-2 pr-3 font-medium">Assigned</th>
              <th className="py-2 pr-3 font-medium">Calls on time</th>
              <th className="py-2 pr-3 font-medium">Follow-ups sent</th>
              <th className="py-2 pr-3 font-medium">Reply open</th>
              <th className="py-2 pr-3 font-medium">Welcome 5m</th>
              <th className="py-2 pr-3 font-medium">Onboard 24h</th>
              <th className="py-2 pr-3 font-medium">Recovery plans</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.csm.id} className="border-b border-border/60">
                <td className="py-2.5 pr-3 font-medium text-foreground">{r.csm.name}</td>
                <td className="py-2.5 pr-3 text-muted-foreground">{r.assigned}</td>
                <td className="py-2.5 pr-3 text-muted-foreground">
                  {r.callsOnTime}/{r.callsDue}
                </td>
                <td className="py-2.5 pr-3 text-muted-foreground">
                  {r.followupsSentThisWeek}
                  {r.followupsDraft > 0 && (
                    <span className="text-[11px]"> ({r.followupsDraft} draft)</span>
                  )}
                </td>
                <td className="py-2.5 pr-3">
                  {r.replyPromptsOpen > 0 ? (
                    <span className="font-semibold text-[var(--danger)]">{r.replyPromptsOpen}</span>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </td>
                <td className="py-2.5 pr-3 text-muted-foreground">
                  {r.welcomeOnTime}/{r.welcomeTotal}
                </td>
                <td className="py-2.5 pr-3 text-muted-foreground">
                  {r.onboardingCallOnTime}/{r.onboardingCallTotal}
                </td>
                <td className="py-2.5 pr-3">
                  {r.openRecoveryPlans > 0 ? (
                    <span className="font-semibold text-foreground">{r.openRecoveryPlans}</span>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <AutoAlertsPanel students={students} />

      <HeadFlagsList students={students} headRole="head_csm" />
    </div>
  );
}

function TotalCard({
  label,
  value,
  icon,
  warn,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  warn?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-[14px] border bg-card p-5",
        warn ? "border-[var(--danger)]/30" : "border-border",
      )}
    >
      <div className="flex items-center gap-2 text-muted-foreground">
        {icon}
        <span className="text-[12px] font-medium uppercase tracking-[0.08em]">{label}</span>
      </div>
      <div className="mt-2 font-display text-[28px] font-extrabold leading-none tabular-nums text-foreground">
        {value}
      </div>
    </div>
  );
}
