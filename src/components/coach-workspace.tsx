import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  ChevronRight,
  Video,
  Clock,
  CalendarClock,
  CheckCircle2,
  MessageSquare,
  Search,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { studentsByCoach, healthCounts, FEEDBACK_TURNAROUND_HOURS } from "@/lib/metrics";
import { coachTodayQueue, coachUpcomingCalls, feedbackDueState, callPrep } from "@/lib/coach-queue";
import { CalendarView, ViewToggle } from "@/components/coach-schedule-calendar";
import { TOTAL_WEEKS } from "@/lib/program-data";
import { daysSince } from "@/lib/demo-store";
import { HealthBadge, WeekStatusBadge } from "@/components/status";
import { cn } from "@/lib/utils";
import type { Student } from "@/lib/types";
import { HealthStrip, WeeksDistribution, FeedbackGauge } from "@/components/coach-infographics";

type TabId = "today" | "schedule" | "review" | "roster";

export function CoachWorkspace({ staffId, headCoach }: { staffId: string; headCoach?: boolean }) {
  const { state } = useStore();
  const navigate = useNavigate();
  const [tab, setTab] = useState<TabId>("today");

  const myStudents = useMemo(
    () => (headCoach ? state.students : studentsByCoach(state.students, staffId)),
    [state.students, staffId, headCoach],
  );
  const openStudent = (id: string) => void navigate({ to: "/ops/student/$id", params: { id } });

  // ---- shared counts for the tab bar ----
  const today = useMemo(() => coachTodayQueue(myStudents), [myStudents]);
  const upcoming = useMemo(() => coachUpcomingCalls(myStudents), [myStudents]);
  const reviewAll = useMemo(() => buildReviewList(myStudents), [myStudents]);

  const tabs: { id: TabId; label: string; count?: number }[] = [
    { id: "today", label: "Today" },
    { id: "schedule", label: "Schedule", count: upcoming.length },
    { id: "review", label: "Review", count: reviewAll.length },
    { id: "roster", label: "Roster" },
  ];

  return (
    <div className="space-y-6">
      {/* Tab bar */}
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
            {t.label}
            {t.count !== undefined && t.count > 0 && (
              <span
                className={cn(
                  "rounded-full px-1.5 text-[12px] tabular-nums",
                  tab === t.id
                    ? "bg-primary/10 text-primary"
                    : "bg-secondary text-muted-foreground",
                )}
              >
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {tab === "today" && (
        <TodayTab students={myStudents} today={today} openStudent={openStudent} />
      )}
      {tab === "schedule" && (
        <ScheduleTab upcoming={upcoming} overdue={today.overdueNotes} openStudent={openStudent} />
      )}
      {tab === "review" && <ReviewTab review={reviewAll} openStudent={openStudent} />}
      {tab === "roster" && <RosterTab students={myStudents} openStudent={openStudent} />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* TAB 1 — Today                                                       */
/* ------------------------------------------------------------------ */

function TodayTab({
  students,
  today,
  openStudent,
}: {
  students: Student[];
  today: ReturnType<typeof coachTodayQueue>;
  openStudent: (id: string) => void;
}) {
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

      {/* Feedback to give */}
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

      {/* Calls today */}
      <Panel title="Calls today">
        {today.calls.length > 0 ? (
          <div className="space-y-3">
            {today.calls.map((c) => (
              <CallCard
                key={`${c.studentId}-${c.week}`}
                studentName={c.studentName}
                week={c.week}
                at={c.at}
                slot={c.slot}
                videoLink={c.videoLink}
                prep={c.prep}
                onClick={() => openStudent(c.studentId)}
              />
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

      {/* Notes to log */}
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
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* TAB 2 — Schedule                                                    */
/* ------------------------------------------------------------------ */

function ScheduleTab({
  upcoming,
  overdue,
  openStudent,
}: {
  upcoming: ReturnType<typeof coachUpcomingCalls>;
  overdue: ReturnType<typeof coachTodayQueue>["overdueNotes"];
  openStudent: (id: string) => void;
}) {
  const [viewMode, setViewMode] = useState<"list" | "calendar">("list");

  // Group upcoming calls by day
  const byDay = useMemo(() => {
    const groups: Record<string, typeof upcoming> = {};
    for (const c of upcoming) {
      const dayKey = new Date(c.at).toLocaleDateString(undefined, {
        weekday: "long",
        month: "short",
        day: "numeric",
      });
      (groups[dayKey] ??= []).push(c);
    }
    return Object.entries(groups);
  }, [upcoming]);

  const renderCallCard = (c: (typeof upcoming)[number]) => (
    <CallCard
      key={`${c.studentId}-${c.week}`}
      studentName={c.studentName}
      week={c.week}
      at={c.at}
      slot={c.slot}
      videoLink={c.videoLink}
      prep={c.prep}
      onClick={() => openStudent(c.studentId)}
    />
  );

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-[28px] font-extrabold leading-tight text-foreground">
            Schedule
          </h1>
          <p className="mt-1 text-[15px] text-muted-foreground">
            {upcoming.length} upcoming coaching {upcoming.length === 1 ? "call" : "calls"}
            {overdue.length > 0 && ` · ${overdue.length} to log`}
          </p>
        </div>
        <ViewToggle viewMode={viewMode} setViewMode={setViewMode} />
      </div>

      {/* Notes to log — also surfaces here since it's a scheduling follow-up */}
      {overdue.length > 0 && (
        <Panel
          title="Notes to log"
          accent="danger"
          subtitle="Calls that have passed without a session note"
        >
          <div className="divide-y divide-border">
            {overdue.map((n) => (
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

      {viewMode === "calendar" ? (
        <CalendarView
          upcoming={upcoming}
          openStudent={openStudent}
          renderCallCard={renderCallCard}
        />
      ) : upcoming.length === 0 ? (
        <Panel title="Upcoming calls">
          <Empty text="No upcoming coaching calls scheduled." />
        </Panel>
      ) : (
        byDay.map(([dayLabel, calls]) => (
          <div key={dayLabel} className="space-y-3">
            <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
              {dayLabel}
            </h2>
            <div className="space-y-3">{calls.map(renderCallCard)}</div>
          </div>
        ))
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* TAB 3 — Review                                                      */
/* ------------------------------------------------------------------ */

export interface ReviewItem {
  studentId: string;
  studentName: string;
  week: number;
  submittedAt: string;
  due: ReturnType<typeof feedbackDueState>;
}

function buildReviewList(students: Student[]): ReviewItem[] {
  const items: ReviewItem[] = [];
  for (const s of students) {
    if (s.programStatus === "paused") continue;
    for (const hw of Object.values(s.homework)) {
      if (hw.reviewStatus === "Submitted" && !hw.coachFeedback) {
        items.push({
          studentId: s.id,
          studentName: s.name,
          week: hw.week,
          submittedAt: hw.submittedAt,
          due: feedbackDueState(hw),
        });
      }
    }
  }
  return items.sort(
    (a, b) => new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime(),
  );
}

function ReviewTab({
  review,
  openStudent,
}: {
  review: ReviewItem[];
  openStudent: (id: string) => void;
}) {
  const overdueCount = review.filter((r) => r.due.state === "overdue").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[28px] font-extrabold leading-tight text-foreground">
          Review
        </h1>
        <p className="mt-1 text-[15px] text-muted-foreground">
          {review.length} submission{review.length === 1 ? "" : "s"} awaiting feedback
          {overdueCount > 0 && (
            <>
              {" · "}
              <span className="font-semibold text-[var(--danger)]">{overdueCount} overdue</span>
            </>
          )}
        </p>
      </div>

      <Panel
        title="Feedback turnaround"
        subtitle={`${FEEDBACK_TURNAROUND_HOURS}h promise — see where your reviews stand`}
      >
        <FeedbackGauge review={review} />
      </Panel>

      <Panel title="Feedback backlog" subtitle="Sorted oldest first — overdue items at the top">
        {review.length === 0 ? (
          <Empty text="All caught up. No submissions awaiting feedback." />
        ) : (
          <div className="divide-y divide-border">
            {review.map((r) => (
              <button
                key={`${r.studentId}-${r.week}`}
                onClick={() => openStudent(r.studentId)}
                className="flex w-full items-center justify-between gap-4 py-3.5 text-left first:pt-0 last:pb-0 transition-colors hover:opacity-70"
              >
                <div className="min-w-0">
                  <div className="text-[15px] font-semibold text-foreground">{r.studentName}</div>
                  <div className="text-[13px] text-muted-foreground">
                    Week {r.week} · {daysSince(r.submittedAt)}d ago
                  </div>
                </div>
                <DueBadge due={r.due} />
              </button>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* TAB 4 — Roster                                                      */
/* ------------------------------------------------------------------ */

function RosterTab({
  students,
  openStudent,
}: {
  students: Student[];
  openStudent: (id: string) => void;
}) {
  const [sortBy, setSortBy] = useState<"week" | "health">("week");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    if (!query.trim()) return students;
    const q = query.trim().toLowerCase();
    return students.filter(
      (s) => s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q),
    );
  }, [students, query]);

  const sortedRoster = useMemo(() => {
    const order: Record<string, number> = { Red: 0, Yellow: 1, Green: 2, Paused: 3 };
    return [...filtered].sort((a, b) => {
      if (a.programStatus === "paused" && b.programStatus !== "paused") return 1;
      if (b.programStatus === "paused" && a.programStatus !== "paused") return -1;
      if (sortBy === "week") return a.currentWeek - b.currentWeek;
      return (order[a.healthStatus] ?? 0) - (order[b.healthStatus] ?? 0);
    });
  }, [filtered, sortBy]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[28px] font-extrabold leading-tight text-foreground">
          Roster
        </h1>
        <p className="mt-1 text-[15px] text-muted-foreground">
          {students.length} {students.length === 1 ? "student" : "students"} assigned to you
        </p>
      </div>

      {/* Search by name */}
      <div className="relative max-w-sm">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          strokeWidth={1.75}
        />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search students by name…"
          className="w-full rounded-[8px] border border-border bg-card py-2.5 pl-9 pr-3 text-[14px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Panel title="Roster health">
          <HealthStrip students={students} />
        </Panel>
        <Panel title="Week distribution" subtitle="Where your students are in the program">
          <WeeksDistribution students={students} />
        </Panel>
      </div>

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

/* ------------------------------------------------------------------ */
/* Shared building blocks                                              */
/* ------------------------------------------------------------------ */

function CallCard({
  studentName,
  week,
  at,
  slot,
  videoLink,
  prep,
  onClick,
}: {
  studentName: string;
  week: number;
  at: string;
  slot: string;
  videoLink: string;
  prep: ReturnType<typeof callPrep>;
  onClick: () => void;
}) {
  return (
    <div className="rounded-[8px] border border-border p-4">
      <div className="flex items-center justify-between">
        <button onClick={onClick} className="text-left">
          <div className="text-[15px] font-semibold text-foreground">{studentName}</div>
          <div className="text-[13px] tabular-nums text-muted-foreground">
            {formatCallTime(at)} · Week {week}
          </div>
        </button>
        {videoLink ? (
          <a
            href={videoLink}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[13px] font-medium text-foreground transition-colors hover:border-foreground"
          >
            <Video className="h-[18px] w-[18px]" strokeWidth={1.75} />
            Join
          </a>
        ) : (
          <span className="text-[12px] text-muted-foreground">Link in calendar invite</span>
        )}
      </div>
      <div className="mt-3 space-y-1 text-[13px] text-muted-foreground">
        {prep.lastCheckin && (
          <div>
            Check-in Week {prep.lastCheckin.week}: {prep.lastCheckin.rating}/5
          </div>
        )}
        {prep.stuckOn && <div>Stuck on: {prep.stuckOn}</div>}
        {prep.lastNote && (
          <div>
            Last note: {prep.lastNote.outcome} · {prep.lastNote.firstLine}
          </div>
        )}
      </div>
    </div>
  );
}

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
        due.state === "overdue" && "font-semibold text-[var(--danger)]",
        due.state === "urgent" && "font-semibold text-foreground",
        due.state === "normal" && "text-muted-foreground",
      )}
    >
      {due.label}
    </span>
  );
}

function Panel({
  title,
  subtitle,
  accent,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  accent?: "danger";
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-[14px] border bg-card p-6",
        accent === "danger" ? "border-[var(--danger)]/30" : "border-border",
      )}
    >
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
