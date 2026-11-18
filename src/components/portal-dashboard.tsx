import { Link } from "@tanstack/react-router";
import { Lock, MessageCircle, ChevronRight, Calendar, ArrowRight, Video } from "lucide-react";
import { useStore } from "@/lib/store";
import { getWeekContent, TOTAL_WEEKS, PROGRAM_NAME } from "@/lib/program-data";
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
    <div className="portal">
      {/* ---------- LIME WELCOME BAND ---------- */}
      <section className="lime-band">
        <div className="mx-auto w-full max-w-[1120px] px-5 pb-12 pt-14 sm:px-6 sm:pb-12 sm:pt-14">
          <div className="section-label" style={{ color: "var(--ink-muted)" }}>
            WEEK {student.currentWeek} OF {TOTAL_WEEKS}
          </div>
          <h1 className="mt-2 font-display text-[32px] font-extrabold leading-[1.05] text-foreground sm:text-[44px]">
            Welcome back, {firstName}
          </h1>

          {/* 12-segment progress track */}
          <div className="mt-6 flex gap-1">
            {Array.from({ length: TOTAL_WEEKS }, (_, i) => i + 1).map((w) => {
              const st =
                w < student.currentWeek ? "done" : w === student.currentWeek ? "current" : "future";
              return (
                <div
                  key={w}
                  className={cn(
                    "h-2 flex-1 rounded-[2px]",
                    st === "done" && "bg-foreground",
                    st === "current" && "bg-card ring-2 ring-foreground",
                    st === "future" && "bg-foreground/15",
                  )}
                />
              );
            })}
          </div>
          <p className="mt-3 text-sm tabular-nums" style={{ color: "var(--ink-muted)" }}>
            {student.weeksCompleted} of {TOTAL_WEEKS} weeks complete
          </p>
        </div>
      </section>

      {/* ---------- MAIN AREA ---------- */}
      <div className="mx-auto w-full max-w-[1120px] px-5 py-8 sm:px-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.86fr_1fr]">
          {/* ---------- LEFT COLUMN ---------- */}
          <div className="space-y-12">
            {/* THIS WEEK */}
            <div className="card-shadow rounded-[14px] border border-border bg-card p-6">
              <div className="section-label">THIS WEEK</div>
              <div className="card-ink mt-3 inline-block rounded-lg px-4 pb-2.5 pt-1.5">
                <span className="font-display text-[22px] font-extrabold leading-tight sm:text-[28px]">
                  Week {student.currentWeek} · {content.title}
                </span>
              </div>
              <p className="mt-4 text-base leading-relaxed text-foreground">
                {content.homeworkPrompt}
              </p>
              <p className="mt-2 flex items-center gap-1.5 text-[13px] text-muted-foreground">
                <Calendar className="h-[18px] w-[18px] text-muted-foreground" strokeWidth={1.75} />
                <span className="tabular-nums">Started {started}</span>
              </p>
              {student.bookedCall && (
                <a
                  href={student.bookedCall.videoLink}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 flex items-center gap-3 rounded-[10px] border border-border bg-background px-4 py-3 transition-colors hover:border-foreground"
                >
                  <Video
                    className="h-[18px] w-[18px] shrink-0 text-foreground"
                    strokeWidth={1.75}
                  />
                  <span className="flex-1">
                    <span className="block text-[15px] font-semibold text-foreground">
                      Coaching call booked
                    </span>
                    <span className="block text-[13px] tabular-nums text-muted-foreground">
                      {student.bookedCall.slot}
                    </span>
                  </span>
                  <span className="text-[13px] font-semibold text-foreground">Join</span>
                  <ArrowRight
                    className="h-[18px] w-[18px] text-muted-foreground"
                    strokeWidth={1.75}
                  />
                </a>
              )}
              <Link
                to="/portal/week/$week"
                params={{ week: String(student.currentWeek) }}
                className="btn-primary mt-6 w-full sm:w-auto"
              >
                {ctaLabel}
                <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
              </Link>
            </div>

            {/* ROADMAP */}
            <div>
              <h2 className="font-display text-2xl font-extrabold leading-tight text-foreground">
                Your 12-week roadmap
              </h2>
              <div className="mt-4 overflow-hidden rounded-[14px] border border-border bg-card">
                {Array.from({ length: TOTAL_WEEKS }, (_, i) => i + 1).map((week) => (
                  <RoadmapRow key={week} week={week} student={student} first={week === 1} />
                ))}
              </div>
            </div>
          </div>

          {/* ---------- RIGHT COLUMN ---------- */}
          <div className="space-y-6">
            <div className="section-label">YOUR SUPPORT</div>

            {/* Coach */}
            <div className="rounded-[14px] border border-border bg-card p-6">
              <div className="flex items-center gap-3">
                <div
                  className="portal-avatar flex h-11 w-11 items-center justify-center rounded-full text-sm font-semibold"
                  aria-hidden
                >
                  {coach ? initials(coach.name) : "—"}
                </div>
                <div>
                  <div className="font-display text-lg font-bold leading-tight text-foreground">
                    {coach?.name}
                  </div>
                  <div className="text-[13px] text-muted-foreground">Coach</div>
                </div>
              </div>
              {coach?.email && (
                <a
                  href={`mailto:${coach.email}`}
                  className="mt-3 inline-block text-[15px] text-foreground underline underline-offset-2 transition-colors hover:text-muted-foreground"
                >
                  {coach.email}
                </a>
              )}
            </div>

            {/* CSM */}
            <div className="rounded-[14px] border border-border bg-card p-6">
              <div className="flex items-center gap-3">
                <div
                  className="portal-avatar flex h-11 w-11 items-center justify-center rounded-full text-sm font-semibold"
                  aria-hidden
                >
                  {csm ? initials(csm.name) : "—"}
                </div>
                <div>
                  <div className="font-display text-lg font-bold leading-tight text-foreground">
                    {csm?.name}
                  </div>
                  <div className="text-[13px] text-muted-foreground">Customer Success Manager</div>
                </div>
              </div>
              <p className="mt-3 text-[15px] text-muted-foreground">
                Book a support call any time, whatever week you're on.
              </p>
              <div className="mt-4 space-y-2">
                {CSM_SLOTS.map((slot) => (
                  <button
                    key={slot}
                    onClick={() => bookCsmCall(studentId, slot)}
                    className="btn-secondary tabular-nums"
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
              className="flex items-center gap-3 rounded-[14px] border border-border bg-card p-6 transition-colors hover:border-foreground"
            >
              <MessageCircle
                className="h-[20px] w-[20px] shrink-0 text-foreground"
                strokeWidth={1.75}
              />
              <div className="flex-1">
                <div className="text-[15px] font-semibold text-foreground">WhatsApp group</div>
                <div className="text-[13px] text-muted-foreground">
                  Your private support channel
                </div>
              </div>
              <ChevronRight
                className="h-[18px] w-[18px] text-muted-foreground"
                strokeWidth={1.75}
              />
            </a>
          </div>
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
        "flex items-center justify-between px-5 py-3.5 transition-colors",
        !first && "border-t border-border",
        isCurrent && "bg-accent/18",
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
      <span className="flex shrink-0 items-center gap-2 text-[13px] text-muted-foreground">
        <span className="h-2 w-2 rounded-full bg-foreground" />
        Complete
      </span>
    );
  }
  if (state === "current") {
    return (
      <span className="flex shrink-0 items-center gap-2 text-[13px] font-semibold text-foreground">
        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: "var(--signal)" }} />
        Homework open
      </span>
    );
  }
  if (state === "ready") {
    return (
      <span className="flex shrink-0 items-center gap-2 text-[13px] text-muted-foreground">
        <span className="h-2 w-2 rounded-full bg-foreground" />
        Ready to book
      </span>
    );
  }
  return (
    <span className="flex shrink-0 items-center gap-2 text-[13px] text-locked">
      <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
      Locked
    </span>
  );
}
