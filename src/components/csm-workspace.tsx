import { useMemo, useState } from "react";
import {
  Clock,
  PhoneCall,
  CheckCircle2,
  CalendarClock,
  AlertTriangle,
  MessageCircle,
  Flag,
  X,
  ArrowRight,
  FileText,
  Video,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { studentsByCsm, buildTodayQueue, computeHealth } from "@/lib/metrics";
import { getWeekContent, TOTAL_WEEKS } from "@/lib/program-data";
import { daysSince } from "@/lib/demo-store";
import { HealthBadge, WeekStatusBadge } from "@/components/status";
import { cn } from "@/lib/utils";
import type { Student, Staff } from "@/lib/types";
import type { QueueItem, QueueKind } from "@/lib/metrics";

const inputCls =
  "block w-full rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2";

export function CsmWorkspace({ staffId }: { staffId: string }) {
  const { state } = useStore();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const myStudents = useMemo(
    () => studentsByCsm(state.students, staffId),
    [state.students, staffId],
  );
  const queue = useMemo(() => buildTodayQueue(myStudents), [myStudents]);

  const redCount = myStudents.filter((s) => computeHealth(s).status === "Red").length;
  const amberCount = myStudents.filter((s) => computeHealth(s).status === "Yellow").length;
  const greenCount = myStudents.filter((s) => computeHealth(s).status === "Green").length;

  const selected = selectedId ? state.students.find((s) => s.id === selectedId) : null;

  return (
    <div className="space-y-6">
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
        <HealthStat label="Amber" value={String(amberCount)} dot="amber" />
        <HealthStat label="Green" value={String(greenCount)} dot="green" />
      </div>

      <Panel
        title="Today's queue"
        subtitle="Prioritised — Red first, then calls, follow-ups, milestones, amber"
      >
        {queue.length === 0 ? (
          <Empty text="Nothing needs your attention right now." />
        ) : (
          <div className="divide-y divide-border">
            {queue.map((item) => (
              <QueueRow key={item.id} item={item} onOpen={() => setSelectedId(item.studentId)} />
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
                      onClick={() => setSelectedId(s.id)}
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

      {selected && (
        <StudentProfileDrawer
          student={selected}
          staff={state.staff}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}

/* ---------- Queue row ---------- */

const KIND_META: Record<QueueKind, { icon: typeof Clock; priorityLabel: string }> = {
  "red-alert": { icon: AlertTriangle, priorityLabel: "Red alert" },
  "coach-flag": { icon: Flag, priorityLabel: "Coach flag" },
  "call-today": { icon: PhoneCall, priorityLabel: "Call today" },
  "time-request": { icon: Clock, priorityLabel: "Time request" },
  "overdue-followup": { icon: CalendarClock, priorityLabel: "Overdue follow-up" },
  "milestone-due": { icon: CheckCircle2, priorityLabel: "Milestone due" },
  "pause-ending": { icon: CalendarClock, priorityLabel: "Pause ending" },
  amber: { icon: Clock, priorityLabel: "Amber" },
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
              ? "border-[#B3261E]/40 bg-[#B3261E]/8 text-[#B3261E]"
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

/* ---------- Student profile drawer ---------- */

function StudentProfileDrawer({
  student,
  staff,
  onClose,
}: {
  student: Student;
  staff: Staff[];
  onClose: () => void;
}) {
  const { logIntervention, resolveCoachFlag } = useStore();
  const [reason, setReason] = useState("");
  const [action, setAction] = useState("Outreach call");
  const [outcome, setOutcome] = useState("");
  const [followUp, setFollowUp] = useState("");
  const [justLogged, setJustLogged] = useState(false);

  const h = computeHealth(student);
  const weekContent = getWeekContent(student.currentWeek);
  const homeworks = Object.values(student.homework).sort((a, b) => b.week - a.week);
  const recentInterventions = [...student.interventions]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 5);
  const coach = staff.find((x) => x.id === student.coachId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return;
    logIntervention(
      student.id,
      reason.trim(),
      action.trim() || "Outreach",
      outcome.trim() || "In progress",
      followUp || undefined,
    );
    setReason("");
    setOutcome("");
    setFollowUp("");
    setJustLogged(true);
    setTimeout(() => setJustLogged(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-foreground/40 p-5 py-10">
      <div className="card-shadow w-full max-w-[640px] rounded-[14px] border border-border bg-card p-6 sm:p-8">
        <div className="flex items-start justify-between">
          <div>
            <HealthBadge status={h.status} reason={h.reason} size="sm" />
            <h2 className="mt-1.5 font-display text-[24px] font-extrabold leading-tight text-foreground">
              {student.name}
            </h2>
            <span className="text-[13px] text-muted-foreground">
              Week {student.currentWeek} of {TOTAL_WEEKS} · {student.weekStatus}
            </span>
          </div>
          <button
            onClick={onClose}
            className="rounded-[6px] border border-border p-2 text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
            aria-label="Close"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* Coach flag banner */}
        {student.coachFlag && !student.coachFlag.resolvedAt && (
          <div className="mt-5 rounded-[8px] border border-border bg-secondary/40 p-4">
            <div className="flex items-start gap-2">
              <Flag
                className="mt-0.5 h-[18px] w-[18px] flex-none text-foreground"
                strokeWidth={1.75}
              />
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-semibold text-foreground">
                  Coach flagged this student
                </div>
                <p className="mt-1 text-[14px] leading-relaxed text-foreground">
                  {student.coachFlag.note}
                </p>
                <p className="mt-1 text-[12px] tabular-nums text-muted-foreground">
                  {daysSince(student.coachFlag.flaggedAt)}d ago
                </p>
              </div>
              <button
                onClick={() => resolveCoachFlag(student.id)}
                className="flex-none rounded-[6px] border border-border bg-card px-3 py-2 text-[13px] font-medium text-foreground transition-colors hover:border-foreground"
              >
                Resolve
              </button>
            </div>
          </div>
        )}

        {/* Context strip */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <MiniStat label="Week" value={`${student.currentWeek}/${TOTAL_WEEKS}`} />
          <MiniStat label="Weeks done" value={String(student.weeksCompleted)} />
          <MiniStat label="No-shows" value={String(student.noShowCount)} />
          <MiniStat
            label="Avg rating"
            value={student.avgSessionRating ? `${student.avgSessionRating}/5` : "—"}
          />
        </div>

        {/* This week */}
        <div className="mt-6 rounded-[8px] bg-secondary/40 p-4">
          <div className="section-label">This week</div>
          <h3 className="mt-1 font-display text-[18px] font-bold leading-tight text-foreground">
            Week {weekContent.week} · {weekContent.title}
          </h3>
          <p className="mt-1 text-[14px] text-muted-foreground">{weekContent.goal}</p>
          <div className="mt-2">
            <WeekStatusBadge status={student.weekStatus} />
          </div>
          {student.bookedCall && (
            <a
              href={student.bookedCall.videoLink}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-2 rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[13px] font-medium text-foreground transition-colors hover:border-foreground"
            >
              <Video className="h-[18px] w-[18px]" strokeWidth={1.75} />
              Join video call
              <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
            </a>
          )}
        </div>

        {/* Homework history */}
        <div className="mt-6">
          <div className="section-label mb-3">Homework history</div>
          {homeworks.length === 0 ? (
            <p className="text-[14px] text-muted-foreground">No homework submitted yet.</p>
          ) : (
            <div className="space-y-2">
              {homeworks.map((hw) => (
                <div key={hw.week} className="rounded-[8px] border border-border p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-semibold text-foreground">
                      Week {hw.week}
                    </span>
                    <span className="text-[12px] tabular-nums text-muted-foreground">
                      {daysSince(hw.submittedAt)}d ago
                    </span>
                  </div>
                  {hw.written && (
                    <p className="mt-1.5 text-[13px] leading-relaxed text-foreground">
                      {hw.written}
                    </p>
                  )}
                  {hw.link && (
                    <a
                      href={hw.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1.5 flex items-center gap-1.5 text-[12px] text-foreground underline underline-offset-2"
                    >
                      <FileText className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Submitted link
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent interventions / timeline */}
        <div className="mt-6">
          <div className="section-label mb-3">Recent touchpoints</div>
          {recentInterventions.length === 0 ? (
            <p className="text-[14px] text-muted-foreground">No interventions logged yet.</p>
          ) : (
            <div className="space-y-2">
              {recentInterventions.map((iv) => (
                <div key={iv.id} className="rounded-[8px] border border-border p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-medium text-foreground">{iv.reason}</span>
                    <span className="text-[11px] tabular-nums text-muted-foreground">
                      {daysSince(iv.at)}d ago
                    </span>
                  </div>
                  <p className="mt-1 text-[13px] text-muted-foreground">
                    {iv.action} → {iv.outcome}
                    {iv.followUpDate ? ` · follow-up ${daysSince(iv.followUpDate)}d` : ""}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick actions */}
        <div className="mt-6 flex flex-wrap gap-2">
          <a
            href={`https://wa.me/${student.phone.replace(/[^0-9]/g, "")}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[13px] font-medium text-foreground transition-colors hover:border-foreground"
          >
            <MessageCircle className="h-[18px] w-[18px]" strokeWidth={1.75} />
            Message
          </a>
          <a
            href={student.bookedCall?.videoLink ?? "#"}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[13px] font-medium text-foreground transition-colors hover:border-foreground"
          >
            <PhoneCall className="h-[18px] w-[18px]" strokeWidth={1.75} />
            Book call
          </a>
        </div>

        {/* Log intervention form */}
        <form onSubmit={handleSubmit} className="mt-6" noValidate>
          <div className="section-label mb-3">Log intervention &amp; follow-up</div>
          <div className="space-y-3">
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Reason for contact"
              className={inputCls}
            />
            <input
              value={action}
              onChange={(e) => setAction(e.target.value)}
              placeholder="Action taken"
              className={inputCls}
            />
            <input
              value={outcome}
              onChange={(e) => setOutcome(e.target.value)}
              placeholder="Outcome"
              className={inputCls}
            />
            <div className="flex items-center gap-2">
              <label htmlFor="followup" className="text-[13px] font-medium text-foreground">
                Follow-up
              </label>
              <input
                id="followup"
                type="date"
                value={followUp}
                onChange={(e) => setFollowUp(e.target.value)}
                className={cn(inputCls, "flex-1")}
              />
            </div>
            {justLogged && (
              <div className="flex items-center gap-2 rounded-[6px] border border-success/30 bg-success/10 px-3.5 py-2.5 text-[13px] text-foreground">
                <CheckCircle2 className="h-4 w-4 text-success" strokeWidth={1.75} />
                Intervention logged.
              </div>
            )}
            <button type="submit" className="btn-primary w-full">
              Log intervention
              <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
            </button>
          </div>
        </form>

        {/* Assigned staff */}
        {coach && (
          <div className="mt-6 rounded-[8px] bg-secondary/40 p-3 text-[13px] text-muted-foreground">
            <span className="font-medium text-foreground">Coach:</span> {coach.name} · {coach.email}
          </div>
        )}
      </div>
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
      ? { backgroundColor: "#B3261E" }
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

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[8px] border border-border bg-card px-3 py-2.5">
      <div className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
        {label}
      </div>
      <div className="mt-0.5 font-display text-[18px] font-bold tabular-nums text-foreground">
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
