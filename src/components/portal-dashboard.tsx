import { Link } from "@tanstack/react-router";
import {
  Lock,
  CheckCircle2,
  CalendarPlus,
  FileText,
  MessageCircle,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { getWeekContent, TOTAL_WEEKS } from "@/lib/program-data";
import { programPct, weekLocked } from "@/lib/metrics";
import { WeekStatusBadge } from "@/components/status";
import { cn } from "@/lib/utils";
import type { Student, WeekStatus } from "@/lib/types";

export function PortalDashboard({ studentId }: { studentId: string }) {
  const { getStudent, state } = useStore();
  const student = getStudent(studentId);

  if (!student) {
    return <div className="text-muted-foreground">Student not found.</div>;
  }

  const coach = state.staff.find((s) => s.id === student.coachId);
  const csm = state.staff.find((s) => s.id === student.csmId);
  const pct = programPct(student);
  const nextStep = computeNextStep(student);

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div className="rounded-2xl border border-border bg-gradient-to-br from-primary/10 via-card to-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm text-muted-foreground">Welcome back,</p>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {student.name}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {student.program} · Week {student.currentWeek} of {TOTAL_WEEKS}
            </p>
          </div>
          <div className="text-right">
            <div className="font-display text-3xl font-semibold text-primary">{pct}%</div>
            <div className="text-xs text-muted-foreground">complete</div>
          </div>
        </div>
        <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-secondary">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Next step */}
      <div className="rounded-2xl border border-primary/30 bg-primary/5 p-5">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <div className="text-xs font-semibold uppercase tracking-wider text-primary">
              Your next step
            </div>
            <p className="mt-1 text-base font-medium text-foreground">{nextStep.text}</p>
            {nextStep.ctaTo && (
              <Link
                to="/portal/week/$week"
                params={{ week: String(student.currentWeek) }}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                {nextStep.ctaLabel}
                <ChevronRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <a
          href="#csm-booking"
          className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
            <CalendarPlus className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-semibold text-foreground">Book a call with your CSM</div>
            <div className="text-xs text-muted-foreground">Support call · always available</div>
          </div>
        </a>
        <a
          href={student.whatsappLink}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success/15 text-success">
            <MessageCircle className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-semibold text-foreground">WhatsApp group</div>
            <div className="text-xs text-muted-foreground">Your private support channel</div>
          </div>
        </a>
      </div>

      {/* Week grid */}
      <div>
        <h2 className="mb-3 font-display text-lg font-semibold text-foreground">
          Your 12-week roadmap
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: TOTAL_WEEKS }, (_, i) => i + 1).map((week) => (
            <WeekCard key={week} week={week} student={student} />
          ))}
        </div>
      </div>

      {/* CSM booking */}
      <div id="csm-booking" className="rounded-2xl border border-border bg-card p-5">
        <h2 className="font-display text-lg font-semibold text-foreground">
          Book a call with your CSM
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {csm?.name} is your Customer Success Manager. This call is always available, independent
          of your weekly progression.
        </p>
        <CsmBookingEmbed studentId={student.id} />
      </div>

      {/* Team */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Your Coach
          </div>
          <div className="mt-1 flex items-center gap-2">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-full text-xs font-semibold text-white"
              style={{ backgroundColor: coach?.color }}
            >
              {coach?.name.slice(0, 1)}
            </div>
            <div>
              <div className="text-sm font-semibold text-foreground">{coach?.name}</div>
              <div className="text-xs text-muted-foreground">{coach?.email}</div>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Your CSM
          </div>
          <div className="mt-1 flex items-center gap-2">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-full text-xs font-semibold text-white"
              style={{ backgroundColor: csm?.color }}
            >
              {csm?.name.slice(0, 1)}
            </div>
            <div>
              <div className="text-sm font-semibold text-foreground">{csm?.name}</div>
              <div className="text-xs text-muted-foreground">{csm?.email}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function WeekCard({ week, student }: { week: number; student: Student }) {
  const content = getWeekContent(week);
  const locked = weekLocked(student, week);
  const isCurrent = week === student.currentWeek;
  const status = weekStatusFor(student, week);

  return (
    <Link
      to="/portal/week/$week"
      params={{ week: String(week) }}
      className={cn(
        "group relative flex flex-col rounded-xl border p-3 transition-all",
        locked
          ? "border-border bg-muted/40 opacity-70"
          : "border-border bg-card hover:border-primary/40 hover:shadow-sm",
        isCurrent && "ring-2 ring-primary/40",
      )}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Week {week}
        </span>
        {locked ? (
          <Lock className="h-3.5 w-3.5 text-muted-foreground" />
        ) : status === "Complete" ? (
          <CheckCircle2 className="h-4 w-4 text-success" />
        ) : (
          <span
            className={cn(
              "h-2.5 w-2.5 rounded-full",
              status === "Ready to Book" && "bg-primary",
              status === "Call Booked" && "bg-accent",
              status === "Homework Open" && "bg-warning",
              status === "Homework Submitted" && "bg-secondary-foreground",
            )}
          />
        )}
      </div>
      <div
        className={cn(
          "mt-1.5 text-sm font-semibold leading-snug",
          locked ? "text-muted-foreground" : "text-foreground",
        )}
      >
        {content.title}
      </div>
      <div className="mt-2">
        {locked ? (
          <span className="text-[11px] text-muted-foreground">Locked</span>
        ) : (
          <WeekStatusBadge status={status} />
        )}
      </div>
    </Link>
  );
}

function weekStatusFor(student: Student, week: number): WeekStatus {
  if (week < student.currentWeek) return "Complete";
  if (week > student.currentWeek) return "Ready to Book";
  return student.weekStatus;
}

function computeNextStep(student: Student): {
  text: string;
  ctaTo?: string;
  ctaLabel?: string;
} {
  const week = student.currentWeek;
  const content = getWeekContent(week);
  switch (student.weekStatus) {
    case "Ready to Book":
      return {
        text: `Book your Week ${week} coaching call to unlock this week's homework.`,
        ctaTo: "week",
        ctaLabel: `Book Week ${week} call`,
      };
    case "Call Booked":
      return {
        text: `Your Week ${week} call is booked. Review the homework brief and prepare.`,
        ctaTo: "week",
        ctaLabel: `Open Week ${week}`,
      };
    case "Homework Open":
      return {
        text: `Submit your Week ${week} homework: "${content.homeworkPrompt}"`,
        ctaTo: "week",
        ctaLabel: `Submit homework`,
      };
    case "Homework Submitted":
      return {
        text: `Week ${week} homework received. Your next session unlocks shortly.`,
      };
    case "Complete":
      return week >= TOTAL_WEEKS
        ? {
            text: "🎉 You've completed the program! Watch for your final survey.",
          }
        : {
            text: `Week ${week} complete. Book your Week ${week + 1} call to continue.`,
            ctaTo: "week",
            ctaLabel: `Book Week ${week + 1}`,
          };
    default:
      return { text: "Continue your journey." };
  }
}

function CsmBookingEmbed({ studentId }: { studentId: string }) {
  const { bookCsmCall, getStudent } = useStore();
  const student = getStudent(studentId);
  const slots = [
    "Tomorrow · 10:00 AM",
    "Tomorrow · 2:00 PM",
    "Friday · 11:00 AM",
    "Friday · 3:30 PM",
  ];
  return (
    <div className="mt-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {slots.map((slot) => (
          <button
            key={slot}
            onClick={() => bookCsmCall(studentId, slot)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-secondary/50"
          >
            {slot}
          </button>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">
        {student
          ? `Routes to ${student.csmId}. In production this embeds your live CSM calendar.`
          : ""}
      </p>
    </div>
  );
}
