import { Link } from "@tanstack/react-router";
import { Lock, MessageCircle, ChevronRight } from "lucide-react";
import { useStore } from "@/lib/store";
import { getWeekContent, TOTAL_WEEKS } from "@/lib/program-data";
import { weekLocked } from "@/lib/metrics";
import { cn } from "@/lib/utils";
import type { Student } from "@/lib/types";

const initials = (name: string) =>
  name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");

export function PortalDashboard({ studentId }: { studentId: string }) {
  const { getStudent, state, bookCsmCall } = useStore();
  const student = getStudent(studentId);

  if (!student) {
    return <div className="text-muted-foreground">Student not found.</div>;
  }

  const coach = state.staff.find((s) => s.id === student.coachId);
  const csm = state.staff.find((s) => s.id === student.csmId);
  const content = getWeekContent(student.currentWeek);
  const firstName = student.name.split(" ")[0];
  const started = new Date(student.weekStartedDate).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
  const ctaLabel = weekCtaLabel(student);

  return (
    <div className="space-y-12">
      {/* Welcome block — full width, no card */}
      <div>
        <div className="section-label">
          WEEK {student.currentWeek} OF {TOTAL_WEEKS}
        </div>
        <h1 className="mt-2 font-display text-4xl font-medium leading-tight text-foreground sm:text-[40px]">
          Welcome back, {firstName}
        </h1>
        <p className="mt-1 text-[15px] text-muted-foreground">{student.program}</p>

        {/* 12-segment progress track */}
        <div className="mt-6 flex gap-1">
          {Array.from({ length: TOTAL_WEEKS }, (_, i) => i + 1).map((w) => {
            const state =
              w < student.currentWeek ? "done" : w === student.currentWeek ? "current" : "future";
            return (
              <div
                key={w}
                className={cn(
                  "h-1.5 flex-1 rounded-[2px]",
                  state === "done" && "bg-primary",
                  state === "current" && "bg-primary/40",
                  state === "future" && "bg-border",
                )}
              />
            );
          })}
        </div>
        <p className="mt-3 text-sm tabular-nums text-muted-foreground">
          {student.weeksCompleted} of {TOTAL_WEEKS} weeks complete
        </p>
      </div>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.86fr_1fr]">
        {/* ---------- LEFT COLUMN ---------- */}
        <div className="space-y-6">
          {/* THIS WEEK — the most prominent element */}
          <div className="rounded-lg border border-border border-l-[3px] border-l-primary bg-card p-6">
            <div className="section-label">THIS WEEK</div>
            <h2 className="mt-2 font-display text-2xl font-medium text-foreground">
              Week {student.currentWeek} · {content.title}
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-foreground">
              {content.homeworkPrompt}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">Started {started}</p>
            <Link
              to="/portal/week/$week"
              params={{ week: String(student.currentWeek) }}
              className="btn-primary mt-6"
            >
              {ctaLabel}
            </Link>
          </div>

          {/* ROADMAP — compact list */}
          <div className="rounded-lg border border-border bg-card p-6">
            <div className="section-label">ROADMAP</div>
            <div className="mt-4 -mx-6">
              {Array.from({ length: TOTAL_WEEKS }, (_, i) => i + 1).map((week, i) => (
                <RoadmapRow key={week} week={week} student={student} first={i === 0} />
              ))}
            </div>
          </div>
        </div>

        {/* ---------- RIGHT COLUMN ---------- */}
        <div className="space-y-6">
          <div className="section-label">YOUR SUPPORT</div>

          {/* Coach */}
          <div className="rounded-lg border border-border bg-card p-6">
            <div className="flex items-center gap-3">
              <div
                className="portal-avatar flex h-10 w-10 items-center justify-center rounded-full text-sm font-medium"
                aria-hidden
              >
                {coach ? initials(coach.name) : "—"}
              </div>
              <div>
                <div className="text-[15px] font-medium text-foreground">{coach?.name}</div>
                <div className="text-sm text-muted-foreground">Coach</div>
              </div>
            </div>
            {coach?.email && (
              <a
                href={`mailto:${coach.email}`}
                className="mt-3 inline-block text-sm text-muted-foreground underline-offset-2 transition-colors hover:text-foreground hover:underline"
              >
                {coach.email}
              </a>
            )}
          </div>

          {/* CSM */}
          <div className="rounded-lg border border-border bg-card p-6">
            <div className="flex items-center gap-3">
              <div
                className="portal-avatar flex h-10 w-10 items-center justify-center rounded-full text-sm font-medium"
                aria-hidden
              >
                {csm ? initials(csm.name) : "—"}
              </div>
              <div>
                <div className="text-[15px] font-medium text-foreground">{csm?.name}</div>
                <div className="text-sm text-muted-foreground">Customer Success Manager</div>
              </div>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              This call is always available, independent of your weekly progression.
            </p>
            <div className="mt-4 space-y-2">
              {CSM_SLOTS.map((slot) => (
                <button
                  key={slot}
                  onClick={() => bookCsmCall(studentId, slot)}
                  className="slot-btn tabular-nums"
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>

          {/* WhatsApp */}
          <a
            href={student.whatsappLink}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-3 rounded-lg border border-border bg-card p-6 transition-colors hover:border-primary"
          >
            <MessageCircle className="h-[18px] w-[18px] text-muted-foreground" strokeWidth={1.5} />
            <div className="flex-1">
              <div className="text-[15px] font-medium text-foreground">WhatsApp group</div>
              <div className="text-sm text-muted-foreground">Your private support channel</div>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
          </a>
        </div>
      </div>
    </div>
  );
}

const CSM_SLOTS = [
  "Tomorrow · 10:00 AM",
  "Tomorrow · 2:00 PM",
  "Friday · 11:00 AM",
  "Friday · 3:30 PM",
];

function weekCtaLabel(student: Student): string {
  switch (student.weekStatus) {
    case "Ready to Book":
      return "Book your call";
    case "Call Booked":
      return "Open week";
    case "Homework Open":
      return "Submit homework";
    case "Homework Submitted":
      return "Open week";
    case "Complete":
      return "Open week";
    default:
      return "Open week";
  }
}

type RoadmapState = "complete" | "current" | "ready" | "locked";

function roadmapState(student: Student, week: number): RoadmapState {
  if (week < student.currentWeek) return "complete";
  if (week === student.currentWeek) return "current";
  if (weekLocked(student, week)) return "locked";
  return "ready";
}

function RoadmapRow({ week, student, first }: { week: number; student: Student; first: boolean }) {
  const content = getWeekContent(week);
  const state = roadmapState(student, week);
  const isCurrent = state === "current";
  const isLocked = state === "locked";

  return (
    <Link
      to="/portal/week/$week"
      params={{ week: String(week) }}
      className={cn(
        "flex items-center justify-between px-6 py-3.5 transition-colors",
        !first && "border-t border-border",
        isCurrent && "bg-background",
        !isLocked && "hover:bg-background",
      )}
    >
      <div className="flex min-w-0 items-center gap-4">
        <span className="w-8 shrink-0 text-sm tabular-nums text-muted-foreground">
          {String(week).padStart(2, "0")}
        </span>
        <span
          className={cn(
            "truncate text-[15px]",
            isCurrent
              ? "font-semibold text-foreground"
              : isLocked
                ? "text-locked"
                : "text-foreground",
          )}
        >
          {content.title}
        </span>
      </div>
      <StatusIndicator state={state} />
    </Link>
  );
}

function StatusIndicator({ state }: { state: RoadmapState }) {
  if (state === "complete") {
    return (
      <span className="flex shrink-0 items-center gap-2 text-sm text-muted-foreground">
        <span className="h-1.5 w-1.5 rounded-full bg-primary" />
        Complete
      </span>
    );
  }
  if (state === "current") {
    return (
      <span className="flex shrink-0 items-center gap-2 text-sm font-medium text-primary">
        <span className="h-1.5 w-1.5 rounded-full bg-primary" />
        In progress
      </span>
    );
  }
  if (state === "ready") {
    return (
      <span className="flex shrink-0 items-center gap-2 text-sm text-muted-foreground">
        <span className="h-1.5 w-1.5 rounded-full bg-primary" />
        Ready to book
      </span>
    );
  }
  return (
    <span className="flex shrink-0 items-center gap-2 text-sm text-locked">
      <Lock className="h-3.5 w-3.5" strokeWidth={1.5} />
      Locked
    </span>
  );
}
