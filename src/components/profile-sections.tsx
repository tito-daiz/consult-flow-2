import { useStore } from "@/lib/store";
import { getWeekContent, TOTAL_WEEKS } from "@/lib/program-data";
import { daysSince } from "@/lib/demo-store";
import { HealthBadge, WeekStatusBadge } from "@/components/status";
import { callPrep } from "@/lib/coach-queue";
import type { Student, Staff } from "@/lib/types";

export function ProfileHeader({ student }: { student: Student }) {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <HealthBadge status={student.healthStatus} reason={student.healthReason} size="sm" />
        <span className="text-[13px] text-muted-foreground">
          Week {student.currentWeek} of {TOTAL_WEEKS} · {student.weekStatus}
        </span>
      </div>
      <h1 className="mt-1.5 font-display text-[28px] font-extrabold leading-tight text-foreground">
        {student.name}
      </h1>
      <SpecialStates student={student} />
    </div>
  );
}

export function SpecialStates({ student, csm }: { student: Student; csm?: Staff | undefined }) {
  const csmFirst = csm?.name.split(" ")[0] ?? "CSM";
  const isPaused = student.programStatus === "paused" || student.programStatus === "paused_payment";
  return (
    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
      {isPaused && student.pausedUntil && (
        <StateDot
          label={`${student.programStatus === "paused_payment" ? "Paused (payment)" : "Paused"} until ${new Date(
            student.pausedUntil,
          ).toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
          })}`}
        />
      )}
      {student.timeRequest && !student.timeRequest.resolvedAt && (
        <StateDot
          label={`Requested another time: ${student.timeRequest.preferredTimes}. ${csmFirst} is arranging it.`}
        />
      )}
      {student.manualUnlock && (
        <StateDot label={`Homework unlocked by ${csmFirst}: ${student.manualUnlock.reason}`} />
      )}
    </div>
  );
}

function StateDot({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-[13px] text-muted-foreground">
      <span
        className="h-2 w-2 rounded-full border-2"
        style={{ borderColor: "var(--muted-foreground)" }}
        aria-hidden
      />
      {label}
    </span>
  );
}

export function GoalBlock({ student }: { student: Student }) {
  if (!student.goal) return null;
  return (
    <div className="rounded-[8px] border border-border bg-card p-4">
      <div className="section-label">Their goal</div>
      <p className="mt-1.5 text-[15px] leading-relaxed text-foreground">{student.goal}</p>
    </div>
  );
}

export function CallPrepBlock({ student }: { student: Student }) {
  const prep = callPrep(student);
  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
        Call prep
      </h2>
      <div className="mt-4 space-y-3 text-[14px]">
        <PrepRow
          label="Last check-in"
          value={
            prep.lastCheckin
              ? `Week ${prep.lastCheckin.week}: ${prep.lastCheckin.rating}/5`
              : "No check-in"
          }
        />
        <PrepRow label="Stuck on" value={prep.stuckOn ?? "Nothing flagged"} />
        <PrepRow
          label="Last feedback"
          value={
            prep.lastFeedback
              ? `Week ${prep.lastFeedback.week} · ${
                  prep.lastFeedback.read
                    ? `Read ${daysSince(prep.lastFeedback.at)}d ago`
                    : "Not yet opened"
                }`
              : "No feedback yet"
          }
        />
        <PrepRow
          label="Last session note"
          value={
            prep.lastNote
              ? `${prep.lastNote.outcome} · ${prep.lastNote.progress} — ${prep.lastNote.firstLine}`
              : "No notes yet"
          }
        />
        <PrepRow label="Days on current week" value={`${prep.daysOnWeek}d`} />
      </div>
    </div>
  );
}

function PrepRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-3">
      <span className="w-40 flex-none text-[13px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
        {label}
      </span>
      <span className="text-foreground">{value}</span>
    </div>
  );
}

export function ThisWeekBlock({ student }: { student: Student }) {
  const weekContent = getWeekContent(student.currentWeek);
  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="section-label">This week</div>
      <h2 className="mt-1 font-display text-[18px] font-bold leading-tight text-foreground">
        Week {weekContent.week} · {weekContent.title}
      </h2>
      <p className="mt-1 text-[14px] text-muted-foreground">{weekContent.goal}</p>
      <div className="mt-3">
        <WeekStatusBadge status={student.weekStatus} />
      </div>
    </div>
  );
}
