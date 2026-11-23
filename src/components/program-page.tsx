import { Link } from "@tanstack/react-router";
import { Lock, ChevronRight, Flag } from "lucide-react";
import { useStore } from "@/lib/store";
import { getWeekContent, TOTAL_WEEKS } from "@/lib/program-data";
import { weekLocked } from "@/lib/metrics";
import { cn } from "@/lib/utils";
import type { Student } from "@/lib/types";

export function ProgramPage({ studentId }: { studentId: string }) {
  const { getStudent } = useStore();
  const student = getStudent(studentId);
  if (!student) {
    return <div className="text-muted-foreground">Student not found.</div>;
  }

  const weeks = Array.from({ length: TOTAL_WEEKS }, (_, i) => i + 1);

  return (
    <div className="mx-auto w-full max-w-[760px] px-5 py-8 sm:px-6">
      <div className="mb-8">
        <h1 className="font-display text-[28px] font-extrabold leading-tight text-foreground sm:text-[32px]">
          Your 12-week program
        </h1>
        <p className="mt-1.5 text-[15px] text-muted-foreground">
          Each week opens its lesson, materials, and homework. Complete a week to unlock the next.
        </p>
      </div>

      <ol className="relative">
        {/* connecting line */}
        <span className="absolute bottom-6 left-[15px] top-6 w-px bg-border" aria-hidden />
        {weeks.map((week) => {
          const content = getWeekContent(week);
          const locked = weekLocked(student, week);
          const isCurrent = week === student.currentWeek;
          const submitted = !!student.homework[week];
          const complete =
            week < student.currentWeek ||
            (week === student.currentWeek &&
              submitted &&
              student.weekStatus !== "Homework Open" &&
              student.weekStatus !== "Call Booked" &&
              student.weekStatus !== "Ready to Book");

          return (
            <TimelineStep
              key={week}
              week={week}
              title={content.title}
              goal={content.goal}
              locked={locked}
              isCurrent={isCurrent}
              complete={complete}
              submitted={submitted}
            />
          );
        })}
      </ol>
    </div>
  );
}

function TimelineStep({
  week,
  title,
  goal,
  locked,
  isCurrent,
  complete,
  submitted,
}: {
  week: number;
  title: string;
  goal: string;
  locked: boolean;
  isCurrent: boolean;
  complete: boolean;
  submitted: boolean;
}) {
  // Node on the line: filled ink (complete), signal ring (current), hollow (locked/locked)
  const node = locked
    ? "hollow"
    : complete
      ? "filled"
      : isCurrent
        ? "current"
        : submitted
          ? "filled"
          : "current";

  const statusLabel = locked
    ? "Locked"
    : complete
      ? "Complete"
      : submitted
        ? "Submitted"
        : isCurrent
          ? "In progress"
          : "In progress";

  return (
    <li className="relative pl-12 pb-5 last:pb-0">
      {/* node */}
      <span
        className={cn(
          "absolute left-0 top-1 flex h-8 w-8 items-center justify-center rounded-full border bg-card",
          node === "filled" && "border-foreground",
          node === "current" && "border-foreground node-pulse",
          node === "hollow" && "border-border",
        )}
        aria-hidden
      >
        {node === "filled" && (
          <Flag
            className="h-4 w-4"
            fill="currentColor"
            strokeWidth={1.5}
            style={{ color: "var(--foreground)" }}
          />
        )}
        {node === "current" && (
          <Flag
            className="h-4 w-4"
            fill="currentColor"
            strokeWidth={1.5}
            style={{ color: "var(--signal)" }}
          />
        )}
        {node === "hollow" && (
          <Lock className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
        )}
      </span>

      <Link
        to="/portal/week/$week"
        params={{ week: String(week) }}
        className={cn(
          "block rounded-[14px] border bg-card px-5 py-4 transition-colors",
          isCurrent ? "border-foreground" : "border-border",
          locked ? "cursor-not-allowed opacity-90" : "hover:border-foreground/40",
        )}
        onClick={(e) => {
          if (locked) e.preventDefault();
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-medium tabular-nums text-muted-foreground">
                Week {week}
              </span>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 text-[13px]",
                  locked ? "text-muted-foreground" : "text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    complete && "bg-foreground",
                    isCurrent && !complete && "",
                  )}
                  style={isCurrent && !complete ? { backgroundColor: "var(--signal)" } : undefined}
                  aria-hidden
                />
                {statusLabel}
              </span>
            </div>
            <h2
              className={cn(
                "mt-1 font-display text-[18px] font-bold leading-snug",
                locked ? "text-muted-foreground" : "text-foreground",
              )}
            >
              {title}
            </h2>
            <p
              className={cn(
                "mt-1 text-[14px] leading-relaxed",
                locked ? "text-muted-foreground/80" : "text-muted-foreground",
              )}
            >
              {goal}
            </p>
          </div>
          {!locked && (
            <ChevronRight
              className="mt-1 h-4 w-4 shrink-0 text-muted-foreground"
              strokeWidth={1.75}
            />
          )}
        </div>
      </Link>
    </li>
  );
}
