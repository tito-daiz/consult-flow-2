import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Users,
  HeartPulse,
  Award,
  Headphones,
  UserPlus,
  BookOpen,
  FlaskConical,
  ClipboardList,
  TrendingUp,
  ClipboardCheck,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { OnboardingModal } from "@/components/onboarding-modal";
import { TeamModal } from "@/components/team-modal";
import { AutomationTestPanel } from "@/components/automation-test-panel";
import { CoachWorkspace } from "@/components/coach-workspace";
import { CsmWorkspace } from "@/components/csm-workspace";
import { VaWorkspace } from "@/components/va-workspace";
import { LeadershipOverview } from "@/components/leadership-overview";
import { StudentHealth, CoachPerformance, CsmProductivity } from "@/components/leadership-tabs";
import { HeadCsmDashboard } from "@/components/head-csm-dashboard";
import { HeadCoachDashboard } from "@/components/head-coach-dashboard";
import { WeeklySummary } from "@/components/weekly-summary";
import { CsmScorecardPanel } from "@/components/csm-scorecard-panel";
import { CoachEvaluationsPanel } from "@/components/coach-evaluations-panel";
import { ConfigHealthPanel } from "@/components/config-health-panel";
import { MorningSweepPanel } from "@/components/morning-sweep-panel";
import { studentsByCoach, studentsByCsm } from "@/lib/metrics";
import { cn } from "@/lib/utils";
import { publicConfig } from "@/lib/config";
import type { AuthRole } from "@/lib/auth";

