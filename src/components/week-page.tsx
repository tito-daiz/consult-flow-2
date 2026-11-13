import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  CalendarPlus,
  CheckCircle2,
  FileText,
  Link as LinkIcon,
  Upload,
  Lock,
  Send,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { getWeekContent, TOTAL_WEEKS } from "@/lib/program-data";
import { weekLocked } from "@/lib/metrics";
import { WeekStatusBadge } from "@/components/status";
import { cn } from "@/lib/utils";

export function WeekPage({ studentId, week }: { studentId: string; week: number }) {
  const { getStudent, state, bookCoachingCall, submitHomework } = useStore();
  const student = getStudent(studentId);
  const content = getWeekContent(week);

  if (!student) {
    return <div className="text-muted-foreground">Student not found.</div>;
  }

  const locked = weekLocked(student, week);
  const isCurrent = week === student.currentWeek;
  const callBooked =
    isCurrent &&
    (student.weekStatus === "Call Booked" ||
      student.weekStatus === "Homework Open" ||
      student.weekStatus === "Homework Submitted");
  const homeworkOpen = isCurrent && student.weekStatus === "Homework Open";
  const homeworkSubmitted = isCurrent && student.weekStatus === "Homework Submitted";
  const alreadySubmitted = !!student.homework[week];

  return (
    <div className="space-y-6">
      <Link
        to="/portal"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to dashboard
      </Link>

      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-primary">
              Week {week} of {TOTAL_WEEKS}
            </div>
            <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-foreground">
              {content.title}
            </h1>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">{content.goal}</p>
          </div>
          {isCurrent && <WeekStatusBadge status={student.weekStatus} />}
        </div>
      </div>

      {locked ? (
        <LockedNotice week={week} currentWeek={student.currentWeek} />
      ) : (
        <>
          {/* Section A — Book call */}
          <Section
            step="A"
            title="Book this week's coaching call"
            icon={<CalendarPlus className="h-5 w-5" />}
          >
            <p className="text-sm text-muted-foreground">
              This booking routes to your assigned coach. Submitting your homework unlocks the next
              week's booking.
            </p>
            {callBooked ? (
              <div className="mt-3 flex items-center gap-2 rounded-lg bg-success/10 px-3 py-2 text-sm font-medium text-success">
                <CheckCircle2 className="h-4 w-4" />
                Call booked — homework is now unlocked below.
              </div>
            ) : (
              <BookingSlots onBook={(slot) => bookCoachingCall(studentId, week, slot)} />
            )}
          </Section>

          {/* Section B — Homework brief */}
          <Section
            step="B"
            title="Homework & resources"
            icon={<FileText className="h-5 w-5" />}
            locked={!callBooked}
          >
            {!callBooked ? (
              <LockedHint text="Book your coaching call above to unlock this week's homework." />
            ) : (
              <div className="space-y-3">
                <div className="rounded-lg bg-secondary/50 p-3">
                  <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Assignment
                  </div>
                  <p className="mt-1 text-sm text-foreground">{content.homeworkPrompt}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {content.resources.map((r) => (
                    <span
                      key={r.label}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-xs text-foreground"
                    >
                      <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                      {r.label}
                      <span className="text-[10px] text-muted-foreground">· {r.type}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </Section>

          {/* Section C — Submit homework */}
          <Section
            step="C"
            title="Submit your homework"
            icon={<Send className="h-5 w-5" />}
            locked={!callBooked}
          >
            {!callBooked ? (
              <LockedHint text="Book your coaching call to unlock the submission form." />
            ) : homeworkSubmitted || alreadySubmitted ? (
              <div className="flex items-center gap-2 rounded-lg bg-success/10 px-3 py-3 text-sm font-medium text-success">
                <CheckCircle2 className="h-4 w-4" />
                Homework received! Your next session is now unlocked.
              </div>
            ) : (
              <HomeworkForm onSubmit={(data) => submitHomework(studentId, week, data)} />
            )}
          </Section>
        </>
      )}
    </div>
  );
}

function Section({
  step,
  title,
  icon,
  locked,
  children,
}: {
  step: string;
  title: string;
  icon: React.ReactNode;
  locked?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border bg-card p-5",
        locked ? "border-border/60 opacity-80" : "border-border",
      )}
    >
      <div className="mb-3 flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
          {icon}
        </div>
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Section {step}
          </div>
          <h2 className="font-display text-base font-semibold text-foreground">{title}</h2>
        </div>
      </div>
      {children}
    </div>
  );
}

function BookingSlots({ onBook }: { onBook: (slot: string) => void }) {
  const slots = [
    "Tomorrow · 9:00 AM",
    "Tomorrow · 1:00 PM",
    "Friday · 10:30 AM",
    "Friday · 4:00 PM",
  ];
  return (
    <div className="mt-2">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {slots.map((slot) => (
          <button
            key={slot}
            onClick={() => onBook(slot)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-secondary/50"
          >
            {slot}
          </button>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">
        In production this embeds your live coaching calendar.
      </p>
    </div>
  );
}

function LockedHint({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-2 rounded-lg bg-muted/50 px-3 py-3 text-sm text-muted-foreground">
      <Lock className="h-4 w-4" />
      {text}
    </div>
  );
}

function LockedNotice({ week, currentWeek }: { week: number; currentWeek: number }) {
  return (
    <div className="rounded-2xl border border-border bg-muted/40 p-8 text-center">
      <Lock className="mx-auto h-8 w-8 text-muted-foreground" />
      <h2 className="mt-3 font-display text-lg font-semibold text-foreground">
        Week {week} is locked
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Complete Week {currentWeek} first. You're currently on Week {currentWeek}.
      </p>
      <Link
        to="/portal/week/$week"
        params={{ week: String(currentWeek) }}
        className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
      >
        Go to Week {currentWeek}
      </Link>
    </div>
  );
}

function HomeworkForm({
  onSubmit,
}: {
  onSubmit: (data: {
    written: string;
    link: string;
    stuckOn: string;
    fileName?: string | undefined;
  }) => void;
}) {
  const [written, setWritten] = useState("");
  const [link, setLink] = useState("");
  const [stuckOn, setStuckOn] = useState("");
  const [fileName, setFileName] = useState<string | undefined>(undefined);
  const [submitted, setSubmitted] = useState(false);

  if (submitted) {
    return (
      <div className="flex items-center gap-2 rounded-lg bg-success/10 px-3 py-3 text-sm font-medium text-success">
        <CheckCircle2 className="h-4 w-4" />
        Homework received! Your next session is now unlocked.
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!written.trim()) return;
        onSubmit({ written, link, stuckOn, fileName: fileName ?? undefined });
        setSubmitted(true);
      }}
      className="space-y-4"
    >
      <Field label="Your written answer" required>
        <textarea
          value={written}
          onChange={(e) => setWritten(e.target.value)}
          rows={5}
          required
          placeholder="Write your response…"
          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
        />
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="File upload (documents/images)">
          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-input bg-background px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:border-primary/40">
            <Upload className="h-4 w-4" />
            {fileName ?? "Choose a file"}
            <input
              type="file"
              className="hidden"
              onChange={(e) => setFileName(e.target.files?.[0]?.name ?? undefined)}
            />
          </label>
        </Field>
        <Field label="Link (Loom / Drive / YouTube — recommended for video)">
          <div className="relative">
            <LinkIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="url"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="https://…"
              className="w-full rounded-lg border border-input bg-background py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
        </Field>
      </div>

      <Field label="Anything you're stuck on?">
        <textarea
          value={stuckOn}
          onChange={(e) => setStuckOn(e.target.value)}
          rows={3}
          placeholder="Optional — tell your coach what's blocking you."
          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
        />
      </Field>

      <button
        type="submit"
        className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
      >
        <Send className="h-4 w-4" />
        Submit homework
      </button>
    </form>
  );
}

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-medium text-foreground">
        {label} {required && <span className="text-danger">*</span>}
      </label>
      {children}
    </div>
  );
}
