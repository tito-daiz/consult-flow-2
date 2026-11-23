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
  Clock,
  ArrowRight,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { getWeekContent, TOTAL_WEEKS } from "@/lib/program-data";
import { weekLocked, homeworkFormUnlocked } from "@/lib/metrics";
import { cn } from "@/lib/utils";
import type { WeekStatus, HomeworkSubmission, Student } from "@/lib/types";
import { ShareWin } from "@/components/share-win";
import { resultsMetric1Label, resultsMetric2Label } from "@/lib/results";

const STATUS_LABEL: Record<WeekStatus, string> = {
  "Ready to Book": "Book your call",
  "Call Booked": "Call booked",
  "Homework Open": "Homework open",
  "Homework Submitted": "Submitted",
  Complete: "Complete",
};

export function WeekPage({ studentId, week }: { studentId: string; week: number }) {
  const {
    getStudent,
    state,
    bookCoachingCall,
    submitHomework,
    submitCheckin,
    requestCoachingTime,
    markFeedbackViewed,
  } = useStore();
  const student = getStudent(studentId);
  const content = getWeekContent(week);

  if (!student) {
    return <div className="text-muted-foreground">Student not found.</div>;
  }

  const coach = state.staff.find((x) => x.id === student.coachId);
  const sharedCallNote = student.sessionNotes
    .filter((n) => n.week === week && n.sharedSummary)
    .sort((a, b) => b.at.localeCompare(a.at))[0];

  const locked = weekLocked(student, week);
  const isCurrent = week === student.currentWeek;
  const formUnlocked = homeworkFormUnlocked(student, week);
  const homeworkSubmitted = isCurrent && student.weekStatus === "Homework Submitted";
  const alreadySubmitted = !!student.homework[week];
  const hw = student.homework[week];
  const timeRequested = isCurrent && !!student.timeRequest && !student.timeRequest.resolvedAt;

  // Stamp feedback as viewed when the student opens a week with ready, unread feedback.
  useEffect(() => {
    if (
      hw?.reviewStatus === "Feedback ready" &&
      hw.feedbackAt &&
      (!hw.feedbackViewedAt || hw.feedbackViewedAt < hw.feedbackAt)
    ) {
      markFeedbackViewed(studentId, week);
    }
  }, [hw, studentId, week, markFeedbackViewed]);

  return (
    <div className="mx-auto w-full max-w-[820px] space-y-6 px-5 py-8 sm:px-6">
      <Link
        to="/portal/program"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
        Back to program
      </Link>

      {/* Block 1 — About this week */}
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
          {/* Block 2 — Lesson */}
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

          {/* Block 3 — Materials (one card, merged with resources) */}
          {(content.materials?.length || content.resources.length > 0) && (
            <div className="rounded-[14px] border border-border bg-card p-6">
              <div className="section-label">MATERIALS</div>
              <div className="mt-4 flex flex-wrap gap-2">
                {content.materials?.map((m) => (
                  <a
                    key={m.label}
                    href={m.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-[6px] border border-border bg-background px-4 py-2.5 text-[15px] font-medium text-foreground transition-colors hover:border-foreground"
                  >
                    <Download
                      className="h-[18px] w-[18px] text-muted-foreground"
                      strokeWidth={1.75}
                    />
                    {m.label}
                  </a>
                ))}
                {content.resources.map((r) => (
                  <span
                    key={r.label}
                    className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-card px-3 py-2 text-[14px] text-foreground"
                  >
                    <FileText className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.5} />
                    {r.label}
                    <span className="text-xs text-muted-foreground">· {r.type}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Block 4 — Book your coaching call */}
          <div className="rounded-[14px] border border-border bg-card p-6">
            <div className="section-label">BOOK YOUR COACHING CALL</div>
            <h2 className="mt-1 font-display text-[18px] font-bold leading-tight text-foreground">
              Book this week's coaching call with{" "}
              {(student.coachId && "your coach") || "your coach"}
            </h2>
            <p className="mt-2 text-[15px] text-muted-foreground">
              This booking routes to your assigned coach. Booking it unlocks your homework
              submission.
            </p>

            {student.bookedCall && student.bookedCall.week === week ? (
              <div className="mt-4 space-y-3">
                <div className="flex items-center gap-2 rounded-md border border-border border-l-[3px] border-l-primary bg-card px-4 py-3 text-sm font-medium text-foreground">
                  <CheckCircle2 className="h-4 w-4 text-primary" strokeWidth={1.5} />
                  Call booked — homework is now unlocked below.
                </div>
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
              </div>
            ) : timeRequested ? (
              <div className="mt-4 flex items-center gap-2 rounded-md border border-border bg-background px-4 py-3 text-sm text-muted-foreground">
                <Clock className="h-4 w-4" strokeWidth={1.5} />
                Time requested — your CSM will get back to you within 1 business day.
              </div>
            ) : (
              <div className="mt-4">
                <BookingSlots onBook={(slot) => bookCoachingCall(studentId, week, slot)} />
                <TimeRequestLink
                  onSubmitted={(preferred, note) =>
                    requestCoachingTime(studentId, week, preferred, note)
                  }
                />
              </div>
            )}
          </div>

          {/* Shared call summary — shown whenever the coach logs a shared summary for this week */}
          {sharedCallNote?.sharedSummary && (
            <SharedCallNote student={student} coachName={coach?.name} week={week} />
          )}

          {/* Block 5 — Your homework */}
          <div className="rounded-[14px] border border-border bg-card p-6">
            <div className="section-label">YOUR HOMEWORK</div>
            <h2 className="mt-1 font-display text-[18px] font-bold leading-tight text-foreground">
              Week {week} assignment
            </h2>

            {/* The prompt + resources are always shown (Part A #5) */}
            <div className="mt-3 rounded-md border border-border bg-background p-4">
              <p className="text-[15px] text-foreground">{content.homeworkPrompt}</p>
              {content.resources.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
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

            {/* The submission form is locked until a coaching call is booked or a manual unlock */}
            {!formUnlocked ? (
              <div className="mt-4 flex items-center gap-2 rounded-md border border-border bg-background px-4 py-3 text-sm text-muted-foreground">
                <Lock className="h-4 w-4" strokeWidth={1.5} />
                Book this week's coaching call to unlock submission.
                {student.manualUnlock?.week === week && (
                  <span className="ml-1">— or your CSM has unlocked it for you.</span>
                )}
              </div>
            ) : homeworkSubmitted || alreadySubmitted ? (
              <SubmittedState
                studentId={studentId}
                week={week}
                hw={hw}
                lastWin={student.wins?.filter((w) => w.week === week).slice(-1)[0]?.text}
                onSubmitCheckin={(rating, m1, m2) =>
                  submitCheckin(studentId, week, rating, m1, m2)
                }
              />
            ) : (
              <HomeworkForm
                studentId={studentId}
                week={week}
                onSubmit={(data) => submitHomework(studentId, week, data)}
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}

function SharedCallNote({
  student,
  coachName,
  week,
}: {
  student: Student;
  coachName: string | undefined;
  week: number;
}) {
  const note = student.sessionNotes
    .filter((n) => n.week === week && n.sharedSummary)
    .sort((a, b) => b.at.localeCompare(a.at))[0];
  if (!note?.sharedSummary) return null;
  const coachFirst = coachName?.split(" ")[0] ?? "your coach";
  return (
    <div className="rounded-md border border-border bg-background p-4">
      <div className="section-label">FROM YOUR CALL</div>
      <h3 className="mt-1 font-display text-[16px] font-bold leading-tight text-foreground">
        From your call with {coachFirst}
      </h3>
      <p className="mt-2 text-[15px] leading-relaxed text-foreground">{note.sharedSummary}</p>
      {note.actionItems && note.actionItems.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {note.actionItems.map((a, i) => (
            <li key={i} className="flex gap-2 text-[14px] text-foreground">
              <span className="tabular-nums text-muted-foreground">{i + 1}.</span>
              {a}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function SubmittedState({
  week,
  hw,
  onSubmitCheckin,
  onSaveReflection,
}: {
  week: number;
  hw: HomeworkSubmission | undefined;
  onSubmitCheckin: (rating: number) => void;
  onSaveReflection: (reflection: string) => void;
}) {
  const feedbackReady = hw?.reviewStatus === "Feedback ready";
  return (
    <div className="mt-4 space-y-4">
      <div className="flex items-center gap-2 rounded-md border border-border border-l-[3px] border-l-primary bg-card px-4 py-3 text-sm font-medium text-foreground">
        <CheckCircle2 className="h-4 w-4 text-primary" strokeWidth={1.5} />
        Submitted. Your coach will review it within 48 hours.
      </div>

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

      {/* Weekly reflection — Level 3 */}
      <WeeklyReflection existing={hw?.weeklyReflection} onSave={onSaveReflection} />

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
      <p className="mt-2 text-[13px] text-muted-foreground">
        Skip if you'd rather not — it never blocks your progress.
      </p>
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
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {slots.map((slot) => (
        <button key={slot} onClick={() => onBook(slot)} className="slot-btn tabular-nums">
          {slot}
        </button>
      ))}
    </div>
  );
}

function TimeRequestLink({
  onSubmitted,
}: {
  onSubmitted: (preferred: string, note: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [preferred, setPreferred] = useState("");
  const [note, setNote] = useState("");
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <div className="mt-3 flex items-center gap-2 rounded-md border border-border bg-background px-4 py-3 text-[13px] text-muted-foreground">
        <CheckCircle2 className="h-4 w-4 text-primary" strokeWidth={1.5} />
        Request sent. Your CSM will get back to you within 1 business day.
      </div>
    );
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="mt-3 text-[13px] text-muted-foreground underline underline-offset-2 transition-colors hover:text-foreground"
      >
        None of these work? Request another time
      </button>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!preferred.trim()) return;
        onSubmitted(preferred.trim(), note.trim());
        setSent(true);
      }}
      className="mt-4 space-y-3 rounded-md border border-border bg-background p-4"
    >
      <div>
        <label className="mb-1 block text-sm font-medium text-foreground">
          Preferred days/times
        </label>
        <input
          value={preferred}
          onChange={(e) => setPreferred(e.target.value)}
          placeholder="e.g. Weekday mornings, or after 3 PM"
          className="w-full rounded-md border border-input bg-card px-3 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
          required
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-foreground">Note (optional)</label>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          placeholder="Anything else we should know?"
          className="w-full rounded-md border border-input bg-card px-3 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
        />
      </div>
      <button type="submit" className="btn-primary w-full sm:w-auto">
        Send request
        <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
      </button>
    </form>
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
      <Link
        to="/portal/week/$week"
        params={{ week: String(currentWeek) }}
        className="btn-primary mt-6"
      >
        Go to Week {currentWeek}
        <ChevronRight className="ml-1.5 h-4 w-4" strokeWidth={1.5} />
      </Link>
    </div>
  );
}

function HomeworkForm({
  studentId,
  week,
  onSubmit,
}: {
  studentId: string;
  week: number;
  onSubmit: (data: {
    written: string;
    link: string;
    stuckOn: string;
    fileName?: string | undefined;
  }) => void;
}) {
  const draftKey = `hw-draft-${studentId}-${week}`;
  const [written, setWritten] = useState("");
  const [link, setLink] = useState("");
  const [stuckOn, setStuckOn] = useState("");
  const [fileName, setFileName] = useState<string | undefined>(undefined);
  const [submitted, setSubmitted] = useState(false);
  const [restored, setRestored] = useState(false);

  // Restore autosaved draft on mount
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem(draftKey);
      if (raw) {
        const draft = JSON.parse(raw) as { written?: string; link?: string; stuckOn?: string };
        if (draft.written || draft.link || draft.stuckOn) {
          setWritten(draft.written ?? "");
          setLink(draft.link ?? "");
          setStuckOn(draft.stuckOn ?? "");
          setRestored(true);
        }
      }
    } catch {
      // ignore
    }
  }, [draftKey]);

  // Debounced autosave
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!written && !link && !stuckOn) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(draftKey, JSON.stringify({ written, link, stuckOn }));
      } catch {
        // ignore
      }
    }, 800);
    return () => clearTimeout(t);
  }, [draftKey, written, link, stuckOn]);

  if (submitted) {
    return (
      <div className="mt-4 flex items-center gap-2 rounded-md border border-border border-l-[3px] border-l-primary bg-card px-4 py-3 text-sm font-medium text-foreground">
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
        try {
          localStorage.removeItem(draftKey);
        } catch {
          // ignore
        }
      }}
      className="mt-4 space-y-5"
    >
      {restored && (
        <p className="text-[13px] text-muted-foreground">Restored your draft from last time.</p>
      )}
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

      <button type="submit" className="btn-primary w-full sm:w-auto">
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
