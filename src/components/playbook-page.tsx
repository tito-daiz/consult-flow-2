import { Link } from "@tanstack/react-router";
import { ArrowLeft, Download, BookOpen } from "lucide-react";
import { useStore } from "@/lib/store";
import { getWeekContent, TOTAL_WEEKS } from "@/lib/program-data";
import { weekLocked } from "@/lib/metrics";
import { cn } from "@/lib/utils";
import type { HomeworkSubmission } from "@/lib/types";

export function PlaybookPage({ studentId }: { studentId: string }) {
  const { getStudent, state } = useStore();
  const student = getStudent(studentId);
  if (!student) return <div className="text-muted-foreground">Student not found.</div>;

  const coach = state.staff.find((s) => s.id === student.coachId);
  const coachFirst = coach?.name.split(" ")[0] ?? "your coach";

  // Compile all completed weeks (weeks with a homework submission)
  const completedWeeks = Array.from({ length: TOTAL_WEEKS }, (_, i) => i + 1)
    .map((w) => student.homework[w])
    .filter((hw): hw is HomeworkSubmission => !!hw)
    .map((hw) => ({
      week: hw.week,
      content: getWeekContent(hw.week),
      hw,
    }));

  return (
    <div className="mx-auto w-full max-w-[820px] space-y-6 px-5 py-8 sm:px-6">
      <Link
        to="/portal/program"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
        Back to program
      </Link>

      {/* Playbook header */}
      <div className="rounded-[14px] border border-border bg-card p-6">
        <div className="section-label">YOUR PLAYBOOK</div>
        <h1 className="mt-2 font-display text-[24px] font-extrabold leading-tight text-foreground sm:text-[28px]">
          Your 12-week playbook
        </h1>
        <p className="mt-2 max-w-xl text-[15px] text-muted-foreground">
          Everything you've written and every piece of feedback from {coachFirst}, collected in one
          place. This is your record of the work you've done.
        </p>
        <div className="mt-4 flex items-center gap-3">
          <span className="text-[14px] font-medium text-foreground">
            {student.weeksCompleted} of {TOTAL_WEEKS} weeks complete
          </span>
          <span className="h-1 w-1 rounded-full bg-border" />
          <span className="text-[14px] text-muted-foreground">
            {student.goal ? `Goal: ${student.goal}` : "No goal set"}
          </span>
        </div>
      </div>

      {completedWeeks.length === 0 ? (
        <div className="rounded-[14px] border border-border bg-card p-12 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-muted-foreground" strokeWidth={1.5} />
          <h2 className="mt-4 font-display text-xl font-extrabold text-foreground">
            No homework yet
          </h2>
          <p className="mt-2 text-[15px] text-muted-foreground">
            Your playbook fills in as you submit homework each week. Start with your current week.
          </p>
          <Link
            to="/portal/week/$week"
            params={{ week: String(student.currentWeek) }}
            className="btn-primary mt-6"
          >
            Go to Week {student.currentWeek}
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {completedWeeks.map(({ week, content, hw }) => (
            <PlaybookWeek
              key={week}
              week={week}
              content={content}
              hw={hw}
              coachFirst={coachFirst}
            />
          ))}

          {/* Print / save hint */}
          <div className="flex items-center gap-2 rounded-[14px] border border-border bg-card px-5 py-4">
            <Download className="h-[18px] w-[18px] text-muted-foreground" strokeWidth={1.75} />
            <p className="text-[14px] text-muted-foreground">
              Tip: use your browser's print function (Ctrl+P or Cmd+P) to save this as a PDF.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function PlaybookWeek({
  week,
  content,
  hw,
  coachFirst,
}: {
  week: number;
  content: ReturnType<typeof getWeekContent>;
  hw: HomeworkSubmission;
  coachFirst: string;
}) {
  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      {/* Week header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="section-label">WEEK {String(week).padStart(2, "0")}</div>
          <h2 className="mt-1 font-display text-[18px] font-bold leading-tight text-foreground">
            {content.title}
          </h2>
        </div>
        <span className="shrink-0 rounded-[6px] border border-border bg-background px-2.5 py-1 text-[12px] font-medium tabular-nums text-muted-foreground">
          {hw.submittedAt
            ? new Date(hw.submittedAt).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
              })
            : ""}
        </span>
      </div>

      <div className="mt-4 space-y-4">
        {/* Homework answer */}
        <div>
          <div className="section-label">YOUR HOMEWORK</div>
          <p className="mt-2 text-[15px] leading-relaxed text-foreground">{hw.written}</p>
          {hw.link && (
            <a
              href={hw.link}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-flex items-center gap-1.5 text-[14px] text-foreground underline underline-offset-2 hover:text-muted-foreground"
            >
              Attached link
            </a>
          )}
          {hw.fileName && (
            <p className="mt-2 text-[14px] text-muted-foreground">File: {hw.fileName}</p>
          )}
        </div>

        {/* Stuck on */}
        {hw.stuckOn && (
          <div>
            <div className="section-label">WHAT YOU WERE STUCK ON</div>
            <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{hw.stuckOn}</p>
          </div>
        )}

        {/* Weekly reflection */}
        {hw.weeklyReflection && (
          <div>
            <div className="section-label">YOUR REFLECTION</div>
            <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
              {hw.weeklyReflection}
            </p>
          </div>
        )}

        {/* Coach feedback */}
        {hw.coachFeedback && (
          <div className="rounded-[8px] border border-border bg-background p-4">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: "var(--signal)" }} />
              <span className="text-[13px] font-semibold text-foreground">
                Feedback from {coachFirst}
              </span>
            </div>
            <p className="mt-3 text-[15px] leading-relaxed text-foreground">{hw.coachFeedback}</p>
          </div>
        )}
      </div>
    </div>
  );
}
