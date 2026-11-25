import { useNavigate } from "@tanstack/react-router";
import { Users, CheckCircle2, Star, TrendingUp, Clock, AlertTriangle } from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import {
  healthCounts,
  showRateAll,
  avgRatingAll,
  completionRateAll,
  studentsPerStage,
} from "@/lib/metrics";
import { HealthBadge } from "@/components/status";
import { PIPELINE_STAGES } from "@/lib/program-data";
import { daysSince } from "@/lib/demo-store";
import { cn } from "@/lib/utils";
import type { Student, Staff } from "@/lib/types";

const HEALTH_COLORS = {
  Green: "oklch(0.604 0.14 124.8)",
  Yellow: "oklch(0.508 0.011 107)",
  Red: "oklch(0.55 0.18 27)",
};

export function LeadershipOverview({ students, staff }: { students: Student[]; staff: Staff[] }) {
  const hc = healthCounts(students);
  const showRate = showRateAll(students);
  const avgRating = avgRatingAll(students);
  const completion = completionRateAll(students);
  const stageCounts = studentsPerStage(students);
  const redStudents = students.filter((s) => s.healthStatus === "Red");

  const donutData = [
    { name: "Green", value: hc.green },
    { name: "Yellow", value: hc.yellow },
    { name: "Red", value: hc.red },
  ].filter((d) => d.value > 0);

  const barData = PIPELINE_STAGES.map((stage) => ({
    stage: stage.replace("Dropped / Paused", "Dropped"),
    students: stageCounts[stage] ?? 0,
  }));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          label="Active students"
          value={String(hc.total)}
          icon={<Users className="h-4 w-4" />}
        />
        <StatCard
          label="Show rate"
          value={`${showRate}%`}
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
        <StatCard
          label="Avg session rating"
          value={`${avgRating}/5`}
          icon={<Star className="h-4 w-4" />}
        />
        <StatCard
          label="Completion rate"
          value={`${completion}%`}
          icon={<TrendingUp className="h-4 w-4" />}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel title="Health breakdown">
          <div className="flex items-center gap-4">
            <div className="h-44 w-44">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={donutData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={50}
                    outerRadius={75}
                    paddingAngle={2}
                  >
                    {donutData.map((d) => (
                      <Cell
                        key={d.name}
                        fill={HEALTH_COLORS[d.name as keyof typeof HEALTH_COLORS]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2">
              <LegendRow color={HEALTH_COLORS.Green} label="Green" value={hc.green} />
              <LegendRow color={HEALTH_COLORS.Yellow} label="Yellow" value={hc.yellow} />
              <LegendRow color={HEALTH_COLORS.Red} label="Red" value={hc.red} />
            </div>
          </div>
        </Panel>

        <Panel title="Students per week stage">
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                <XAxis
                  dataKey="stage"
                  tick={{ fontSize: 9 }}
                  interval={0}
                  angle={-35}
                  textAnchor="end"
                  height={50}
                />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="students" fill="oklch(0.221 0.028 175.3)" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <Panel title="Needs attention now" accent="danger">
        {redStudents.length === 0 ? (
          <Empty text="No red students. Everyone is on track." />
        ) : (
          <div className="space-y-2">
            {redStudents.map((s) => {
              const csm = staff.find((x) => x.id === s.csmId);
              return (
                <div
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-danger/20 bg-danger/5 px-3 py-2.5"
                >
                  <div className="flex items-center gap-3">
                    <HealthBadge status="Red" size="sm" />
                    <div>
                      <div className="text-sm font-semibold text-foreground">{s.name}</div>
                      <div className="text-xs text-muted-foreground">{s.healthReason}</div>
                    </div>
                  </div>
                  <div className="text-right text-xs text-muted-foreground">
                    CSM: <span className="font-medium text-foreground">{csm?.name}</span>
                    {s.atRiskSince && (
                      <div className="mt-0.5 flex items-center justify-end gap-1 text-danger">
                        <Clock className="h-3 w-3" />
                        {daysSince(s.atRiskSince)}d at risk
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Panel>

      <PendingRefundAlerts students={students} staff={staff} />
    </div>
  );
}

function PendingRefundAlerts({ students, staff }: { students: Student[]; staff: Staff[] }) {
  const navigate = useNavigate();
  const pending = students
    .map((s) => ({
      student: s,
      approval: (s.approvals ?? []).find((a) => a.type === "refund" && a.status === "pending"),
    }))
    .filter((x) => x.approval);

  if (pending.length === 0) return null;

  return (
    <Panel title="Pending refund requests" accent="danger">
      <div className="space-y-2">
        {pending.map(({ student: s, approval }) => {
          const csm = staff.find((x) => x.id === s.csmId);
          return (
            <button
              key={s.id}
              onClick={() => void navigate({ to: "/ops/student/$id", params: { id: s.id } })}
              className="flex w-full flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--danger)]/20 bg-[var(--danger)]/5 px-3 py-2.5 text-left transition-colors hover:bg-[var(--danger)]/10"
            >
              <div className="flex items-center gap-3">
                <AlertTriangle
                  className="h-4 w-4 shrink-0"
                  strokeWidth={1.75}
                  style={{ color: "var(--danger)" }}
                />
                <div>
                  <div className="text-sm font-semibold text-foreground">{s.name}</div>
                  <div className="text-xs text-muted-foreground">
                    Refund requested ·{" "}
                    {approval?.requestedAt ? `${daysSince(approval.requestedAt)}d ago` : ""}
                  </div>
                </div>
              </div>
              <div className="text-right text-xs text-muted-foreground">
                CSM: <span className="font-medium text-foreground">{csm?.name ?? "—"}</span>
                <div className="mt-0.5 text-[11px]">Click to review & decide</div>
              </div>
            </button>
          );
        })}
      </div>
    </Panel>
  );
}

function StatCard({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="rounded-[14px] border border-border bg-card p-5">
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

function LegendRow({ color, label, value }: { color: string; label: string; value: number }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="h-3 w-3 rounded-full" style={{ backgroundColor: color }} />
      <span className="text-foreground">{label}</span>
      <span className="font-semibold text-foreground">{value}</span>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="py-6 text-center text-sm text-muted-foreground">{text}</div>;
}
