import { CheckCircle2, AlertTriangle, Award } from "lucide-react";
import { useStore } from "@/lib/store";
import {
  noActivity7d,
  recentlyRecovered,
  coachMetrics,
  csmMetrics,
  studentsByCoach,
} from "@/lib/metrics";
import { HealthBadge } from "@/components/status";
import { daysSince } from "@/lib/demo-store";
import { cn } from "@/lib/utils";
import type { Student, Staff } from "@/lib/types";
import type { AuthRole } from "@/lib/auth";

/* ---------- Student Health ---------- */

export function StudentHealth({
  students,
  staff,
  role,
  staffId,
}: {
  students: Student[];
  staff: Staff[];
  role: AuthRole;
  staffId?: string | undefined;
}) {
  const { logIntervention, markRecovery } = useStore();
  const yellowRed = students.filter((s) => s.healthStatus === "Yellow" || s.healthStatus === "Red");
  const inactive = noActivity7d(students);
  const recovered = recentlyRecovered(students);

  return (
    <div className="space-y-5">
      <Panel title="At-risk students (Yellow & Red)">
        {yellowRed.length === 0 ? (
          <Empty text="No at-risk students in your scope." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th className="py-2 pr-3 font-medium">Student</th>
                  <th className="py-2 pr-3 font-medium">Health</th>
                  <th className="py-2 pr-3 font-medium">Reason</th>
                  <th className="py-2 pr-3 font-medium">Days at risk</th>
                  <th className="py-2 pr-3 font-medium">Coach</th>
                  <th className="py-2 pr-3 font-medium">CSM</th>
                  {(role === "csm" || role === "leadership") && (
                    <th className="py-2 pr-3 font-medium">Action</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {yellowRed.map((s) => {
                  const coach = staff.find((x) => x.id === s.coachId);
                  const csm = staff.find((x) => x.id === s.csmId);
                  return (
                    <tr key={s.id} className="border-b border-border/60">
                      <td className="py-2.5 pr-3 font-medium text-foreground">{s.name}</td>
                      <td className="py-2.5 pr-3">
                        <HealthBadge status={s.healthStatus} size="sm" />
                      </td>
                      <td className="py-2.5 pr-3 text-muted-foreground">{s.healthReason}</td>
                      <td className="py-2.5 pr-3 text-muted-foreground">
                        {s.atRiskSince ? `${daysSince(s.atRiskSince)}d` : "—"}
                      </td>
                      <td className="py-2.5 pr-3 text-muted-foreground">{coach?.name}</td>
                      <td className="py-2.5 pr-3 text-muted-foreground">{csm?.name}</td>
                      {(role === "csm" || role === "leadership") && (
                        <td className="py-2.5 pr-3">
                          <div className="flex gap-1.5">
                            <button
                              onClick={() =>
                                logIntervention(
                                  s.id,
                                  s.healthReason,
                                  "Outreach call",
                                  "In progress",
                                )
                              }
                              className="rounded-md bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground hover:bg-primary/90"
                            >
                              Log intervention
                            </button>
                            <button
                              onClick={() => markRecovery(s.id)}
                              className="rounded-md border border-border px-2.5 py-1 text-xs font-medium text-foreground hover:bg-secondary"
                            >
                              Mark recovered
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel title="No activity in 7+ days">
          {inactive.length === 0 ? (
            <Empty text="All students active recently." />
          ) : (
            <ul className="space-y-1.5">
              {inactive.map((s) => (
                <li
                  key={s.id}
                  className="flex items-center justify-between rounded-lg bg-secondary/40 px-3 py-2"
                >
                  <span className="text-sm font-medium text-foreground">{s.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {daysSince(s.lastActivityDate)}d ago · Week {s.currentWeek}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Recently recovered">
          {recovered.length === 0 ? (
            <Empty text="No recent recoveries." />
          ) : (
            <ul className="space-y-1.5">
              {recovered.map((s) => (
                <li
                  key={s.id}
                  className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2"
                >
                  <span className="flex items-center gap-2 text-sm font-medium text-foreground">
                    <CheckCircle2 className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                    {s.name}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {s.recoveredCount} recovery · now Green
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

/* ---------- Coach Performance ---------- */

export function CoachPerformance({ students, staff }: { students: Student[]; staff: Staff[] }) {
  const coaches = staff.filter((s) => s.role === "coach");
  const metrics = coaches
    .map((c) => coachMetrics(c, studentsByCoach(students, c.id), students))
    .sort((a, b) => b.greenPct - a.greenPct || b.avgRating - a.avgRating);

  return (
    <Panel title="Coach leaderboard" subtitle="Sorted by student health % and average rating">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs text-muted-foreground">
              <th className="py-2 pr-3 font-medium">Coach</th>
              <th className="py-2 pr-3 font-medium">Students</th>
              <th className="py-2 pr-3 font-medium">Green %</th>
              <th className="py-2 pr-3 font-medium">Avg rating</th>
              <th className="py-2 pr-3 font-medium">Show rate</th>
              <th className="py-2 pr-3 font-medium">HW rate</th>
              <th className="py-2 pr-3 font-medium">Completion</th>
            </tr>
          </thead>
          <tbody>
            {metrics.map((m, i) => (
              <tr key={m.coach.id} className="border-b border-border/60">
                <td className="py-2.5 pr-3">
                  <div className="flex items-center gap-2">
                    {i === 0 && <Award className="h-4 w-4 text-warning-foreground" />}
                    <span className="font-medium text-foreground">{m.coach.name}</span>
                  </div>
                </td>
                <td className="py-2.5 pr-3 text-muted-foreground">{m.activeStudents}</td>
                <td className="py-2.5 pr-3">
                  <MetricBar value={m.greenPct} suffix="%" />
                </td>
                <td className="py-2.5 pr-3">
                  <span className={cn(m.avgRating < 3 && "font-semibold text-danger")}>
                    {m.avgRating || "—"}
                  </span>
                </td>
                <td className="py-2.5 pr-3">
                  <span className={cn(m.showRate < 70 && "font-semibold text-danger")}>
                    {m.showRate}%
                  </span>
                </td>
                <td className="py-2.5 pr-3 text-muted-foreground">{m.homeworkRate}%</td>
                <td className="py-2.5 pr-3 text-muted-foreground">{m.completionRate}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        Flags: show rate below 70% or average rating below 3 highlighted in red.
      </p>
    </Panel>
  );
}

/* ---------- CSM Productivity ---------- */

export function CsmProductivity({ students, staff }: { students: Student[]; staff: Staff[] }) {
  const csms = staff.filter((s) => s.role === "csm");
  const metrics = csms.map((c) => csmMetrics(c, students));

  return (
    <Panel title="CSM productivity" subtitle="Portfolio health, interventions, and recovery">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs text-muted-foreground">
              <th className="py-2 pr-3 font-medium">CSM</th>
              <th className="py-2 pr-3 font-medium">Assigned</th>
              <th className="py-2 pr-3 font-medium">Green</th>
              <th className="py-2 pr-3 font-medium">Yellow</th>
              <th className="py-2 pr-3 font-medium">Red</th>
              <th className="py-2 pr-3 font-medium">Interventions</th>
              <th className="py-2 pr-3 font-medium">Recovery</th>
              <th className="py-2 pr-3 font-medium">Red untouched</th>
            </tr>
          </thead>
          <tbody>
            {metrics.map((m) => (
              <tr key={m.csm.id} className="border-b border-border/60">
                <td className="py-2.5 pr-3 font-medium text-foreground">{m.csm.name}</td>
                <td className="py-2.5 pr-3 text-muted-foreground">{m.assigned}</td>
                <td className="py-2.5 pr-3 text-success">{m.greenPct}%</td>
                <td className="py-2.5 pr-3 text-warning-foreground">{m.yellowPct}%</td>
                <td className="py-2.5 pr-3 text-danger">{m.redPct}%</td>
                <td className="py-2.5 pr-3 text-muted-foreground">{m.interventions}</td>
                <td className="py-2.5 pr-3 text-muted-foreground">{m.recoveryRate}%</td>
                <td className="py-2.5 pr-3">
                  {m.redUntouchedHours > 0 ? (
                    <span className="flex items-center gap-1 font-semibold text-danger">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      {m.redUntouchedHours}h
                    </span>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        Flag: any CSM with Red students untouched for more than 24 hours.
      </p>
    </Panel>
  );
}

/* ---------- shared bits ---------- */

function Panel({
  title,
  subtitle,
  accent,
  children,
}: {
  title: string;
  subtitle?: string;
  accent?: "danger";
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-[14px] border bg-card p-6",
        accent === "danger" ? "border-danger/30" : "border-border",
      )}
    >
      <div className="mb-4">
        <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
          {title}
        </h2>
        {subtitle && <p className="text-[13px] text-muted-foreground">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

function MetricBar({ value, suffix }: { value: number; suffix?: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-secondary">
        <div className="h-full rounded-full bg-primary" style={{ width: `${value}%` }} />
      </div>
      <span className="text-xs text-muted-foreground">
        {value}
        {suffix}
      </span>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="py-6 text-center text-sm text-muted-foreground">{text}</div>;
}
