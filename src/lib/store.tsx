import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { trackCrmEvent } from "./crm.functions";
import {
  loadState,
  saveState,
  freshDemoState,
  resetState,
  daysSince,
  slotToIso,
} from "./demo-store";
import type { Student, Staff, CallOutcome, ProgressRating } from "./types";
import type { DemoState } from "./demo-store";
import { TOTAL_WEEKS } from "./program-data";

import { makeVideoLink } from "./config";
import { applyRequestPause, applyDecidePauseRequest, applyCompleteOnboarding } from "./pause-store";

interface StoreCtx {
  state: DemoState;
  reset: () => void;
  getStudent: (id: string) => Student | undefined;
  bookCoachingCall: (studentId: string, week: number, slot: string) => void;
  bookCsmCall: (studentId: string, slot: string) => void;
  submitHomework: (
    studentId: string,
    week: number,
    data: { written: string; link: string; stuckOn: string; fileName?: string | undefined },
  ) => void;
  submitCheckin: (studentId: string, week: number, rating: number) => void;
  addCoachFeedback: (studentId: string, week: number, feedback: string) => void;
  submitFeedback: (
    studentId: string,
    week: number,
    rating: number,
    clear: string,
    comment: string,
  ) => void;
  logSessionNote: (
    studentId: string,
    week: number,
    outcome: CallOutcome,
    progress: ProgressRating,
    notes: string,
    shared?: { summary: string; actionItems: string[] } | undefined,
  ) => void;
  logIntervention: (
    studentId: string,
    reason: string,
    action: string,
    outcome: string,
    followUp?: string,
    shareWithCoach?: boolean,
  ) => void;
  markRecovery: (studentId: string) => void;
  stampLogin: (studentId: string) => void;
  markFeedbackViewed: (studentId: string, week: number) => void;
  requestCoachingTime: (
    studentId: string,
    week: number,
    preferredTimes: string,
    note: string,
  ) => void;
  manualUnlockHomework: (studentId: string, week: number, reason: string) => void;
  setCoachFlag: (studentId: string, note: string, coachId: string) => void;
  resolveCoachFlag: (studentId: string, resolutionNote?: string) => void;
  setProgramStatus: (studentId: string, status: "active" | "paused", until?: string) => void;
  setAnnouncement: (text: string, activeUntil: string) => void;
  clearAnnouncement: () => void;
  /** Level 2: student requests a program pause. */
  requestPause: (studentId: string, reason: string, resumeDate: string) => void;
  /** Level 2: CSM/admin approves or denies a pause request. */
  decidePauseRequest: (
    studentId: string,
    decision: "approved" | "denied",
    csmId: string,
    note?: string,
  ) => void;
  /** Level 2: mark first-login onboarding complete. */
  completeOnboarding: (studentId: string) => void;
  onboardStudent: (input: {
    name: string;
    email: string;
    phone: string;
    program: string;
    startDate: string;
    goal: string;
    coachId: string;
    csmId: string;
    whatsappLink: string;
  }) => void;
  onboardStaff: (input: { name: string; email: string; role: "coach" | "csm" }) => void;
}

