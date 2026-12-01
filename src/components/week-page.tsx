import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  Link as LinkIcon,
  Upload,
  Lock,
  Send,
  ChevronRight,
  Video,
  Download,
  Clock,
  ArrowRight,
  CalendarClock,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { getWeekContentFor, totalWeeksFor } from "@/lib/program-data";
import { weekLocked, homeworkFormUnlocked } from "@/lib/metrics";
import { useI18n } from "@/lib/i18n";
import type { WeekStatus, Student } from "@/lib/types";
import { SubmittedState } from "@/components/submitted-state";
import { BookingSlots } from "@/components/booking-slots";
import { publicConfig } from "@/lib/config";
import { paymentsClearForBooking } from "@/lib/payments";
import { csmCallGate } from "@/lib/csm-calls";

const STATUS_KEYS: Record<WeekStatus, string> = {
  "Ready to Book": "week.status.readyToBook",
  "Call Booked": "week.status.callBooked",
  "Homework Open": "week.status.homeworkOpen",
  "Homework Submitted": "week.status.submitted",
  Complete: "week.status.complete",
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
  const { t } = useI18n();
  const student = getStudent(studentId);
  const content = getWeekContentFor(week, student?.programKey);

  if (!student) {
    return <div className="text-muted-foreground">{t("common.notFound")}</div>;
  }

  const coach = state.staff.find((x) => x.id === student.coachId);
  const sharedCallNote = student.sessionNotes
    .filter((n) => n.week === week && (n.sharedSummary || n.recordingUrl))
    .sort((a, b) => b.at.localeCompare(a.at))[0];

  const locked = weekLocked(student, week);
  const isCurrent = week === student.currentWeek;
  const formUnlocked = homeworkFormUnlocked(student, week);
  const homeworkSubmitted = isCurrent && student.weekStatus === "Homework Submitted";
  const alreadySubmitted = !!student.homework[week];
  const hw = student.homework[week];
  const timeRequested = isCurrent && !!student.timeRequest && !student.timeRequest.resolvedAt;

  // Booking gates (audit items A2, A3, A4). The next coaching session can be
  // booked only when: homework for the current week is submitted (weekLocked
  // enforces this), any mandatory CSM call for this week has happened or been
  // waived, and payments are clear (when the payment gate is enabled).
  const csmGate = isCurrent ? csmCallGate(student) : null;
  const paymentGate = isCurrent
    ? paymentsClearForBooking(student, publicConfig.paymentBookingGate)
    : { clear: true };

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
        {t("week.backToProgram")}
      </Link>

      {/* Block 1 — About this week */}
      <div className="rounded-[14px] border border-border bg-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="section-label">
              {t("common.weekLabel")} {week} {t("common.ofLabel")}{" "}
              {totalWeeksFor(student?.programKey)}
            </div>
            <h1 className="mt-2 font-display text-[24px] font-extrabold leading-tight text-foreground">
              {content.title}
            </h1>
            <p className="mt-2 max-w-xl text-[15px] text-muted-foreground">{content.goal}</p>
          </div>
          {isCurrent && (
            <span className="flex items-center gap-2 text-[13px] font-semibold text-foreground">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: "var(--signal)" }} />
              {t(STATUS_KEYS[student.weekStatus])}
            </span>
          )}
        </div>
      </div>

      {locked ? (
        <LockedNotice week={week} currentWeek={student.currentWeek} t={t} />
      ) : (
        <>
          {/* Block 2 — Lesson */}
          {content.lesson && (
            <div className="week-in rounded-[14px] border border-border bg-card p-6">
              <div className="section-label">{t("week.lessonLabel")}</div>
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
              ) : (
                <div className="mt-4 flex items-center gap-2 rounded-[10px] border border-border bg-background px-4 py-3 text-[14px] text-muted-foreground">
                  <Video className="h-[18px] w-[18px]" strokeWidth={1.75} />
                  {t("week.videoComingSoon")}
                </div>
              )}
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
              <div className="section-label">{t("week.materialsLabel")}</div>
              <div className="mt-4 flex flex-wrap gap-2">
                {content.materials
                  ?.filter((m) => m.url)
                  .map((m) => (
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
                {content.materials
                  ?.filter((m) => !m.url)
                  .map((m) => (
                    <span
                      key={m.label}
                      className="inline-flex items-center gap-2 rounded-[6px] border border-dashed border-border bg-background px-4 py-2.5 text-[15px] font-medium text-muted-foreground"
                    >
                      <Clock className="h-[18px] w-[18px]" strokeWidth={1.75} />
                      {m.label} · {t("week.comingSoon")}
                    </span>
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
            <div className="section-label">{t("week.bookCallLabel")}</div>
            <h2 className="mt-1 font-display text-[18px] font-bold leading-tight text-foreground">
              {t("week.bookWithCoach")}{" "}
              {(student.coachId && t("common.yourCoachLower")) || t("common.yourCoachLower")}
            </h2>
            <p className="mt-2 text-[15px] text-muted-foreground">{t("week.routesToCoach")}</p>

            {student.bookedCall && student.bookedCall.week === week ? (
              <div className="mt-4 space-y-3">
                <div className="flex items-center gap-2 rounded-md border border-border border-l-[3px] border-l-primary bg-card px-4 py-3 text-sm font-medium text-foreground">
                  <CheckCircle2 className="h-4 w-4 text-primary" strokeWidth={1.5} />
                  {t("week.callBooked")}
                </div>
                {student.bookedCall.videoLink ? (
                  <a
                    href={student.bookedCall.videoLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-[6px] border border-border bg-card px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-foreground"
                  >
                    <Video className="h-[18px] w-[18px]" strokeWidth={1.5} />
                    {t("sessions.joinVideoCall")}
                    <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
                  </a>
                ) : (
                  <div className="flex items-center gap-2 rounded-md border border-border bg-background px-4 py-3 text-[13px] text-muted-foreground">
                    <CalendarClock className="h-[18px] w-[18px]" strokeWidth={1.5} />
                    {t("week.joinInCalendarInvite")}
                  </div>
                )}
              </div>
            ) : timeRequested ? (
              <div className="mt-4 flex items-center gap-2 rounded-md border border-border bg-background px-4 py-3 text-sm text-muted-foreground">
                <Clock className="h-4 w-4" strokeWidth={1.5} />
                {t("week.timeRequested")}
              </div>
            ) : csmGate ? (
              <div className="mt-4 space-y-3">
                <BookingGateNotice
                  icon={<CalendarClock className="h-4 w-4" strokeWidth={1.5} />}
                  title={`${csmGate.label} required first`}
                  body={`Your ${csmGate.label.toLowerCase()} needs to happen before you can book Week ${week}. Your Customer Success Manager will arrange it — or book it from your Sessions page.`}
                />
              </div>
            ) : !paymentGate.clear ? (
              <div className="mt-4 space-y-3">
                <BookingGateNotice
                  icon={<Lock className="h-4 w-4" strokeWidth={1.5} />}
                  title="Payments up to date required"
                  body={paymentGate.reason ?? "Settle your instalment to book your next session."}
                />
              </div>
            ) : (
              <div className="mt-4">
                <BookingSlots
                  student={student}
                  week={week}
                  onBook={(slot, videoLink) => bookCoachingCall(studentId, week, slot, videoLink)}
                />
                <TimeRequestLink
                  onSubmitted={(preferred, note) =>
                    requestCoachingTime(studentId, week, preferred, note)
                  }
                  t={t}
                />
              </div>
            )}
          </div>

          {/* Shared call summary + recording — shown whenever the coach logs a
              shared summary or a recording link for this week */}
          {(sharedCallNote?.sharedSummary || sharedCallNote?.recordingUrl) && (
            <SharedCallNote student={student} coachName={coach?.name} week={week} t={t} />
          )}

          {/* Block 5 — Your homework */}
          <div className="rounded-[14px] border border-border bg-card p-6">
            <div className="section-label">{t("week.homeworkLabel")}</div>
            <h2 className="mt-1 font-display text-[18px] font-bold leading-tight text-foreground">
              {t("common.week")} {week} {t("week.assignmentSuffix")}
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
                {t("week.bookToUnlock")}
                {student.manualUnlock?.week === week && (
                  <span className="ml-1">{t("week.csmUnlocked")}</span>
                )}
              </div>
            ) : homeworkSubmitted || alreadySubmitted ? (
              <SubmittedState
                studentId={studentId}
                week={week}
                hw={hw}
                lastWin={student.wins?.filter((w) => w.week === week).slice(-1)[0]?.text}
                onSubmitCheckin={(rating, m1, m2) => submitCheckin(studentId, week, rating, m1, m2)}
              />
            ) : (
              <HomeworkForm
                studentId={studentId}
                week={week}
                onSubmit={(data) => submitHomework(studentId, week, data)}
                t={t}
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
  t,
}: {
  student: Student;
  coachName: string | undefined;
  week: number;
  t: (key: string, fallback?: string) => string;
}) {
  const note = student.sessionNotes
    .filter((n) => n.week === week && (n.sharedSummary || n.recordingUrl))
    .sort((a, b) => b.at.localeCompare(a.at))[0];
  if (!note?.sharedSummary && !note?.recordingUrl) return null;
  const coachFirst = coachName?.split(" ")[0] ?? t("common.yourCoachLower");
  return (
    <div className="rounded-md border border-border bg-background p-4">
      <div className="section-label">{t("week.fromYourCall")}</div>
      <h3 className="mt-1 font-display text-[16px] font-bold leading-tight text-foreground">
        {t("week.fromCallWith")} {coachFirst}
      </h3>
      {note.recordingUrl && (
        <a
          href={note.recordingUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-flex items-center gap-2 rounded-[6px] border border-border bg-card px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-foreground"
        >
          <Video className="h-[18px] w-[18px]" strokeWidth={1.5} />
          {t("week.watchRecording")}
          <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
        </a>
      )}
      {note.sharedSummary && (
        <p className="mt-3 text-[15px] leading-relaxed text-foreground">{note.sharedSummary}</p>
      )}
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

function TimeRequestLink({
  onSubmitted,
  t,
}: {
  onSubmitted: (preferred: string, note: string) => void;
  t: (key: string, fallback?: string) => string;
}) {
  const [open, setOpen] = useState(false);
  const [preferred, setPreferred] = useState("");
  const [note, setNote] = useState("");
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <div className="mt-3 flex items-center gap-2 rounded-md border border-border bg-background px-4 py-3 text-[13px] text-muted-foreground">
        <CheckCircle2 className="h-4 w-4 text-primary" strokeWidth={1.5} />
        {t("week.requestSent")}
      </div>
    );
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="mt-3 text-[13px] text-muted-foreground underline underline-offset-2 transition-colors hover:text-foreground"
      >
        {t("week.noneWork")}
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
          {t("week.preferredTimes")}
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
        <label className="mb-1 block text-sm font-medium text-foreground">
          {t("week.noteOptional")}
        </label>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          placeholder="Anything else we should know?"
          className="w-full rounded-md border border-input bg-card px-3 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
        />
      </div>
      <button type="submit" className="btn-primary w-full sm:w-auto">
        {t("week.sendRequest")}
        <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
      </button>
    </form>
  );
}

function LockedNotice({
  week,
  currentWeek,
  t,
}: {
  week: number;
  currentWeek: number;
  t: (key: string, fallback?: string) => string;
}) {
  return (
    <div className="rounded-[14px] border border-border bg-card p-12 text-center">
      <Lock className="mx-auto h-8 w-8 text-locked" strokeWidth={1.5} />
      <h2 className="mt-4 font-display text-xl font-extrabold text-foreground">
        {t("common.week")} {week} {t("week.isLocked")}
      </h2>
      <p className="mt-2 text-[15px] text-muted-foreground">
        {t("week.completeWeekFirst")} {currentWeek} {t("week.currentlyOn")} {currentWeek}.
      </p>
      <Link
        to="/portal/week/$week"
        params={{ week: String(currentWeek) }}
        className="btn-primary mt-6"
      >
        {t("week.goToWeek")} {currentWeek}
        <ChevronRight className="ml-1.5 h-4 w-4" strokeWidth={1.5} />
      </Link>
    </div>
  );
}

function BookingGateNotice({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <div className="flex items-start gap-2.5 rounded-md border border-border bg-background px-4 py-3 text-sm">
      <span className="mt-0.5 flex-none text-muted-foreground">{icon}</span>
      <div>
        <div className="font-medium text-foreground">{title}</div>
        <p className="mt-0.5 text-[13px] text-muted-foreground">{body}</p>
      </div>
    </div>
  );
}

function HomeworkForm({
  studentId,
  week,
  onSubmit,
  t,
}: {
  studentId: string;
  week: number;
  onSubmit: (data: {
    written: string;
    link: string;
    stuckOn: string;
    fileName?: string | undefined;
  }) => void;
  t: (key: string, fallback?: string) => string;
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
    const t2 = setTimeout(() => {
      try {
        localStorage.setItem(draftKey, JSON.stringify({ written, link, stuckOn }));
      } catch {
        // ignore
      }
    }, 800);
    return () => clearTimeout(t2);
  }, [draftKey, written, link, stuckOn]);

  if (submitted) {
    return (
      <div className="state-fade mt-4 flex items-center gap-2 rounded-md border border-border border-l-[3px] border-l-primary bg-card px-4 py-3 text-sm font-medium text-foreground">
        <CheckCircle2 className="h-4 w-4 text-primary" strokeWidth={1.5} />
        {t("week.submitted")}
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
      {restored && <p className="text-[13px] text-muted-foreground">{t("week.restoredDraft")}</p>}
      <Field label={t("week.writtenAnswer")} required>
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
        <Field label={t("week.fileUpload")}>
          <label className="flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-input bg-background px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:border-primary">
            <Upload className="h-4 w-4" strokeWidth={1.5} />
            {fileName ?? t("week.chooseFile")}
            <input
              type="file"
              className="hidden"
              onChange={(e) => setFileName(e.target.files?.[0]?.name ?? undefined)}
            />
          </label>
        </Field>
        <Field label={t("week.linkLabel")}>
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

      <Field label={t("week.stuckOn")}>
        <textarea
          value={stuckOn}
          onChange={(e) => setStuckOn(e.target.value)}
          rows={3}
          placeholder={t("week.stuckPlaceholder")}
          className="w-full rounded-md border border-input bg-background px-3 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
        />
      </Field>

      <button type="submit" className="btn-primary w-full sm:w-auto">
        <Send className="mr-1.5 h-4 w-4" strokeWidth={1.5} />
        {t("common.submitHomework")}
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
