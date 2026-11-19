import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  ChevronRight,
  Video,
  Clock,
  MessageSquare,
  CalendarClock,
  CheckCircle2,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { studentsByCoach } from "@/lib/metrics";
import { coachTodayQueue } from "@/lib/coach-queue";
import { TOTAL_WEEKS } from "@/lib/program-data";
import { daysSince } from "@/lib/demo-store";
import { HealthBadge, WeekStatusBadge } from "@/components/status";
import { cn } from "@/lib/utils";
import type { Student } from "@/lib/types";

export function CoachWorkspace({ staffId }: { staffId: string }) {
  const { state } = useStore();
  const navigate = useNavigate();
  const [sortBy, setSortBy] = useState<"week" | "health">("week");

  const myStudents = useMemo(
    () => studentsByCoach(state.students, staffId),
    [state.students, staffId],
  );
  const today = useMemo(() => coachTodayQueue(myStudents), [myStudents]);

  const openStudent = (id: string) => void navigate({ to: "/ops/student/$id", params: { id } });

  const sortedRoster = useMemo(() => {
    const order: Record<string, number> = { Red: 0, Yellow: 1, Green: 2, Paused: 3 };
    return [...myStudents].sort((a, b) => {
      // Paused always to the bottom
      if (a.programStatus === "paused" && b.programStatus !== "paused") return 1;
      if (b.programStatus === "paused" && a.programStatus !== "paused") return -1;
      if (sortBy === "week") return a.currentWeek - b.currentWeek;
      return (order[a.healthStatus] ?? 0) - (order[b.healthStatus] ?? 0);
    });
  }, [myStudents, sortBy]);

  const countLine = `${today.feedback.length} to review · ${today.calls.length} calls today${
    today.overdueNotes.length > 0 ? ` · ${today.overdueNotes.length} overdue` : ""
  }`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[28px] font-extrabold leading-tight text-foreground">
          Today
        </h1>
        <p className="mt-1 text-[15px] text-muted-foreground">{countLine}</p>
      </div>

      {/* A2. Feedback to give */}
      <Panel title="Feedback to give" subtitle="Submissions awaiting your review — oldest first">
        {today.feedback.length === 0 ? (
          <Empty text="No homework awaiting feedback." />
        ) : (
          <div className="divide-y divide-border">
            {today.feedback.map((f) => (
              <button
                key={`${f.studentId}-${f.week}`}
                onClick={() => openStudent(f.studentId)}
                className="flex w-full items-center justify-between gap-4 py-3.5 text-left first:pt-0 last:pb-0 transition-colors hover:opacity-70"
              >
                <div className="min-w-0">
                  <div className="text-[15px] font-semibold text-foreground">{f.studentName}</div>
                  <div className="text-[13px] text-muted-foreground">
                    Week {f.week} · {daysSince(f.submittedAt)}d ago
                  </div>
                </div>
                <DueBadge due={f.due} />
              </button>
            ))}
          </div>
        )}
      </Panel>

      {/* A3. Calls today */}
      <Panel title="Calls today">
        {today.calls.length > 0 ? (
          <div className="space-y-3">
            {today.calls.map((c) => (
              <div
                key={`${c.studentId}-${c.week}`}
                className="rounded-[8px] border border-border p-4"
              >
                <div className="flex items-center justify-between">
                  <button onClick={() => openStudent(c.studentId)} className="text-left">
                    <div className="text-[15px] font-semibold text-foreground">{c.studentName}</div>
                    <div className="text-[13px] tabular-nums text-muted-foreground">
                      {formatCallTime(c.at)} · Week {c.week}
                    </div>
                  </button>
                  <a
                    href={c.videoLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[13px] font-medium text-foreground transition-colors hover:border-foreground"
                  >
                    <Video className="h-[18px] w-[18px]" strokeWidth={1.75} />
                    Join
                  </a>
                </div>
                <div className="mt-3 space-y-1 text-[13px] text-muted-foreground">
                  {c.prep.lastCheckin && (
                    <div>
                      Check-in Week {c.prep.lastCheckin.week}: {c.prep.lastCheckin.rating}/5
                    </div>
                  )}
                  {c.prep.stuckOn && <div>Stuck on: {c.prep.stuckOn}</div>}
                  {c.prep.lastNote && (
                    <div>
                      Last note: {c.prep.lastNote.outcome} · {c.prep.lastNote.firstLine}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : today.nextCall ? (
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[15px] font-medium text-foreground">No calls today</div>
              <div className="text-[13px] tabular-nums text-muted-foreground">
                Next call: {formatCallTime(today.nextCall.at)} with {today.nextCall.studentName}
              </div>
            </div>
            <button
              onClick={() => openStudent(today.nextCall!.studentId)}
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-foreground transition-colors hover:opacity-70"
            >
              Open
              <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        ) : (
          <Empty text="No calls scheduled." />
        )}
      </Panel>

      {/* A4. Notes to log */}
      {today.overdueNotes.length > 0 && (
        <Panel title="Notes to log" subtitle="Calls that have passed without a session note">
          <div className="divide-y divide-border">
            {today.overdueNotes.map((n) => (
              <div
                key={`${n.studentId}-${n.week}`}
                className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
              >
                <div>
                  <div className="text-[15px] font-semibold text-foreground">{n.studentName}</div>
                  <div className="text-[13px] tabular-nums text-muted-foreground">
                    Week {n.week} · {formatCallTime(n.at)}
                  </div>
                </div>
                <button
                  onClick={() => openStudent(n.studentId)}
                  className="inline-flex items-center gap-1.5 text-[13px] font-medium text-foreground transition-colors hover:opacity-70"
                >
                  Log outcome
                  <ArrowRight className="h-[16px] w-[16px]" strokeWidth={1.75} />
                </button>
              </div>
            ))}
          </div>
        </Panel>
      )}

      {/* A5. Roster */}
      <Panel title="Your roster" action={<SortToggle sortBy={sortBy} setSortBy={setSortBy} />}>
        {sortedRoster.length === 0 ? (
          <Empty text="No students assigned to you yet." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th className="py-2 pr-3 font-medium">Student</th>
                  <th className="py-2 pr-3 font-medium">Week</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 pr-3 font-medium">Health</th>
                  <th className="py-2 pr-3 font-medium">Last activity</th>
                </tr>
              </thead>
              <tbody>
                {sortedRoster.map((s) => (
                  <tr
                    key={s.id}
                    onClick={() => openStudent(s.id)}
                    className={cn(
                      "cursor-pointer border-b border-border/60 transition-colors hover:bg-secondary/40",
                      s.programStatus === "paused" && "opacity-50",
                    )}
                  >
                    <td className="py-3 pr-3 font-medium text-foreground">{s.name}</td>
                    <td className="py-3 pr-3 tabular-nums text-muted-foreground">
                      {s.currentWeek} / {TOTAL_WEEKS}
                    </td>
                    <td className="py-3 pr-3">
                      {s.programStatus === "paused" ? (
                        <span className="text-[13px] text-muted-foreground">
                          Paused until{" "}
                          {s.pausedUntil
                            ? new Date(s.pausedUntil).toLocaleDateString(undefined, {
                                month: "short",
                                day: "numeric",
                              })
                            : "later"}
                        </span>
                      ) : (
                        <WeekStatusBadge status={s.weekStatus} />
                      )}
                    </td>
                    <td className="py-3 pr-3">
                      <HealthBadge status={s.healthStatus} size="sm" />
                    </td>
                    <td className="py-3 pr-3 tabular-nums text-muted-foreground">
                      {daysSince(s.lastActivityDate)}d ago
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}

/* ---------- helpers ---------- */

function formatCallTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

function DueBadge({ due }: { due: { label: string; state: "normal" | "urgent" | "overdue" } }) {
  return (
    <span
      className={cn(
        "flex-none text-[13px] font-medium tabular-nums",
        due.state === "overdue" && "font-semibold text-[#B3261E]",
        due.state === "urgent" && "font-semibold text-foreground",
        due.state === "normal" && "text-muted-foreground",
      )}
    >
      {due.label}
    </span>
  );
}

/* ---------- shared bits ---------- */

function Panel({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
            {title}
          </h2>
          {subtitle && <p className="text-[13px] text-muted-foreground">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

function SortToggle({
  sortBy,
  setSortBy,
}: {
  sortBy: "week" | "health";
  setSortBy: (s: "week" | "health") => void;
}) {
  return (
    <div className="flex items-center gap-1 rounded-[6px] border border-border p-1">
      <button
        onClick={() => setSortBy("week")}
        className={cn(
          "rounded-[4px] px-2.5 py-1 text-[12px] font-medium transition-colors",
          sortBy === "week"
            ? "bg-secondary text-foreground"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        By week
      </button>
      <button
        onClick={() => setSortBy("health")}
        className={cn(
          "rounded-[4px] px-2.5 py-1 text-[12px] font-medium transition-colors",
          sortBy === "health"
            ? "bg-secondary text-foreground"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        By health
      </button>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="py-6 text-center text-sm text-muted-foreground">{text}</div>;
}