const Ctx = createContext<StoreCtx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DemoState>(() => freshDemoState());
  const track = useServerFn(trackCrmEvent);

  useEffect(() => {
    setState(loadState());
  }, []);

  const fire = (student: Student, eventKey: string, fields: Record<string, string>) => {
    track({
      data: {
        eventKey,
        contactEmail: student.email,
        contactName: student.name,
        contactPhone: student.phone,
        fields,
      },
    }).catch(() => {});
  };

  const getStudent = (id: string) => state.students.find((s) => s.id === id);

  const updateStudent = (id: string, fn: (s: Student) => Student) => {
    setState((prev) => {
      const next: DemoState = {
        ...prev,
        students: prev.students.map((s) => (s.id === id ? fn(s) : s)),
      };
      saveState(next);
      return next;
    });
  };

  const bookCoachingCall: StoreCtx["bookCoachingCall"] = (id, week, slot) => {
    const s = state.students.find((x) => x.id === id);
    if (!s) return;
    if (s.weekStatus !== "Ready to Book") return;
    const videoLink = makeVideoLink(id, week);
    updateStudent(id, (s) => ({
      ...s,
      weekStatus: "Call Booked",
      lastActivityDate: new Date().toISOString(),
      bookedCall: { week, slot, videoLink, at: slotToIso(slot) },
      sessionNotes: s.sessionNotes,
      // Auto-resolve an open time request when a coaching call is booked (Part B1).
      timeRequest:
        s.timeRequest && !s.timeRequest.resolvedAt
          ? { ...s.timeRequest, resolvedAt: new Date().toISOString() }
          : (s.timeRequest ?? null),
    }));
    fire(s, "coaching_call_booked", {
      week: String(week),
      slot,
      coachId: s.coachId,
      videoLink,
    });
  };

  const bookCsmCall: StoreCtx["bookCsmCall"] = (id, slot) => {
    const s = state.students.find((x) => x.id === id);
    if (!s) return;
    fire(s, "csm_call_booked", { slot, csmId: s.csmId });
  };

  const submitHomework: StoreCtx["submitHomework"] = (id, week, data) => {
    const s = state.students.find((x) => x.id === id);
    if (!s) return;
    const nowIso = new Date().toISOString();
    let recovered = false;
    updateStudent(id, (s) => {
      const wasRed = s.healthStatus === "Red";
      const wasYellowOrRed = s.healthStatus !== "Green";
      const nextWeek = s.currentWeek + 1;
      const completed = s.weeksCompleted + 1;
      let health = s.healthStatus;
      let reason = s.healthReason;
      let recoveredCount = s.recoveredCount;
      if (wasYellowOrRed) {
        health = "Green";
        reason = "";
        if (wasRed) {
          recoveredCount += 1;
          recovered = true;
        }
      }
      return {
        ...s,
        weekStatus: nextWeek > TOTAL_WEEKS ? "Complete" : "Ready to Book",
        currentWeek: nextWeek > TOTAL_WEEKS ? TOTAL_WEEKS : nextWeek,
        weeksCompleted: completed,
        weekStartedDate: nowIso,
        lastActivityDate: nowIso,
        bookedCall: null,
        healthStatus: health,
        healthReason: reason,
        recoveredCount,
        atRiskSince: health === "Green" ? null : s.atRiskSince,
        homework: {
          ...s.homework,
          [week]: {
            week,
            written: data.written,
            link: data.link,
            stuckOn: data.stuckOn,
            fileName: data.fileName ?? undefined,
            submittedAt: nowIso,
            reviewStatus: "Submitted",
          },
        },
        pipelineStage:
          nextWeek > TOTAL_WEEKS ? "Completed" : `Week ${Math.min(nextWeek, TOTAL_WEEKS)}`,
      };
    });
    fire(s, "homework_submitted", {
      week: String(week),
      weeksCompleted: String(s.weeksCompleted + 1),
    });
    if (recovered) {
      fire(s, "student_recovered", { from: "Red", to: "Green" });
    }
    if (s.currentWeek + 1 > TOTAL_WEEKS) {
      fire(s, "program_complete", { weeksCompleted: String(s.weeksCompleted + 1) });
    }
  };

  const submitCheckin: StoreCtx["submitCheckin"] = (id, week, rating) => {
    const s = state.students.find((x) => x.id === id);
    if (!s) return;
    const nowIso = new Date().toISOString();
    updateStudent(id, (s) => {
      const ratings = [
        ...s.feedbackRatings,
        { rating, source: "weekly_checkin" as const, at: nowIso, week },
      ];
      const avg =
        Math.round((ratings.reduce((a, b) => a + b.rating, 0) / ratings.length) * 10) / 10;
      let health = s.healthStatus;
      let reason = s.healthReason;
      let atRisk = s.atRiskSince;
      if (rating <= 2) {
        health = "Red";
        reason = `Low check-in rating (${rating}/5)`;
        atRisk = nowIso;
      }
      return {
        ...s,
        lastSessionRating: rating,
        avgSessionRating: avg,
        feedbackRatings: ratings,
        lastActivityDate: nowIso,
        healthStatus: health,
        healthReason: reason,
        atRiskSince: atRisk,
      };
    });
    fire(s, "feedback_received", {
      week: String(week),
      rating: String(rating),
      source: "weekly_checkin",
      lowFlag: rating <= 2 ? "true" : "false",
    });
  };

  const addCoachFeedback: StoreCtx["addCoachFeedback"] = (id, week, feedback) => {
    const s = state.students.find((x) => x.id === id);
    if (!s) return;
    const nowIso = new Date().toISOString();
    updateStudent(id, (s) => {
      const hw = s.homework[week];
      if (!hw) return s;
      return {
        ...s,
        homework: {
          ...s.homework,
          [week]: {
            ...hw,
            reviewStatus: "Feedback ready",
            coachFeedback: feedback,
            feedbackAt: nowIso,
          },
        },
        lastActivityDate: nowIso,
      };
    });
    fire(s, "feedback_ready", { week: String(week) });
  };

  const submitFeedback: StoreCtx["submitFeedback"] = (id, week, rating, clear, comment) => {
    const s = state.students.find((x) => x.id === id);
    if (!s) return;
    const nowIso = new Date().toISOString();
    updateStudent(id, (s) => {
      const ratings = [...s.feedbackRatings, { rating, source: "session" as const, at: nowIso }];
      const avg =
        Math.round((ratings.reduce((a, b) => a + b.rating, 0) / ratings.length) * 10) / 10;
      let health = s.healthStatus;
      let reason = s.healthReason;
      let atRisk = s.atRiskSince;
      if (rating <= 2) {
        health = "Red";
        reason = `Low session rating (${rating}/5)`;
        atRisk = nowIso;
      }
      return {
        ...s,
        lastSessionRating: rating,
        avgSessionRating: avg,
        feedbackRatings: ratings,
        lastActivityDate: nowIso,
        healthStatus: health,
        healthReason: reason,
        atRiskSince: atRisk,
      };
    });
    fire(s, "feedback_received", {
      week: String(week),
      rating: String(rating),
      source: "session",
      clear,
      lowFlag: rating <= 2 ? "true" : "false",
    });
  };

  const logSessionNote: StoreCtx["logSessionNote"] = (
    id,
    week,
    outcome,
    progress,
    notes,
    shared,
  ) => {
    const s = state.students.find((x) => x.id === id);
    if (!s) return;
    const hasShared = !!(shared && shared.summary.trim().length > 0);
    const cleanedItems = (shared?.actionItems ?? [])
      .map((a) => a.trim())
      .filter((a) => a.length > 0)
      .slice(0, 3);
    updateStudent(id, (s) => {
      let noShow = s.noShowCount;
      let health = s.healthStatus;
      let reason = s.healthReason;
      let atRisk = s.atRiskSince;
      if (outcome === "No-Show") {
        noShow += 1;
        if (noShow >= 2) {
          health = "Red";
          reason = `${noShow} no-shows`;
          atRisk = new Date().toISOString();
        } else if (noShow >= 1 && health === "Green") {
          health = "Yellow";
          reason = `${noShow} no-show`;
        }
      }
      if (progress === "Off Track") {
        health = "Red";
        reason = "Coach marked Off Track";
        atRisk = new Date().toISOString();
      }
      return {
        ...s,
        noShowCount: noShow,
        healthStatus: health,
        healthReason: reason,
        atRiskSince: atRisk,
        lastActivityDate: new Date().toISOString(),
        sessionNotes: [
          ...s.sessionNotes,
          {
            id: `n-${Date.now()}`,
            week,
            outcome,
            progress,
            notes,
            coachId: s.coachId,
            at: new Date().toISOString(),
            sharedSummary: hasShared ? shared!.summary.trim() : undefined,
            actionItems: hasShared && cleanedItems.length > 0 ? cleanedItems : undefined,
          },
        ],
      };
    });
    fire(s, "session_notes_logged", {
      week: String(week),
      outcome,
      progress,
      shared: hasShared ? "true" : "false",
    });
  };

  const logIntervention: StoreCtx["logIntervention"] = (
    id,
    reason,
    action,
    outcome,
    followUp,
    shareWithCoach,
  ) => {
    const s = state.students.find((x) => x.id === id);
    if (!s) return;
    updateStudent(id, (s) => ({
      ...s,
      interventions: [
        ...s.interventions,
        {
          id: `i-${Date.now()}`,
          reason,
          action,
          outcome,
          followUpDate: followUp ?? undefined,
          csmId: s.csmId,
          at: new Date().toISOString(),
          shareWithCoach: shareWithCoach ?? false,
        },
      ],
      lastActivityDate: new Date().toISOString(),
    }));
    fire(s, "intervention_logged", { reason, action, outcome });
  };

  const markRecovery: StoreCtx["markRecovery"] = (id) => {
    updateStudent(id, (s) => ({
      ...s,
      healthStatus: "Green",
      healthReason: "",
      atRiskSince: null,
      recoveredCount: s.recoveredCount + 1,
    }));
  };

  const stampLogin: StoreCtx["stampLogin"] = (id) => {
    updateStudent(id, (s) => ({
      ...s,
      lastLoginDate: new Date().toISOString(),
      lastActivityDate: new Date().toISOString(),
    }));
  };

  const markFeedbackViewed: StoreCtx["markFeedbackViewed"] = (id, week) => {
    updateStudent(id, (s) => {
      const hw = s.homework[week];
      if (!hw) return s;
      return {
        ...s,
        homework: {
          ...s.homework,
          [week]: { ...hw, feedbackViewedAt: new Date().toISOString() },
        },
      };
    });
  };

  const requestCoachingTime: StoreCtx["requestCoachingTime"] = (id, week, preferredTimes, note) => {
    const s = state.students.find((x) => x.id === id);
    if (!s) return;
    const nowIso = new Date().toISOString();
    updateStudent(id, (s) => ({
      ...s,
      timeRequest: { week, requestedAt: nowIso, preferredTimes, note },
      lastActivityDate: nowIso,
    }));
    fire(s, "coaching_time_requested", {
      week: String(week),
      preferredTimes,
      note,
      csmId: s.csmId,
    });
  };

  const manualUnlockHomework: StoreCtx["manualUnlockHomework"] = (id, week, reason) => {
    const s = state.students.find((x) => x.id === id);
    if (!s) return;
    const nowIso = new Date().toISOString();
    updateStudent(id, (s) => ({
      ...s,
      manualUnlock: { week, unlockedAt: nowIso, reason, csmId: s.csmId },
      lastActivityDate: nowIso,
    }));
    logIntervention(id, "Manual homework unlock", "CSM unlocked homework", reason);
    fire(s, "homework_manually_unlocked", {
      week: String(week),
      reason,
      csmId: s.csmId,
    });
  };

  const setCoachFlag: StoreCtx["setCoachFlag"] = (id, note, coachId) => {
    const s = state.students.find((x) => x.id === id);
    if (!s) return;
    const nowIso = new Date().toISOString();
    updateStudent(id, (s) => ({
      ...s,
      coachFlag: { note: note.trim(), flaggedAt: nowIso, flaggedBy: coachId },
    }));
    fire(s, "coach_flagged_csm", { note: note.trim(), csmId: s.csmId, coachId });
  };

  const resolveCoachFlag: StoreCtx["resolveCoachFlag"] = (id, resolutionNote) => {
    const s = state.students.find((x) => x.id === id);
    if (!s || !s.coachFlag) return;
    const note = resolutionNote?.trim() || undefined;
    updateStudent(id, (s) => ({
      ...s,
      coachFlag: {
        ...s.coachFlag!,
        resolvedAt: new Date().toISOString(),
        resolutionNote: note,
      },
    }));
    fire(s, "coach_flag_resolved", { resolutionNote: note ?? "" });
  };

  const setProgramStatus: StoreCtx["setProgramStatus"] = (id, status, until) => {
    const s = state.students.find((x) => x.id === id);
    if (!s) return;
    const nowIso = new Date().toISOString();
    updateStudent(id, (s) => {
      // When pausing, shift the current week's start date forward by the
      // pause length so the student doesn't instantly appear "behind"
      // when the pause ends.
      let weekStartedDate = s.weekStartedDate;
      if (status === "paused" && until) {
        const pauseDays = Math.max(0, (new Date(until).getTime() - Date.now()) / 86400000);
        weekStartedDate = new Date(
          new Date(s.weekStartedDate).getTime() + pauseDays * 86400000,
        ).toISOString();
      }
      return {
        ...s,
        programStatus: status,
        pausedUntil: status === "paused" ? (until ?? undefined) : undefined,
        weekStartedDate,
      };
    });
    fire(
      s,
      status === "paused" ? "program_paused" : "program_resumed",
      status === "paused" ? { until: until ?? "" } : {},
    );
  };

  const requestPause: StoreCtx["requestPause"] = (id, reason, resumeDate) => {
    const s = state.students.find((x) => x.id === id);
    if (!s) return;
    updateStudent(id, (s) => applyRequestPause(s, reason, resumeDate));
    fire(s, "pause_requested", { reason: reason.trim(), resumeDate, csmId: s.csmId });
  };

  const decidePauseRequest: StoreCtx["decidePauseRequest"] = (id, decision, csmId, note) => {
    const s = state.students.find((x) => x.id === id);
    if (!s || !s.pauseRequest) return;
    updateStudent(id, (s) => applyDecidePauseRequest(s, decision, csmId, note));
    fire(s, decision === "approved" ? "program_paused" : "pause_denied", { csmId });
  };

  const completeOnboarding: StoreCtx["completeOnboarding"] = (id) => {
    updateStudent(id, (s) => applyCompleteOnboarding(s));
  };

  const setAnnouncement: StoreCtx["setAnnouncement"] = (text, activeUntil) => {
    setState((prev) => {
      const next: DemoState = {
        ...prev,
        announcements: [
          {
            id: `ann-${Date.now()}`,
            text: text.trim(),
            activeUntil: new Date(activeUntil).toISOString(),
          },
        ],
      };
      saveState(next);
      return next;
    });
  };

  const clearAnnouncement: StoreCtx["clearAnnouncement"] = () => {
    setState((prev) => {
      const next: DemoState = { ...prev, announcements: [] };
      saveState(next);
      return next;
    });
  };

  const onboardStudent: StoreCtx["onboardStudent"] = (input) => {
    const id = `stu-${Date.now()}`;
    const nowIso = new Date().toISOString();
    const newStudent: Student = {
      id,
      name: input.name,
      email: input.email,
      phone: input.phone,
      program: input.program,
      startDate: input.startDate,
      goal: input.goal || undefined,
      coachId: input.coachId,
      csmId: input.csmId,
      currentWeek: 1,
      weekStatus: "Ready to Book",
      weekStartedDate: nowIso,
      lastActivityDate: nowIso,
      lastLoginDate: nowIso,
      weeksCompleted: 0,
      noShowCount: 0,
      lateHomeworkCount: 0,
      lastSessionRating: 0,
      avgSessionRating: 0,
      healthStatus: "Green",
      healthReason: "",
      atRiskSince: null,
      recoveredCount: 0,
      whatsappLink: input.whatsappLink || "https://chat.whatsapp.com/demo-group-link",
      pipelineStage: "Week 1",
      bookedCall: null,
      homework: {},
      sessionNotes: [],
      interventions: [],
      feedbackRatings: [],
      programStatus: "active",
      timeRequest: null,
      manualUnlock: null,
    };
    setState((prev) => {
      const next: DemoState = {
        ...prev,
        students: [newStudent, ...prev.students],
      };
      saveState(next);
      return next;
    });
    fire(newStudent, "student_onboarded", {
      program: input.program,
      coachId: input.coachId,
      csmId: input.csmId,
      week: "1",
    });
  };

  const onboardStaff: StoreCtx["onboardStaff"] = (input) => {
    const id = `${input.role}-${Date.now()}`;
    const newStaff: Staff = {
      id,
      name: input.name,
      email: input.email,
      role: input.role,
      color: "oklch(0.5 0.01 107)",
    };
    setState((prev) => {
      const next: DemoState = { ...prev, staff: [...prev.staff, newStaff] };
      saveState(next);
      return next;
    });
  };

  const reset = () => {
    resetState();
    setState(freshDemoState());
  };

  return (
    <Ctx.Provider
      value={{
        state,
        reset,
        getStudent,
        bookCoachingCall,
        bookCsmCall,
        submitHomework,
        submitCheckin,
        addCoachFeedback,
        submitFeedback,
        logSessionNote,
        logIntervention,
        markRecovery,
        stampLogin,
        markFeedbackViewed,
        requestCoachingTime,
        manualUnlockHomework,
        setCoachFlag,
        resolveCoachFlag,
        setProgramStatus,
        setAnnouncement,
        clearAnnouncement,
        requestPause,
        decidePauseRequest,
        completeOnboarding,
        onboardStudent,
        onboardStaff,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useStore() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}

export { daysSince };
