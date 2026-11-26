import { Link } from "@tanstack/react-router";
import { Lock, ChevronRight, Flag, ArrowRight } from "lucide-react";
import { useStore } from "@/lib/store";
import { getWeekContentFor, totalWeeksFor } from "@/lib/program-data";
import { weekLocked } from "@/lib/metrics";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { Student } from "@/lib/types";

export function ProgramPage({ studentId }: { studentId: string }) {
  const { getStudent } = useStore();
  const { t } = useI18n();
  const student = getStudent(studentId);
  if (!student) {
    return <div className="text-muted-foreground">{t("common.notFound")}</div>;
  }

  const totalWeeks = totalWeeksFor(student.programKey);
  const weeks = Array.from({ length: totalWeeks }, (_, i) => i + 1);
  const doneCount = weeks.filter((w) => w < student.currentWeek).length;

  return (
    <div className="mx-auto w-full max-w-[760px] px-5 py-8 sm:px-6">
      <div className="mb-8">
        <h1 className="font-display text-[28px] font-extrabold leading-tight text-foreground sm:text-[32px]">
          {t("program.title")}
        </h1>
        <p className="mt-1.5 text-[15px] text-muted-foreground">
          {doneCount} {doneCount === 1 ? t("program.weekPlanted") : t("program.weeksPlanted")} ·{" "}
          {t("program.standingOn")} {student.currentWeek} · {totalWeeks - doneCount}{" "}
          {t("program.toGo")}
        </p>
      </div>

      <ol className="relative">
        {/* connecting line */}
        <span className="absolute bottom-6 left-[15px] top-6 w-px bg-border" aria-hidden />
        {weeks.map((week) => {
          const content = getWeekContentFor(week, student.programKey);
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
              student={student}
              t={t}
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
  student,
  t,
}: {
  week: number;
  title: string;
  goal: string;
  locked: boolean;
  isCurrent: boolean;
  complete: boolean;
  submitted: boolean;
  student: Student;
  t: (key: string, fallback?: string) => string;
}) {
  const node = locked ? "hollow" : complete ? "filled" : "current";

  const statusLabel = locked
    ? t("program.status.locked")
    : complete
      ? t("program.status.complete")
      : submitted
        ? t("program.status.submitted")
        : isCurrent
          ? t("program.status.here")
          : t("program.status.upNext");

  const sub = student.homework[week];

  return (
    <li className={cn("relative pl-12", isCurrent ? "py-2" : "pb-3")}>
      {/* node */}
      <span
        className={cn(
          "absolute left-0 flex items-center justify-center rounded-full border bg-card",
          isCurrent ? "top-1/2 h-9 w-9 -translate-y-1/2" : "top-2 h-8 w-8",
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
            className={isCurrent ? "h-5 w-5" : "h-4 w-4"}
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
          "block rounded-[14px] border bg-card transition-colors",
          isCurrent ? "border-foreground px-5 py-5 card-shadow" : "border-border px-5 py-3.5",
          !isCurrent && !locked && "hover:border-foreground/40",
          locked && "cursor-not-allowed opacity-80",
        )}
        style={
          isCurrent
            ? { backgroundColor: "color-mix(in oklab, var(--signal) 8%, var(--card))" }
            : undefined
        }
        onClick={(e) => {
          if (locked) e.preventDefault();
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "font-medium tabular-nums text-muted-foreground",
                  isCurrent ? "text-[14px]" : "text-[13px]",
                )}
              >
                {t("common.week")} {week}
              </span>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 text-[13px]",
                  isCurrent ? "font-semibold text-foreground" : "text-muted-foreground",
                )}
              >
                <span
                  className={cn("h-1.5 w-1.5 rounded-full", complete && "bg-foreground")}
                  style={isCurrent && !complete ? { backgroundColor: "var(--signal)" } : undefined}
                  aria-hidden
                />
                {statusLabel}
              </span>
            </div>
            <h2
              className={cn(
                "font-display font-bold leading-snug",
                isCurrent ? "mt-1.5 text-[22px]" : "mt-1 text-[17px]",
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

            {/* Current week: the one big call-to-action */}
            {isCurrent && !locked && (
              <span className="btn-primary mt-4 inline-flex items-center gap-2 px-4 py-2.5 text-[14px]">
                {t("program.continueWeek")} {week}
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </span>
            )}

            {/* Completed weeks: compact progress dots */}
            {complete && sub && (
              <div className="mt-2 flex items-center gap-3 text-[12px] text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-foreground" aria-hidden />
                  {t("program.homework")}
                </span>
                {sub.coachFeedback && (
                  <span className="inline-flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-foreground" aria-hidden />
                    {t("program.feedback")}
                  </span>
                )}
              </div>
            )}
          </div>
          {!locked && !isCurrent && (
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