export function OpsDashboard({ role, staffId }: { role: AuthRole; staffId?: string | undefined }) {
  const { state } = useStore();
  const navigate = useNavigate();
  const [tab, setTab] = useState("sweep");
  const [showOnboard, setShowOnboard] = useState(false);
  const [showTeam, setShowTeam] = useState(false);
  const [showAutomation, setShowAutomation] = useState(false);
  const [programFilter, setProgramFilter] = useState<string>("all");

  const scopedStudents = useMemo(() => {
    const all = (() => {
      if (role === "leadership") return state.students;
      if (role === "head_csm")
        return state.students.filter((s) =>
          state.staff.some((st) => st.role === "csm" && st.id === s.csmId),
        );
      if (role === "head_coach")
        return state.students.filter((s) =>
          state.staff.some(
            (st) => (st.role === "coach" || st.role === "head_coach") && st.id === s.coachId,
          ),
        );
      if (role === "coach" && staffId) return studentsByCoach(state.students, staffId);
      if (role === "csm" && staffId) return studentsByCsm(state.students, staffId);
      return state.students;
    })();
    // Filter out test/demo students in production views.
    // Never show test/demo students in production — always filter them out.
    const noTest = all.filter((s) => !s.isTest);
    // Multi-program filter (audit item A23): scope to the selected program.
    if (programFilter === "all") return noTest;
    return noTest.filter((s) => (s.programKey ?? publicConfig.defaultProgramKey) === programFilter);
  }, [state.students, state.staff, role, staffId, programFilter]);

  if (role === "coach" && staffId) {
    return <CoachWorkspace staffId={staffId} headCoach={false} />;
  }

  if (role === "csm" && staffId) {
    return <CsmWorkspace staffId={staffId} />;
  }

  if (role === "va") {
    return <VaWorkspace staffId={staffId} />;
  }

  const isOpsLeadership = role === "leadership";
  const isHeadCsm = role === "head_csm";
  const isHeadCoach = role === "head_coach";

  // Tab sets: each head sees their own team dashboard + "My Students" +
  // evaluations visible to them. Operations sees everything.
  const tabs = isOpsLeadership
    ? [
        { id: "sweep", label: "Morning Sweep", icon: <ClipboardList className="h-4 w-4" /> },
        { id: "overview", label: "Leadership Overview", icon: <Users className="h-4 w-4" /> },
        { id: "health", label: "Student Health", icon: <HeartPulse className="h-4 w-4" /> },
        { id: "coaches", label: "Coach Performance", icon: <Award className="h-4 w-4" /> },
        {
          id: "evaluations",
          label: "Coach Evaluations",
          icon: <ClipboardCheck className="h-4 w-4" />,
        },
        { id: "csms", label: "CSM Productivity", icon: <Headphones className="h-4 w-4" /> },
        { id: "scorecards", label: "CSM Scorecards", icon: <Award className="h-4 w-4" /> },
        { id: "head-csm", label: "Head of CSMs", icon: <ClipboardList className="h-4 w-4" /> },
        { id: "head-coach", label: "Head Coach", icon: <ClipboardList className="h-4 w-4" /> },
        { id: "weekly", label: "Weekly Summary", icon: <TrendingUp className="h-4 w-4" /> },
      ]
    : isHeadCsm
      ? [
          { id: "sweep", label: "Morning Sweep", icon: <ClipboardList className="h-4 w-4" /> },
          { id: "head-csm", label: "Head of CSMs", icon: <ClipboardList className="h-4 w-4" /> },
          { id: "health", label: "My Students", icon: <HeartPulse className="h-4 w-4" /> },
        ]
      : isHeadCoach
        ? [
            { id: "head-coach", label: "Head Coach", icon: <ClipboardList className="h-4 w-4" /> },
            {
              id: "evaluations",
              label: "Coach Evaluations",
              icon: <ClipboardCheck className="h-4 w-4" />,
            },
            { id: "health", label: "My Students", icon: <HeartPulse className="h-4 w-4" /> },
          ]
        : [{ id: "health", label: "My Students", icon: <HeartPulse className="h-4 w-4" /> }];

  const canManagePrograms = isOpsLeadership || isHeadCsm || isHeadCoach;
  const headingText = isOpsLeadership
    ? "Operations Command Center"
    : isHeadCsm
      ? "Head of CSMs"
      : isHeadCoach
        ? "Head Coach"
        : "My Students";
  const subText = isOpsLeadership
    ? "Full visibility across all students, coaches, and CSMs."
    : isHeadCsm
      ? "Oversight of the CSM team."
      : isHeadCoach
        ? "Oversight of the coaching team."
        : `Scoped to your assigned students (${scopedStudents.length}).`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-[24px] font-extrabold leading-[1.25] text-foreground">
            {headingText}
          </h1>
          <p className="mt-1.5 text-[15px] text-muted-foreground">{subText}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canManagePrograms && publicConfig.programs.length > 1 && (
            <select
              value={programFilter}
              onChange={(e) => setProgramFilter(e.target.value)}
              className="rounded-[6px] border border-border bg-card px-3 py-2.5 text-[14px] font-medium text-foreground"
            >
              <option value="all">All programs</option>
              {publicConfig.programs.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
          {isOpsLeadership && (
            <button
              onClick={() => void navigate({ to: "/ops/content" })}
              className="inline-flex items-center gap-2 rounded-[6px] border border-border bg-card px-4 py-2.5 text-[15px] font-medium text-foreground transition-colors hover:border-foreground"
            >
              <BookOpen className="h-[18px] w-[18px]" strokeWidth={1.75} />
              Content editor
            </button>
          )}
          {isOpsLeadership && (
            <button
              onClick={() => setShowTeam(true)}
              className="inline-flex items-center gap-2 rounded-[6px] border border-border bg-card px-4 py-2.5 text-[15px] font-medium text-foreground transition-colors hover:border-foreground"
            >
              <Users className="h-[18px] w-[18px]" strokeWidth={1.75} />
              Manage team
            </button>
          )}
          {canManagePrograms && publicConfig.isStaging && (
            <button
              onClick={() => setShowAutomation(true)}
              className="inline-flex items-center gap-2 rounded-[6px] border border-border bg-card px-4 py-2.5 text-[15px] font-medium text-foreground transition-colors hover:border-foreground"
            >
              <FlaskConical className="h-[18px] w-[18px]" strokeWidth={1.75} />
              Automation test
            </button>
          )}
          {(canManagePrograms || role === "csm") && (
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

      {tab === "sweep" && <MorningSweepPanel students={scopedStudents} staff={state.staff} />}
      {tab === "overview" && <LeadershipOverview students={scopedStudents} staff={state.staff} />}
      {tab === "health" && (
        <StudentHealth
          students={scopedStudents}
          staff={state.staff}
          role={role}
          staffId={staffId}
        />
      )}
      {tab === "coaches" && <CoachPerformance students={scopedStudents} staff={state.staff} />}
      {tab === "evaluations" && (
        <CoachEvaluationsPanel students={scopedStudents} staff={state.staff} />
      )}
      {tab === "csms" && <CsmProductivity students={scopedStudents} staff={state.staff} />}
      {tab === "scorecards" && <CsmScorecardPanel students={scopedStudents} staff={state.staff} />}
      {tab === "head-csm" && <HeadCsmDashboard students={scopedStudents} staff={state.staff} />}
      {tab === "head-coach" && <HeadCoachDashboard students={scopedStudents} staff={state.staff} />}
      {tab === "weekly" && <WeeklySummary students={scopedStudents} staff={state.staff} />}

      {/* Configuration health panel — leadership only (F). */}
      {isOpsLeadership && <ConfigHealthPanel />}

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
