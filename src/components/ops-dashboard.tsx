import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Users,
  HeartPulse,
  Award,
  Headphones,
  AlertTriangle,
  TrendingUp,
  Clock,
  CheckCircle2,
  Star,
  ChevronRight,
  UserPlus,
  BookOpen,
  FlaskConical,
} from "lucide-react";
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
import { useStore } from "@/lib/store";
import { OnboardingModal } from "@/components/onboarding-modal";
import { TeamModal } from "@/components/team-modal";
import { AutomationTestPanel } from "@/components/automation-test-panel";
import { CoachWorkspace } from "@/components/coach-workspace";
import { CsmWorkspace } from "@/components/csm-workspace";
import {
  healthCounts,
  noActivity7d,
  recentlyRecovered,
  coachMetrics,
  csmMetrics,
  showRateAll,
  avgRatingAll,
  completionRateAll,
  studentsPerStage,
  studentsByCoach,
  studentsByCsm,
} from "@/lib/metrics";
import { HealthBadge } from "@/components/status";
import { PIPELINE_STAGES, TOTAL_WEEKS, PROGRAM_NAME } from "@/lib/program-data";
import { daysSince } from "@/lib/demo-store";
import { cn } from "@/lib/utils";
import type { Student, Staff } from "@/lib/types";
import type { AuthRole } from "@/lib/auth";

const HEALTH_COLORS = {
  Green: "oklch(0.604 0.14 124.8)", // signal
  Yellow: "oklch(0.508 0.011 107)", // neutral muted (no ochre in the palette)
  Red: "oklch(0.55 0.18 27)", // semantic red
};

export function OpsDashboard({ role, staffId }: { role: AuthRole; staffId?: string | undefined }) {
  const { state } = useStore();
  const navigate = useNavigate();
  const [tab, setTab] = useState("overview");
  const [showOnboard, setShowOnboard] = useState(false);
  const [showTeam, setShowTeam] = useState(false);
  const [showAutomation, setShowAutomation] = useState(false);

  const scopedStudents = useMemo(() => {
    if (role === "leadership") return state.students;
    if (role === "coach" && staffId) return studentsByCoach(state.students, staffId);
    if (role === "csm" && staffId) return studentsByCsm(state.students, staffId);
    return state.students;
  }, [state.students, role, staffId]);

  if (role === "coach" && staffId) {
    return <CoachWorkspace staffId={staffId} />;
  }

  if (role === "csm" && staffId) {
    return <CsmWorkspace staffId={staffId} />;
  }

  const tabs =
    role === "leadership"
      ? [
          { id: "overview", label: "Leadership Overview", icon: <Users className="h-4 w-4" /> },
          { id: "health", label: "Student Health", icon: <HeartPulse className="h-4 w-4" /> },
          { id: "coaches", label: "Coach Performance", icon: <Award className="h-4 w-4" /> },
          { id: "csms", label: "CSM Productivity", icon: <Headphones className="h-4 w-4" /> },
        ]
      : [{ id: "health", label: "My Students", icon: <HeartPulse className="h-4 w-4" /> }];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-[24px] font-extrabold leading-[1.25] text-foreground">
            {role === "leadership" ? "Operations Command Center" : "My Students"}
          </h1>
          <p className="mt-1.5 text-[15px] text-muted-foreground">
            {role === "leadership"
              ? "Full visibility across all students, coaches, and CSMs."
              : `Scoped to your assigned students (${scopedStudents.length}).`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {role === "leadership" && (
            <button
              onClick={() => void navigate({ to: "/ops/content" })}
              className="inline-flex items-center gap-2 rounded-[6px] border border-border bg-card px-4 py-2.5 text-[15px] font-medium text-foreground transition-colors hover:border-foreground"
            >
              <BookOpen className="h-[18px] w-[18px]" strokeWidth={1.75} />
              Content editor
            </button>
          )}
          {role === "leadership" && (
            <button
              onClick={() => setShowTeam(true)}
              className="inline-flex items-center gap-2 rounded-[6px] border border-border bg-card px-4 py-2.5 text-[15px] font-medium text-foreground transition-colors hover:border-foreground"
            >
              <Users className="h-[18px] w-[18px]" strokeWidth={1.75} />
              Manage team
            </button>
          )}
          {role === "leadership" && (
            <button
              onClick={() => setShowAutomation(true)}
              className="inline-flex items-center gap-2 rounded-[6px] border border-border bg-card px-4 py-2.5 text-[15px] font-medium text-foreground transition-colors hover:border-foreground"
            >
              <FlaskConical className="h-[18px] w-[18px]" strokeWidth={1.75} />
              Automation test
            </button>
          )}
          {(role === "leadership" || role === "csm") && (
            <button onClick={() => setShowOnboard(true)} className="btn-primary">
              <UserPlus className="h-[18px] w-[18px]" strokeWidth={1.75} />
              Onboard student
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-1 border-b border-border">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-medium transition-colors",
              tab === t.id
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {tab === "overview" && <LeadershipOverview students={scopedStudents} staff={state.staff} />}
      {tab === "health" && (
        <StudentHealth
          students={scopedStudents}
          staff={state.staff}
          role={role}
          staffId={staffId}
        />
      )}
      {tab === "coaches" && <CoachPerformance students={state.students} staff={state.staff} />}
      {tab === "csms" && <CsmProductivity students={state.students} staff={state.staff} />}

      {showOnboard && (
        <OnboardingModal
          role={role}
          staffId={staffId}
          staff={state.staff}
          onClose={() => setShowOnboard(false)}
        />
      )}
      {showTeam && <TeamModal staff={state.staff} onClose={() => setShowTeam(false)} />}
      {showAutomation && <AutomationTestPanel onClose={() => setShowAutomation(false)} />}
    </div>
  );
}

/* ---------- Tab 1: Leadership Overview ---------- */

function LeadershipOverview({ students, staff }: { students: Student[]; staff: Staff[] }) {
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

/* ---------- Pending refund requests (item 13) ---------- */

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
              className="flex w-full flex-wrap items-center justify-between gap-2 rounded-lg border border-[#B3261E]/20 bg-[#B3261E]/5 px-3 py-2.5 text-left transition-colors hover:bg-[#B3261E]/10"
            >
              <div className="flex items-center gap-3">
                <AlertTriangle
                  className="h-4 w-4 shrink-0"
                  strokeWidth={1.75}
                  style={{ color: "#B3261E" }}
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
                <div className="mt-0.5 text-[11px]">Click to review &amp; decide</div>
              </div>
            </button>
          );
        })}
      </div>
    </Panel>
  );
}

/* ---------- Tab 2: Student Health ---------- */

function StudentHealth({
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

/* ---------- Tab 3: Coach Performance ---------- */

function CoachPerformance({ students, staff }: { students: Student[]; staff: Staff[] }) {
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

/* ---------- Tab 4: CSM Productivity ---------- */

function CsmProductivity({ students, staff }: { students: Student[]; staff: Staff[] }) {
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
