import { useEffect, useState } from "react";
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
  ChevronRight,
  Video,
  Download,
  MessageSquare,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { getWeekContent, TOTAL_WEEKS } from "@/lib/program-data";
import { weekLocked } from "@/lib/metrics";
import { cn } from "@/lib/utils";
import type { WeekStatus } from "@/lib/types";

const STATUS_LABEL: Record<WeekStatus, string> = {
  "Ready to Book": "Ready to book",
  "Call Booked": "Call booked",
  "Homework Open": "Homework open",
  "Homework Submitted": "Submitted",
  Complete: "Complete",
};

export function WeekPage({ studentId, week }: { studentId: string; week: number }) {
  const { getStudent, bookCoachingCall, submitHomework, submitCheckin } = useStore();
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
  const homeworkSubmitted = isCurrent && student.weekStatus === "Homework Submitted";
  const alreadySubmitted = !!student.homework[week];
  const hw = student.homework[week];

  return (
    <div className="space-y-8">
      <Link
        to="/portal/program"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
        Back to program
      </Link>

      {/* Week header */}
      <div className="rounded-[14px] border border-border bg-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="section-label">
              WEEK {week} OF {TOTAL_WEEKS}
            </div>
            <h1 className="mt-2 font-display text-[24px] font-extrabold leading-tight text-foreground">
              {content.title}
            </h1>
            <p className="mt-2 max-w-xl text-[15px] text-muted-foreground">{content.goal}</p>
          </div>
          {isCurrent && (
            <span className="flex items-center gap-2 text-[13px] font-semibold text-foreground">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: "var(--signal)" }} />
              {STATUS_LABEL[student.weekStatus]}
            </span>
          )}
        </div>
      </div>

      {locked ? (
        <LockedNotice week={week} currentWeek={student.currentWeek} />
      ) : (
        <>
          {/* Intro */}
          {content.intro && (
            <div className="rounded-[14px] border border-border bg-card p-6">
              <div className="section-label">INTRODUCTION</div>
              <p className="mt-3 text-[16px] leading-relaxed text-foreground">{content.intro}</p>
            </div>
          )}

          {/* Lesson */}
          {content.lesson && (
            <div className="rounded-[14px] border border-border bg-card p-6">
              <div className="section-label">LESSON</div>
              {content.lesson.type === "video" && content.lesson.embedUrl ? (
                <div className="mt-4 overflow-hidden rounded-[10px] border border-border">
                  <div className="relative w-full" style={{ paddingTop: "56.25%" }}>
                    <iframe
                      src={content.lesson.embedUrl}
                      title={`Week ${week} lesson`}
                      className="absolute inset-0 h-full w-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                </div>
              ) : null}
              {content.lesson.body && (
                <p className="mt-4 text-[16px] leading-relaxed text-foreground">
                  {content.lesson.body}
                </p>
              )}
            </div>
          )}

          {/* Materials */}
          {content.materials && content.materials.length > 0 && (
            <div className="rounded-[14px] border border-border bg-card p-6">
              <div className="section-label">MATERIALS</div>
              <div className="mt-4 flex flex-wrap gap-2">
                {content.materials.map((m) => (
                  <a
                    key={m.label}
                    href={m.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-[6px] border border-border bg-background px-4 py-2.5 text-[15px] font-medium text-foreground transition-colors hover:border-foreground"
                  >
                    <Download className="h-[18px] w-[18px] text-muted-foreground" strokeWidth={1.75} />
                    {m.label}
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Section A — Book call */}
          <Section
            step="A"
            title="Book this week's coaching call"
            icon={<CalendarPlus className="h-[18px] w-[18px] text-muted-foreground" strokeWidth={1.5} />}
          >
            <p className="text-[15px] text-muted-foreground">
              This booking routes to your assigned coach. Submitting your homework unlocks the next
              week's booking.
            </p>
            {callBooked ? (
              <div className="mt-4 space-y-3">
                <div className="flex items-center gap-2 rounded-md border border-border border-l-[3px] border-l-primary bg-card px-4 py-3 text-sm font-medium text-foreground">
                  <CheckCircle2 className="h-4 w-4 text-primary" strokeWidth={1.5} />
                  Call booked — homework is now unlocked below.
                </div>
                {student.bookedCall && (
                  <a
                    href={student.bookedCall.videoLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-[6px] border border-border bg-card px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-foreground"
                  >
                    <Video className="h-[18px] w-[18px]" strokeWidth={1.5} />
                    Join video call
                    <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
                  </a>
                )}
              </div>
            ) : (
              <BookingSlots onBook={(slot) => bookCoachingCall(studentId, week, slot)} />
            )}
          </Section>

          {/* Section B — Homework brief */}
          <Section
            step="B"
            title="Homework & resources"
            icon={<FileText className="h-[18px] w-[18px] text-muted-foreground" strokeWidth={1.5} />}
            locked={!callBooked}
          >
            {!callBooked ? (
              <LockedHint text="Book your coaching call above to unlock this week's homework." />
            ) : (
              <div className="space-y-4">
                <div className="rounded-md border border-border bg-background p-4">
                  <div className="section-label">ASSIGNMENT</div>
                  <p className="mt-2 text-[15px] text-foreground">{content.homeworkPrompt}</p>
                </div>
                {content.resources.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {content.resources.map((r) => (
                      <span
                        key={r.label}
                        className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-sm text-foreground"
                      >
                        <FileText className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.5} />
                        {r.label}
                        <span className="text-xs text-muted-foreground">· {r.type}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </Section>

          {/* Section C — Submit homework + status + feedback */}
          <Section
            step="C"
            title="Submit your homework"
            icon={<Send className="h-[18px] w-[18px] text-muted-foreground" strokeWidth={1.5} />}
            locked={!callBooked}
          >
            {!callBooked ? (
              <LockedHint text="Book your coaching call to unlock the submission form." />
            ) : homeworkSubmitted || alreadySubmitted ? (
              <SubmittedState
                studentId={studentId}
                week={week}
                hw={hw}
                onSubmitCheckin={(rating) => submitCheckin(studentId, week, rating)}
              />
            ) : (
              <HomeworkForm onSubmit={(data) => submitHomework(studentId, week, data)} />
            )}
          </Section>
        </>
      )}
    </div>
  );
}

function SubmittedState({
  studentId,
  week,
  hw,
  onSubmitCheckin,
}: {
  studentId: string;
  week: number;
  hw: { reviewStatus?: string; coachFeedback?: string; feedbackAt?: string } | undefined;
  onSubmitCheckin: (rating: number) => void;
}) {
  const feedbackReady = hw?.reviewStatus === "Feedback ready";
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 rounded-md border border-border border-l-[3px] border-l-primary bg-card px-4 py-3 text-sm font-medium text-foreground">
        <CheckCircle2 className="h-4 w-4 text-primary" strokeWidth={1.5} />
        Submitted. Your coach will review it within 48 hours.
      </div>

      {/* Feedback status */}
      {feedbackReady ? (
        <div className="rounded-md border border-border bg-background p-4">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: "var(--signal)" }} />
            <span className="text-[13px] font-semibold text-foreground">Feedback ready</span>
          </div>
          {hw?.coachFeedback && (
            <p className="mt-3 text-[15px] leading-relaxed text-foreground">{hw.coachFeedback}</p>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
          <span className="h-2 w-2 rounded-full bg-foreground" />
          Submitted — awaiting coach feedback
        </div>
      )}

      {/* Weekly check-in */}
      <CheckIn week={week} onSubmit={onSubmitCheckin} />
    </div>
  );
}

function CheckIn({ week, onSubmit }: { week: number; onSubmit: (rating: number) => void }) {
  const [done, setDone] = useState(false);
  const [rating, setRating] = useState<number | null>(null);
  const storageKey = `checkin-${week}`;

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      if (localStorage.getItem(storageKey)) setDone(true);
    } catch {
      // ignore
    }
  }, [storageKey]);

  if (done) {
    return (
      <div className="flex items-center gap-2 rounded-md border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
        <CheckCircle2 className="h-4 w-4 text-primary" strokeWidth={1.5} />
        Thanks — your check-in is recorded.
      </div>
    );
  }

  return (
    <div className="rounded-md border border-border bg-background p-4">
      <div className="flex items-center gap-2">
        <MessageSquare className="h-[18px] w-[18px] text-muted-foreground" strokeWidth={1.75} />
        <span className="text-[14px] font-medium text-foreground">
          How did this week go? (optional)
        </span>
      </div>
      <div className="mt-3 flex items-center gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setRating(n)}
            className={cn(
              "h-10 w-10 rounded-[6px] border text-[15px] font-semibold tabular-nums transition-colors",
              rating === n
                ? "border-foreground bg-secondary text-foreground"
                : "border-border text-muted-foreground hover:border-foreground",
            )}
            aria-label={`${n} out of 5`}
          >
            {n}
          </button>
        ))}
        {rating !== null && (
          <button
            type="button"
            onClick={() => {
              onSubmit(rating);
              setDone(true);
              try {
                localStorage.setItem(storageKey, String(rating));
              } catch {
                // ignore
              }
            }}
            className="btn-primary ml-2"
          >
            Submit
            <ChevronRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </button>
        )}
      </div>
      <p className="mt-2 text-[13px] text-muted-foreground">Skip if you'd rather not — it never blocks your progress.</p>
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
        "rounded-[14px] border bg-card p-6",
        locked ? "border-border opacity-80" : "border-border",
      )}
    >
      <div className="mb-4 flex items-center gap-2.5">
        {icon}
        <div>
          <div className="section-label">SECTION {step}</div>
          <h2 className="mt-1 font-display text-[18px] font-bold leading-tight text-foreground">
            {title}
          </h2>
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
    <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
      {slots.map((slot) => (
        <button key={slot} onClick={() => onBook(slot)} className="slot-btn tabular-nums">
          {slot}
        </button>
      ))}
    </div>
  );
}

