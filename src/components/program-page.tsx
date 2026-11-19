import { Link } from "@tanstack/react-router";
import { Lock, ChevronRight } from "lucide-react";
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

  return (
    <div className="mx-auto w-full max-w-[1120px] px-5 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="font-display text-[28px] font-extrabold leading-tight text-foreground sm:text-[32px]">
          Your 12-week program
        </h1>
        <p className="mt-1.5 text-[15px] text-muted-foreground">
          Each week opens its lesson, materials, and homework. Complete a week to unlock the next.
        </p>
      </div>

      <div className="rounded-[14px] border border-border bg-card">
        {Array.from({ length: TOTAL_WEEKS }, (_, i) => i + 1).map((week, idx, arr) => {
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
            <WeekRow
              key={week}
              week={week}
              title={content.title}
              locked={locked}
              isCurrent={isCurrent}
              complete={complete}
              submitted={submitted}
              last={idx === arr.length - 1}
            />
          );
        })}
      </div>
    </div>
  );
}

function WeekRow({
  week,
  title,
  locked,
  isCurrent,
  complete,
  submitted,
  last,
}: {
  week: number;
  title: string;
  locked: boolean;
  isCurrent: boolean;
  complete: boolean;
  submitted: boolean;
  last: boolean;
}) {
  const status = locked
    ? { dot: "locked", label: "Locked" }
    : complete
      ? { dot: "complete", label: "Complete" }
      : submitted
        ? { dot: "current", label: "Submitted" }
        : { dot: "current", label: "In progress" };

  return (
    <Link
      to="/portal/week/$week"
      params={{ week: String(week) }}
      className={cn(
        "flex items-center gap-4 px-5 py-3.5 transition-colors",
        !last && "border-b border-border",
        isCurrent && "bg-secondary/40",
        locked ? "cursor-not-allowed" : "hover:bg-secondary/30",
      )}
      onClick={(e) => {
        if (locked) e.preventDefault();
      }}
    >
      <span className="w-8 shrink-0 text-[15px] font-medium tabular-nums text-muted-foreground">
        {String(week).padStart(2, "0")}
      </span>
      <span
        className={cn(
          "flex-1 text-[15px] font-medium",
          locked ? "text-muted-foreground" : "text-foreground",
          isCurrent && !locked && "font-semibold",
        )}
      >
        {title}
      </span>
      <span className="flex items-center gap-2 text-[13px]">
        {status.dot === "locked" && (
          <>
            <Lock className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
            <span className="text-muted-foreground">{status.label}</span>
          </>
        )}
        {status.dot === "complete" && (
          <>
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: "var(--primary)" }} />
            <span className="text-muted-foreground">{status.label}</span>
          </>
        )}
        {status.dot === "current" && (
          <>
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: "var(--signal)" }} />
            <span className="font-semibold text-foreground">{status.label}</span>
          </>
        )}
      </span>
      {!locked && <ChevronRight className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />}
    </Link>
  );
}
