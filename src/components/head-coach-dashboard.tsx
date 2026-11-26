import { useNavigate } from "@tanstack/react-router";
import { Users, Clock, CheckCircle2, Star, AlertTriangle, Headphones } from "lucide-react";
import { HeadFlagsList } from "@/components/head-flags";
import { AutoAlertsPanel } from "@/components/auto-alerts-panel";
import { buildCoachTeamRows, coachTeamTotalsFromRows } from "@/lib/head-coach-dashboard";
import { cn } from "@/lib/utils";
import type { Student, Staff } from "@/lib/types";

export function HeadCoachDashboard({ students, staff }: { students: Student[]; staff: Staff[] }) {
  const rows = buildCoachTeamRows(students, staff);
  const totals = coachTeamTotalsFromRows(rows);
  const navigate = useNavigate();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-[24px] font-extrabold leading-tight text-foreground">
          Head Coach dashboard
        </h1>
        <p className="mt-1 text-[15px] text-muted-foreground">
          Team-wide oversight of coaching standards — calls, feedback turnaround, and student
          health.
        </p>
      </div>

      {/* Team totals */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <TotalCard
          label="Active students"
          value={String(totals.totalActive)}
          icon={<Users className="h-4 w-4" />}
        />
        <TotalCard
          label="Show rate"
          value={`${totals.showRatePct}%`}
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
        <TotalCard
          label="Feedback on time"
          value={`${totals.feedbackOnTimePct}%`}
          icon={<Clock className="h-4 w-4" />}
        />
        <TotalCard
          label="Avg rating"
          value={String(totals.avgRating)}
          icon={<Star className="h-4 w-4" />}
        />
        <TotalCard
          label="Feedback overdue"
          value={String(totals.feedbackOverdue)}
          icon={<AlertTriangle className="h-4 w-4" />}
          warn={totals.feedbackOverdue > 0}
        />
      </div>

      {/* Health distribution */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-[14px] border border-border bg-card p-5">
          <h3 className="text-[13px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
            Green
          </h3>
          <p className="mt-1.5 font-display text-[24px] font-extrabold tabular-nums text-foreground">
            {totals.green}
          </p>
          <p className="text-[13px] text-muted-foreground">On track</p>
        </div>
        <div className="rounded-[14px] border border-border bg-card p-5">
          <h3 className="text-[13px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
            Yellow
          </h3>
          <p className="mt-1.5 font-display text-[24px] font-extrabold tabular-nums text-foreground">
            {totals.yellow}
          </p>
          <p className="text-[13px] text-muted-foreground">Early warning</p>
        </div>
        <div className="rounded-[14px] border border-[var(--danger)]/30 bg-[var(--danger)]/5 p-5">
          <h3 className="text-[13px] font-medium uppercase tracking-[0.08em] text-foreground">
            Red
          </h3>
          <p className="mt-1.5 font-display text-[24px] font-extrabold tabular-nums text-foreground">
            {totals.red}
          </p>
          <p className="text-[13px] text-muted-foreground">At risk</p>
        </div>
      </div>

      {/* Per-coach table */}
      <div className="overflow-x-auto rounded-[14px] border border-border bg-card p-6">
        <h2 className="font-display text-[18px] font-bold text-foreground">Per-coach breakdown</h2>
        <p className="text-[13px] text-muted-foreground">
          Show rate, feedback turnaround, review rate, and student health.
        </p>
        <table className="mt-4 w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs text-muted-foreground">
              <th className="py-2 pr-3 font-medium">Coach</th>
              <th className="py-2 pr-3 font-medium">Assigned</th>
              <th className="py-2 pr-3 font-medium">Show rate</th>
              <th className="py-2 pr-3 font-medium">Feedback on time</th>
              <th className="py-2 pr-3 font-medium">Review rate</th>
              <th className="py-2 pr-3 font-medium">Overdue</th>
              <th className="py-2 pr-3 font-medium">Avg rating</th>
              <th className="py-2 pr-3 font-medium">G / Y / R</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.coach.id} className="border-b border-border/60">
                <td className="py-2.5 pr-3 font-medium text-foreground">{r.coach.name}</td>
                <td className="py-2.5 pr-3 text-muted-foreground">{r.assigned}</td>
                <td className="py-2.5 pr-3 text-muted-foreground">
                  {r.callsShowed}/{r.callsBooked} ({r.showRatePct}%)
                </td>
                <td className="py-2.5 pr-3 text-muted-foreground">{r.feedbackOnTimePct}%</td>
                <td className="py-2.5 pr-3 text-muted-foreground">{r.reviewRatePct}%</td>
                <td className="py-2.5 pr-3">
                  {r.feedbackOverdue > 0 ? (
                    <span className="font-semibold text-[var(--danger)]">{r.feedbackOverdue}</span>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </td>
                <td className="py-2.5 pr-3 text-muted-foreground">{r.avgRating || "—"}</td>
                <td className="py-2.5 pr-3 tabular-nums text-muted-foreground">
                  {r.green} / {r.yellow} / {r.red}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <AutoAlertsPanel students={students} />

      <HeadFlagsList students={students} headRole="head_coach" />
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