function LockedHint({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-2 rounded-md border border-border bg-background px-4 py-3 text-sm text-muted-foreground">
      <Lock className="h-4 w-4" strokeWidth={1.5} />
      {text}
    </div>
  );
}

function LockedNotice({ week, currentWeek }: { week: number; currentWeek: number }) {
  return (
    <div className="rounded-[14px] border border-border bg-card p-12 text-center">
      <Lock className="mx-auto h-8 w-8 text-locked" strokeWidth={1.5} />
      <h2 className="mt-4 font-display text-xl font-extrabold text-foreground">
        Week {week} is locked
      </h2>
      <p className="mt-2 text-[15px] text-muted-foreground">
        Complete Week {currentWeek} first. You're currently on Week {currentWeek}.
      </p>
      <Link to="/portal/week/$week" params={{ week: String(currentWeek) }} className="btn-primary mt-6">
        Go to Week {currentWeek}
        <ChevronRight className="ml-1.5 h-4 w-4" strokeWidth={1.5} />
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
      <div className="flex items-center gap-2 rounded-md border border-border border-l-[3px] border-l-primary bg-card px-4 py-3 text-sm font-medium text-foreground">
        <CheckCircle2 className="h-4 w-4 text-primary" strokeWidth={1.5} />
        Submitted. Your coach will review it within 48 hours.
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
      className="space-y-5"
    >
      <Field label="Your written answer" required>
        <textarea
          value={written}
          onChange={(e) => setWritten(e.target.value)}
          rows={5}
          required
          placeholder="Write your response…"
          className="w-full rounded-md border border-input bg-background px-3 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
        />
      </Field>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field label="File upload (documents/images)">
          <label className="flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-input bg-background px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:border-primary">
            <Upload className="h-4 w-4" strokeWidth={1.5} />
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
            <LinkIcon
              className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              strokeWidth={1.5}
            />
            <input
              type="url"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="https://…"
              className="w-full rounded-md border border-input bg-background py-2.5 pl-9 pr-3 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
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
          className="w-full rounded-md border border-input bg-background px-3 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
        />
      </Field>

      <button type="submit" className="btn-primary">
        <Send className="mr-1.5 h-4 w-4" strokeWidth={1.5} />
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
      <label className="mb-1.5 block text-sm font-medium text-foreground">
        {label} {required && <span className="text-danger">*</span>}
      </label>
      {children}
    </div>
  );
}
