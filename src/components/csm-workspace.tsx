import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Clock,
  PhoneCall,
  CheckCircle2,
  CalendarClock,
  AlertTriangle,
  Flag,
  ArrowRight,
  MessageSquare,
  ListChecks,
  Phone,
  NotebookPen,
  CreditCard,
  Filter,
  Layers,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { studentsByCsm, buildTodayQueue, computeHealth } from "@/lib/metrics";
import { TOTAL_WEEKS } from "@/lib/program-data";
import { daysSince } from "@/lib/demo-store";
import { HealthBadge } from "@/components/status";
import { MessageTemplates } from "@/components/message-templates";
import { SixCallScheduler } from "@/components/six-call-scheduler";
import { CallWorkspace } from "@/components/call-workspace";
import { csmCallSchedule } from "@/lib/csm-calls";
import { buildDailyPaymentsView } from "@/lib/payments";
import { SavedViewsBar } from "@/components/saved-views";
import { CaseloadByPhase } from "@/components/caseload-by-phase";
import { cn } from "@/lib/utils";
import type { QueueItem, QueueKind } from "@/lib/metrics";
import type { Student } from "@/lib/types";

export function CsmWorkspace({ staffId }: { staffId: string }) {
  const { state } = useStore();
  const navigate = useNavigate();
  const [tab, setTab] = useState<
    "today" | "calls" | "workspace" | "templates" | "payments" | "views" | "phases"
  >("today");
  const [workspaceStudentId, setWorkspaceStudentId] = useState<string | null>(null);

  const myStudents = useMemo(
    () => studentsByCsm(state.students, staffId),
    [state.students, staffId],
  );
  const queue = useMemo(() => buildTodayQueue(myStudents), [myStudents]);

  const redCount = myStudents.filter((s) => computeHealth(s).status === "Red").length;
  const yellowCount = myStudents.filter((s) => computeHealth(s).status === "Yellow").length;
  const greenCount = myStudents.filter((s) => computeHealth(s).status === "Green").length;

  const openStudent = (id: string) => void navigate({ to: "/ops/student/$id", params: { id } });

  return (
    <div className="space-y-6">
      {/* Tab switcher */}
      <div className="flex gap-1.5">
        <TabButton
          active={tab === "today"}
          onClick={() => setTab("today")}
          icon={<ListChecks className="h-4 w-4" strokeWidth={1.75} />}
          label="Today"
        />
        <TabButton
          active={tab === "calls"}
          onClick={() => setTab("calls")}
          icon={<Phone className="h-4 w-4" strokeWidth={1.75} />}
          label="Six calls"
        />
        <TabButton
          active={tab === "workspace"}
          onClick={() => setTab("workspace")}
          icon={<NotebookPen className="h-4 w-4" strokeWidth={1.75} />}
          label="Call workspace"
        />
        <TabButton
          active={tab === "templates"}
          onClick={() => setTab("templates")}
          icon={<MessageSquare className="h-4 w-4" strokeWidth={1.75} />}
          label="Message templates"
        />
        <TabButton
          active={tab === "payments"}
          onClick={() => setTab("payments")}
          icon={<CreditCard className="h-4 w-4" strokeWidth={1.75} />}
          label="Payments"
        />
        <TabButton
          active={tab === "views"}
          onClick={() => setTab("views")}
          icon={<Filter className="h-4 w-4" strokeWidth={1.75} />}
          label="Saved views"
        />
        <TabButton
          active={tab === "phases"}
          onClick={() => setTab("phases")}
          icon={<Layers className="h-4 w-4" strokeWidth={1.75} />}
          label="Caseload"
        />
      </div>

      {tab === "workspace" ? (
        <WorkspaceTab
          students={myStudents}
          staff={state.staff}
          selectedId={workspaceStudentId}
          onSelect={(id) => setWorkspaceStudentId(id)}
          onBack={() => setWorkspaceStudentId(null)}
        />
      ) : tab === "templates" ? (
        <MessageTemplates />
      ) : tab === "payments" ? (
        <PaymentsTab students={myStudents} onOpen={openStudent} />
      ) : tab === "calls" ? (
        <SixCallsTab students={myStudents} onOpen={openStudent} />
      ) : tab === "views" ? (
        <div className="space-y-4">
          <div>
            <h1 className="font-display text-[28px] font-extrabold leading-tight text-foreground">
              Saved views
            </h1>
            <p className="mt-1 text-[15px] text-muted-foreground">
              One-click filters across your roster. Tap a view to see who matches.
            </p>
          </div>
          <SavedViewsBar students={myStudents} />
        </div>
      ) : tab === "phases" ? (
        <CaseloadByPhase students={myStudents} />
      ) : (
        <>
          <div>
            <h1 className="font-display text-[28px] font-extrabold leading-tight text-foreground">
              Today
            </h1>
            <p className="mt-1 text-[15px] text-muted-foreground">
              {queue.length > 0
                ? `${queue.length} ${queue.length === 1 ? "student needs" : "students need"} your attention today.`
                : "You're all caught up — no one needs attention today."}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <HealthStat label="Red" value={String(redCount)} dot="red" />
            <HealthStat label="Yellow" value={String(yellowCount)} dot="amber" />
            <HealthStat label="Green" value={String(greenCount)} dot="green" />
          </div>

          <Panel
            title="Today's queue"
            subtitle="Prioritised — Red first, then calls, follow-ups, calls, yellow"
          >
            {queue.length === 0 ? (
              <Empty text="Nothing needs your attention right now." />
            ) : (
              <div className="divide-y divide-border">
                {queue.map((item) => (
                  <QueueRow key={item.id} item={item} onOpen={() => openStudent(item.studentId)} />
                ))}
              </div>
            )}
          </Panel>

          <Panel title="My roster" subtitle={`${myStudents.length} assigned students`}>
            {myStudents.length === 0 ? (
              <Empty text="No students assigned to you yet." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs text-muted-foreground">
                      <th className="py-2 pr-3 font-medium">Student</th>
                      <th className="py-2 pr-3 font-medium">Week</th>
                      <th className="py-2 pr-3 font-medium">Health</th>
                      <th className="py-2 pr-3 font-medium">Last login</th>
                      <th className="py-2 pr-3 font-medium">Last activity</th>
                    </tr>
                  </thead>
                  <tbody>
                    {myStudents.map((s) => {
                      const h = computeHealth(s);
                      return (
                        <tr
                          key={s.id}
                          onClick={() => openStudent(s.id)}
                          className="cursor-pointer border-b border-border/60 transition-colors hover:bg-secondary/40"
                        >
                          <td className="py-3 pr-3 font-medium text-foreground">{s.name}</td>
                          <td className="py-3 pr-3 tabular-nums text-muted-foreground">
                            {s.currentWeek} / {TOTAL_WEEKS}
                          </td>
                          <td className="py-3 pr-3">
                            <HealthBadge status={h.status} reason={h.reason} size="sm" />
                          </td>
                          <td className="py-3 pr-3 tabular-nums text-muted-foreground">
                            {s.lastLoginDate ? `${daysSince(s.lastLoginDate)}d ago` : "—"}
                          </td>
                          <td className="py-3 pr-3 tabular-nums text-muted-foreground">
                            {daysSince(s.lastActivityDate)}d ago
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </>
      )}
    </div>
  );
}

/* ---------- Tab button ---------- */

function TabButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-2 rounded-[8px] border px-4 py-2 text-[14px] font-medium transition-colors",
        active
          ? "border-foreground bg-secondary text-foreground"
          : "border-border text-muted-foreground hover:border-foreground hover:text-foreground",
      )}
    >
      {icon}
      {label}
    </button>
  );
}

/* ---------- Queue row ---------- */

const KIND_META: Record<QueueKind, { icon: typeof Clock; priorityLabel: string }> = {
  "red-alert": { icon: AlertTriangle, priorityLabel: "Red alert" },
  "coach-flag": { icon: Flag, priorityLabel: "Coach flag" },
  "call-today": { icon: PhoneCall, priorityLabel: "Call today" },
  "time-request": { icon: Clock, priorityLabel: "Time request" },
  "pause-request": { icon: CalendarClock, priorityLabel: "Pause request" },
  "overdue-followup": { icon: CalendarClock, priorityLabel: "Overdue follow-up" },
  "milestone-due": { icon: CheckCircle2, priorityLabel: "Milestone due" },
  "pause-ending": { icon: CalendarClock, priorityLabel: "Pause ending" },
  yellow: { icon: Clock, priorityLabel: "Yellow" },
  "followup-draft": { icon: MessageSquare, priorityLabel: "Follow-up to send" },
  "followup-reply-due": { icon: MessageSquare, priorityLabel: "Reply check" },
  "onboarding-late": { icon: AlertTriangle, priorityLabel: "Onboarding overdue" },
  "coach-review-overdue": { icon: Clock, priorityLabel: "Coach review overdue" },
};

function QueueRow({ item, onOpen }: { item: QueueItem; onOpen: () => void }) {
  const meta = KIND_META[item.kind]!;
  const Icon = meta.icon;
  const isRed = item.kind === "red-alert";
  return (
    <div className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
      <div className="flex min-w-0 items-start gap-3">
        <span
          className={cn(
            "mt-0.5 flex h-7 w-7 flex-none items-center justify-center rounded-[6px] border",
            isRed
              ? "border-[var(--danger)]/40 bg-[var(--danger)]/8 text-[var(--danger)]"
              : "border-border text-muted-foreground",
          )}
          aria-hidden
        >
          <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-[15px] font-semibold text-foreground">{item.studentName}</span>
            <span className="text-[12px] font-medium uppercase tracking-[0.04em] text-muted-foreground">
              {meta.priorityLabel}
            </span>
          </div>
          <p className="mt-0.5 truncate text-[13px] text-muted-foreground">{item.reason}</p>
        </div>
      </div>
      <button
        onClick={onOpen}
        className="flex-none text-[13px] font-medium text-foreground transition-colors hover:opacity-70"
      >
        Open
        <ArrowRight className="ml-1 inline h-[14px] w-[14px] align-middle" strokeWidth={1.75} />
      </button>
    </div>
  );
}

/* ---------- shared bits ---------- */

function HealthStat({
  label,
  value,
  dot,
}: {
  label: string;
  value: string;
  dot: "red" | "amber" | "green";
}) {
  const dotStyle =
    dot === "red"
      ? { backgroundColor: "var(--danger)" }
      : dot === "amber"
        ? { border: "2px solid var(--muted-foreground)" }
        : { backgroundColor: "var(--signal)" };
  return (
    <div className="rounded-[14px] border border-border bg-card p-4">
      <div className="flex items-center gap-2">
        <span className="h-2 w-2 rounded-full" style={dotStyle} aria-hidden />
        <span className="text-[12px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
          {label}
        </span>
      </div>
      <div className="mt-1.5 font-display text-[24px] font-extrabold leading-none tabular-nums text-foreground">
        {value}
      </div>
    </div>
  );
}

function Panel({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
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

function Empty({ text }: { text: string }) {
  return <div className="py-6 text-center text-sm text-muted-foreground">{text}</div>;
}

/* ---------- Call workspace tab ---------- */

function WorkspaceTab({
  students,
  staff,
  selectedId,
  onSelect,
  onBack,
}: {
  students: Student[];
  staff: import("@/lib/types").Staff[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onBack: () => void;
}) {
  const selected = students.find((s) => s.id === selectedId);

  if (selected) {
    return <CallWorkspace student={selected} staff={staff} onBack={onBack} />;
  }

  const withDueCalls = students.filter((s) => {
    const schedule = csmCallSchedule(s);
    return schedule.some((c) => c.status === "due" || c.status === "late" || c.status === "booked");
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-[28px] font-extrabold leading-tight text-foreground">
          Call workspace
        </h1>
        <p className="mt-1 text-[15px] text-muted-foreground">
          The full call screen for each of the six mandatory calls. Pick a student to open their
          workspace.
        </p>
      </div>
      {withDueCalls.length === 0 ? (
        <div className="rounded-[14px] border border-border bg-card p-6 text-center text-[14px] text-muted-foreground">
          All calls are done for your roster. Nice work.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {withDueCalls.map((s) => {
            const schedule = csmCallSchedule(s);
            const next = schedule.find(
              (c) => c.status === "due" || c.status === "late" || c.status === "booked",
            );
            return (
              <button
                key={s.id}
                onClick={() => onSelect(s.id)}
                className="flex items-center justify-between gap-3 rounded-[12px] border border-border bg-card p-4 text-left transition-colors hover:border-foreground"
              >
                <div>
                  <p className="text-[15px] font-semibold text-foreground">{s.name}</p>
                  <p className="mt-0.5 text-[13px] text-muted-foreground">
                    {next ? `${next.label} · Week ${next.week}` : "All caught up"}
                  </p>
                </div>
                <ArrowRight
                  className="h-4 w-4 flex-none text-muted-foreground"
                  strokeWidth={1.75}
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ---------- Six calls tab ---------- */

function SixCallsTab({ students, onOpen }: { students: Student[]; onOpen: (id: string) => void }) {
  const { bookCsmCall, completeCsmCall } = useStore();
  // Show students who have at least one actionable or late call.
  const withDueCalls = students.filter((s) => {
    const schedule = csmCallSchedule(s);
    return schedule.some((c) => c.status === "due" || c.status === "late" || c.status === "booked");
  });

  if (withDueCalls.length === 0) {
    return (
      <div className="rounded-[14px] border border-border bg-card p-6">
        <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
          Six CSM calls
        </h2>
        <p className="mt-1 text-[13px] text-muted-foreground">
          All mandatory calls are done for your roster. Nice work.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-[28px] font-extrabold leading-tight text-foreground">
          Six CSM calls
        </h1>
        <p className="mt-1 text-[15px] text-muted-foreground">
          The six mandatory calls from the guidebook. Open a student to book or complete a call.
        </p>
      </div>
      <div className="space-y-4">
        {withDueCalls.map((s) => (
          <SixCallScheduler
            key={s.id}
            student={s}
            onBook={(week, slot) => void bookCsmCall(s.id, week, slot)}
            onComplete={(week, onTime) => void completeCsmCall(s.id, week, onTime)}
          />
        ))}
      </div>
    </div>
  );
}

/* ---------- Payments tab ---------- */

function PaymentsTab({ students, onOpen }: { students: Student[]; onOpen: (id: string) => void }) {
  const view = buildDailyPaymentsView(students);
  const total = view.overdue.length + view.due7.length + view.due30.length + view.failed.length;

  if (total === 0) {
    return (
      <div className="rounded-[14px] border border-border bg-card p-6">
        <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
          Payments
        </h2>
        <p className="mt-1 text-[13px] text-muted-foreground">
          No payment items for your roster right now. Instalment schedules appear once CRM payment
          webhooks are connected.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-[28px] font-extrabold leading-tight text-foreground">
          Payments
        </h1>
        <p className="mt-1 text-[15px] text-muted-foreground">
          Daily payment view across your roster. Mirrored from CRM — payment status is the source of
          truth there.
        </p>
      </div>

      {view.failed.length > 0 && (
        <PaymentGroup title="Failed" items={view.failed} onOpen={onOpen} tone="red" />
      )}
      {view.overdue.length > 0 && (
        <PaymentGroup title="Overdue" items={view.overdue} onOpen={onOpen} tone="red" />
      )}
      {view.due7.length > 0 && (
        <PaymentGroup title="Due in 7 days" items={view.due7} onOpen={onOpen} tone="amber" />
      )}
      {view.due30.length > 0 && (
        <PaymentGroup title="Due in 30 days" items={view.due30} onOpen={onOpen} tone="muted" />
      )}
    </div>
  );
}

function PaymentGroup({
  title,
  items,
  onOpen,
  tone,
}: {
  title: string;
  items: {
    studentId: string;
    studentName: string;
    instalment: import("@/lib/types").Instalment;
    overdueDays: number;
  }[];
  onOpen: (id: string) => void;
  tone: "red" | "amber" | "muted";
}) {
  const dot =
    tone === "red"
      ? { backgroundColor: "var(--danger)" }
      : tone === "amber"
        ? { border: "2px solid var(--muted-foreground)" }
        : { backgroundColor: "var(--muted-foreground)" };
  return (
    <Panel
      title={title}
      subtitle={`${items.length} ${items.length === 1 ? "instalment" : "instalments"}`}
    >
      <div className="divide-y divide-border">
        {items.map((item, i) => (
          <button
            key={i}
            onClick={() => onOpen(item.studentId)}
            className="flex w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-secondary/40"
          >
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full" style={dot} aria-hidden />
              <span className="text-[15px] font-medium text-foreground">{item.studentName}</span>
            </div>
            <div className="flex items-center gap-3 text-[13px] text-muted-foreground">
              <span>{item.instalment.label}</span>
              <span className="tabular-nums">{item.instalment.amount}</span>
              {item.overdueDays > 0 && (
                <span
                  className="tabular-nums"
                  style={{ color: tone === "red" ? "var(--danger)" : undefined }}
                >
                  {item.overdueDays}d overdue
                </span>
              )}
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </div>
          </button>
        ))}
      </div>
    </Panel>
  );
}
