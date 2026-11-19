import type { Student, HomeworkSubmission } from "./types";
import { daysSince } from "./demo-store";
import { FEEDBACK_TURNAROUND_HOURS } from "./metrics";

/** 48-hour countdown state for a pending homework review. */
export function feedbackDueState(hw: HomeworkSubmission): {
  label: string;
  state: "normal" | "urgent" | "overdue";
} {
  if (hw.reviewStatus === "Feedback ready" && hw.coachFeedback) {
    return { label: "Feedback sent", state: "normal" };
  }
  const hoursElapsed = (Date.now() - new Date(hw.submittedAt).getTime()) / 3600000;
  const hoursLeft = FEEDBACK_TURNAROUND_HOURS - hoursElapsed;
  if (hoursLeft <= 0) {
    const daysLate = Math.max(1, Math.ceil(-hoursLeft / 24));
    return { label: `Overdue by ${daysLate}d`, state: "overdue" };
  }
  const rounded = Math.round(hoursLeft);
  return { label: `Due in ${rounded}h`, state: hoursLeft < 12 ? "urgent" : "normal" };
}

/** Compact call-prep summary, shared by the coach Today list and the student page. */
export interface CallPrep {
  lastCheckin: { week: number; rating: number } | null;
  stuckOn: string | null;
  lastFeedback: { week: number; read: boolean; at: string } | null;
  lastNote: {
    week: number;
    outcome: string;
    progress: string;
    firstLine: string;
    at: string;
  } | null;
  daysOnWeek: number;
}

export function callPrep(s: Student): CallPrep {
  const checkins = s.feedbackRatings
    .filter((f) => f.source === "weekly_checkin")
    .sort((a, b) => b.at.localeCompare(a.at));
  const lastCheckin = checkins[0]
    ? { week: checkins[0].week ?? 0, rating: checkins[0].rating }
    : null;

  const homeworks = Object.values(s.homework).sort((a, b) => b.week - a.week);
  const stuckOn = homeworks.find((h) => h.stuckOn)?.stuckOn ?? null;

  const feedbacks = homeworks
    .filter((h) => h.coachFeedback && h.feedbackAt)
    .sort((a, b) => (b.feedbackAt ?? "").localeCompare(a.feedbackAt ?? ""));
  const lastFb = feedbacks[0];
  const lastFeedback =
    lastFb && lastFb.feedbackAt
      ? {
          week: lastFb.week,
          read: !!(lastFb.feedbackViewedAt && lastFb.feedbackViewedAt >= lastFb.feedbackAt),
          at: lastFb.feedbackAt,
        }
      : null;

  const notes = [...s.sessionNotes].sort((a, b) => b.at.localeCompare(a.at));
  const lastN = notes[0];
  const lastNote = lastN
    ? {
        week: lastN.week,
        outcome: lastN.outcome,
        progress: lastN.progress,
        firstLine: lastN.notes.split("\n")[0]?.slice(0, 120) ?? "",
        at: lastN.at,
      }
    : null;

  return {
    lastCheckin,
    stuckOn,
    lastFeedback,
    lastNote,
    daysOnWeek: daysSince(s.weekStartedDate),
  };
}

export interface CoachTodayLists {
  feedback: {
    studentId: string;
    studentName: string;
    week: number;
    submittedAt: string;
    due: ReturnType<typeof feedbackDueState>;
  }[];
  calls: {
    studentId: string;
    studentName: string;
    week: number;
    at: string;
    slot: string;
    videoLink: string;
    prep: CallPrep;
  }[];
  overdueNotes: {
    studentId: string;
    studentName: string;
    week: number;
    at: string;
    slot: string;
  }[];
  nextCall: {
    studentId: string;
    studentName: string;
    week: number;
    at: string;
    slot: string;
    videoLink: string;
  } | null;
}

/** Build the coach's three Today lists from their roster. Paused students excluded. */
export function coachTodayQueue(students: Student[]): CoachTodayLists {
  const active = students.filter((s) => s.programStatus !== "paused");
  const feedback: CoachTodayLists["feedback"] = [];
  const calls: CoachTodayLists["calls"] = [];
  const overdueNotes: CoachTodayLists["overdueNotes"] = [];
  const now = Date.now();
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);

  for (const s of active) {
    for (const hw of Object.values(s.homework)) {
      if (hw.reviewStatus === "Submitted" && !hw.coachFeedback) {
        feedback.push({
          studentId: s.id,
          studentName: s.name,
          week: hw.week,
          submittedAt: hw.submittedAt,
          due: feedbackDueState(hw),
        });
      }
    }

    if (s.bookedCall && s.bookedCall.at) {
      const callAt = new Date(s.bookedCall.at).getTime();
      const hasNoteForWeek = s.sessionNotes.some((n) => n.week === s.bookedCall!.week);
      if (callAt >= startOfToday.getTime() && callAt <= endOfToday.getTime()) {
        calls.push({
          studentId: s.id,
          studentName: s.name,
          week: s.bookedCall.week,
          at: s.bookedCall.at,
          slot: s.bookedCall.slot,
          videoLink: s.bookedCall.videoLink,
          prep: callPrep(s),
        });
      } else if (callAt < now && !hasNoteForWeek) {
        overdueNotes.push({
          studentId: s.id,
          studentName: s.name,
          week: s.bookedCall.week,
          at: s.bookedCall.at,
          slot: s.bookedCall.slot,
        });
      }
    }
  }

  feedback.sort((a, b) => new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime());
  calls.sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
  overdueNotes.sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());

  const upcoming = active
    .filter((s) => s.bookedCall?.at && new Date(s.bookedCall.at).getTime() > now)
    .sort((a, b) => new Date(a.bookedCall!.at!).getTime() - new Date(b.bookedCall!.at!).getTime());
  const nextCall =
    calls.length === 0 && upcoming[0]
      ? {
          studentId: upcoming[0].id,
          studentName: upcoming[0].name,
          week: upcoming[0].bookedCall!.week,
          at: upcoming[0].bookedCall!.at!,
          slot: upcoming[0].bookedCall!.slot,
          videoLink: upcoming[0].bookedCall!.videoLink,
        }
      : null;

  return { feedback, calls, overdueNotes, nextCall };
}

export interface UpcomingCall {
  studentId: string;
  studentName: string;
  week: number;
  at: string;
  slot: string;
  videoLink: string;
  prep: CallPrep;
}

/** All upcoming coaching calls for a roster, soonest first. Paused excluded. */
export function coachUpcomingCalls(students: Student[]): UpcomingCall[] {
  const now = Date.now();
  const calls: UpcomingCall[] = [];
  for (const s of students) {
    if (s.programStatus === "paused") continue;
    if (s.bookedCall?.at && new Date(s.bookedCall.at).getTime() >= now) {
      calls.push({
        studentId: s.id,
        studentName: s.name,
        week: s.bookedCall.week,
        at: s.bookedCall.at,
        slot: s.bookedCall.slot,
        videoLink: s.bookedCall.videoLink,
        prep: callPrep(s),
      });
    }
  }
  return calls.sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
}
