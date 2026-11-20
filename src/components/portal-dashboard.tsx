import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Lock,
  MessageCircle,
  ChevronRight,
  ArrowRight,
  Video,
  Sparkles,
  Plus,
  Check,
  X,
  BookOpen,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { getWeekContent, TOTAL_WEEKS } from "@/lib/program-data";
import { weekLocked, computeNextStep } from "@/lib/metrics";
import { cn } from "@/lib/utils";
import type { Student, Staff } from "@/lib/types";

const initials = (name: string) =>
  name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");

export function PortalDashboard({ studentId }: { studentId: string }) {
  const {
    getStudent,
    state,
    bookCsmCall,
    completeOnboarding,
    addMilestone,
    toggleMilestone,
    removeMilestone,
  } = useStore();
  const student = getStudent(studentId);

  if (!student) {
    return <div className="text-muted-foreground">Student not found.</div>;
  }

  const coach = state.staff.find((s) => s.id === student.coachId);
  const csm = state.staff.find((s) => s.id === student.csmId);
  const content = getWeekContent(student.currentWeek);
  const firstName = student.name.split(" ")[0] ?? student.name;
  const coachFirst = coach?.name.split(" ")[0] ?? "your coach";
  const csmFirst = csm?.name.split(" ")[0] ?? "your CSM";
  const next = computeNextStep(student, coach?.name ?? "", csm?.name ?? "");

  // Active announcement
  const announcement = state.announcements.find(
    (a) => new Date(a.activeUntil).getTime() > Date.now(),
  );

  // Compact "your next call" summary for the right column
  const nextCall = student.bookedCall;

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
          {student.goal && (
            <p
              className="mt-2 text-[15px] text-foreground/80"
              style={{ color: "var(--ink-muted)" }}
            >
              Your goal: {student.goal}
            </p>
          )}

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
        {/* Active announcement */}
        {announcement && (
          <div className="mb-6 rounded-[8px] border border-border bg-card px-5 py-3 text-[15px] text-foreground">
            <span className="section-label mr-2 align-middle">ANNOUNCEMENT</span>
            {announcement.text}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.86fr_1fr]">
          {/* ---------- LEFT COLUMN ---------- */}
          <div className="space-y-6">
            {/* First-login onboarding (Level 2) */}
            {student.onboarded === false && (
              <OnboardingBanner
                studentId={studentId}
                firstName={firstName}
                coachFirst={coachFirst ?? "your coach"}
                onDone={() => completeOnboarding(studentId)}
              />
            )}
            {/* THIS WEEK — the next-step engine card */}
            <div className="card-shadow rounded-[14px] border border-border bg-card p-6">
              <div className="section-label">THIS WEEK</div>
              <div className="card-ink mt-3 inline-block rounded-lg px-4 pb-2.5 pt-1.5">
                <span className="font-display text-[22px] font-extrabold leading-tight sm:text-[28px]">
                  Week {student.currentWeek} · {content.title}
                </span>
              </div>
              <p className="mt-4 text-base leading-relaxed text-foreground">{next.message}</p>
              {next.secondaryLine && (
                <p className="mt-2 text-[14px] text-muted-foreground">{next.secondaryLine}</p>
              )}
              <Link
                to={next.ctaTo ?? "/portal/program"}
                className="btn-primary mt-6 w-full sm:w-auto"
              >
                {next.ctaLabel}
                <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
              </Link>
            </div>

            {/* "View full program" quiet link — full roadmap lives on Program */}
            <div>
              <Link
                to="/portal/program"
                className="inline-flex items-center gap-1 text-[14px] text-muted-foreground transition-colors hover:text-foreground"
              >
                View full program
                <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
              </Link>
            </div>

            {/* Level 3: Milestone checklist — tied to the student's goal */}
            <MilestoneCard
              student={student}
              onAdd={(label) => addMilestone(studentId, label)}
              onToggle={(mid) => toggleMilestone(studentId, mid)}
              onRemove={(mid) => removeMilestone(studentId, mid)}
            />
          </div>

          {/* ---------- RIGHT COLUMN ---------- */}
          <div className="space-y-6">
            <div className="section-label">YOUR SUPPORT</div>

            {/* Your next call — compact summary (booking lives on Sessions) */}
            <div className="rounded-[14px] border border-border bg-card p-6">
              <div className="section-label">YOUR NEXT CALL</div>
              {nextCall ? (
                <div className="mt-3 space-y-3">
                  <div>
                    <div className="text-[15px] font-semibold text-foreground">
                      Coaching call — Week {nextCall.week}
                    </div>
                    <div className="text-[13px] tabular-nums text-muted-foreground">
                      {nextCall.slot}
                    </div>
                  </div>
                  <a
                    href={nextCall.videoLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-[6px] border border-border bg-card px-4 py-2.5 text-[14px] font-medium text-foreground transition-colors hover:border-foreground"
                  >
                    <Video className="h-[18px] w-[18px]" strokeWidth={1.75} />
                    Join video call
                  </a>
                </div>
              ) : (
                <p className="mt-3 text-[14px] text-muted-foreground">
                  No call booked yet. Book your Week {student.currentWeek} coaching call or a
                  support call on the Sessions page.
                </p>
              )}
              <Link
                to="/portal/sessions"
                className="mt-4 inline-flex items-center gap-1 text-[13px] font-medium text-foreground transition-colors hover:opacity-70"
              >
                Book a support call with {csmFirst}
                <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
              </Link>
            </div>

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
              <Link to="/portal/sessions" className="btn-secondary mt-4 tabular-nums">
                Book a support call with {csmFirst}
              </Link>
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

            {/* Level 3: Playbook link */}
            <Link
              to="/portal/playbook"
              className="flex items-center gap-3 rounded-[14px] border border-border bg-card p-6 transition-colors hover:border-foreground"
            >
              <BookOpen className="h-[20px] w-[20px] shrink-0 text-foreground" strokeWidth={1.75} />
              <div className="flex-1">
                <div className="text-[15px] font-semibold text-foreground">Your playbook</div>
                <div className="text-[13px] text-muted-foreground">
                  All your homework and feedback in one place
                </div>
              </div>
              <ChevronRight
                className="h-[18px] w-[18px] text-muted-foreground"
                strokeWidth={1.75}
              />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function OnboardingBanner({
  studentId,
  firstName,
  coachFirst,
  onDone,
}: {
  studentId: string;
  firstName: string;
  coachFirst: string;
  onDone: () => void;
}) {
  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="flex items-center gap-2">
        <Sparkles className="h-[18px] w-[18px] text-foreground" strokeWidth={1.75} />
        <div className="section-label">WELCOME</div>
      </div>
      <h3 className="mt-2 font-display text-[20px] font-extrabold leading-tight text-foreground">
        Welcome to Khallek Msaytar, {firstName}
      </h3>
      <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
        You're starting Week 1. Your first step is to book a 1:1 coaching call with {coachFirst},
        then complete your first homework. Your CSM is here whenever you need support. Let's begin.
      </p>
      <Link
        to="/portal/week/$week"
        params={{ week: "1" }}
        className="btn-primary mt-5 w-full sm:w-auto"
        onClick={onDone}
      >
        Get started
        <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
      </Link>
    </div>
  );
}

function MilestoneCard({
  student,
  onAdd,
  onToggle,
  onRemove,
}: {
  student: Student;
  onAdd: (label: string) => void;
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState("");
  const milestones = student.milestones ?? [];
  const done = milestones.filter((m) => m.done).length;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim()) return;
    onAdd(label.trim());
    setLabel("");
    setOpen(false);
  };

  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="flex items-center justify-between">
        <div className="section-label">YOUR MILESTONES</div>
        <span className="text-[13px] tabular-nums text-muted-foreground">
          {done}/{milestones.length} done
        </span>
      </div>
      <p className="mt-2 text-[15px] text-muted-foreground">
        {student.goal ? `Tracking toward: ${student.goal}` : "Track the steps toward your goal."}
      </p>

      {milestones.length > 0 ? (
        <div className="mt-4 space-y-1">
          {milestones.map((m) => (
            <div
              key={m.id}
              className="group flex items-center gap-3 rounded-[8px] px-3 py-2.5 transition-colors hover:bg-secondary/30"
            >
              <button
                onClick={() => onToggle(m.id)}
                className={cn(
                  "flex h-5 w-5 shrink-0 items-center justify-center rounded-[4px] border transition-colors",
                  m.done
                    ? "border-foreground bg-foreground text-lime"
                    : "border-border bg-background hover:border-foreground",
                )}
                aria-label={m.done ? "Mark as not done" : "Mark as done"}
              >
                {m.done && <Check className="h-3 w-3" strokeWidth={2.5} />}
              </button>
              <span
                className={cn(
                  "flex-1 text-[15px]",
                  m.done ? "text-muted-foreground line-through" : "text-foreground",
                )}
              >
                {m.label}
              </span>
              <button
                onClick={() => onRemove(m.id)}
                className="opacity-0 transition-opacity group-hover:opacity-100"
                aria-label="Remove milestone"
              >
                <X
                  className="h-3.5 w-3.5 text-muted-foreground hover:text-foreground"
                  strokeWidth={1.75}
                />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-4 text-[14px] text-muted-foreground">
          No milestones yet. Add the steps that move you toward your goal.
        </p>
      )}

      {open ? (
        <form onSubmit={submit} className="mt-4 flex gap-2">
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. Send 5 outreach messages"
            className="flex-1 rounded-md border border-input bg-background px-3 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            autoFocus
          />
          <button type="submit" className="btn-primary">
            Add
          </button>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setLabel("");
            }}
            className="rounded-[6px] border border-border px-4 py-2.5 text-[14px] font-medium text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
          >
            Cancel
          </button>
        </form>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="mt-4 inline-flex items-center gap-1.5 text-[14px] font-medium text-foreground transition-colors hover:text-muted-foreground"
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          Add a milestone
        </button>
      )}
    </div>
  );
}
