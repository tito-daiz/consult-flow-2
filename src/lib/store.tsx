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
import {
  mutateBookCoachingCall,
  mutateSubmitHomework,
  mutateSubmitCheckin,
  mutateAddCoachFeedback,
  mutateSubmitFeedback,
  mutateLogSessionNote,
  mutateLogIntervention,
  mutateMarkRecovery,
  mutateStampLogin,
  mutateMarkFeedbackViewed,
  mutateRequestCoachingTime,
  mutateManualUnlockHomework,
  mutateSetCoachFlag,
  mutateResolveCoachFlag,
  mutateSetProgramStatus,
  applyRequestPause,
  applyDecidePauseRequest,
  applyCompleteOnboarding,
  applyAddWin,
} from "./student-mutations";
import {
  assignCoachByCapacity,
  nextMonday,
  advanceOnboarding,
  buildOnboardedStudent,
  samplePayload,
  type OnboardingPayload,
  type OnboardingResult,
  type OnboardingStatus,
} from "./onboarding";
import { publicConfig } from "./config";

interface StoreCtx {
  state: DemoState;
  reset: () => void;
  getStudent: (id: string) => Student | undefined;
  bookCoachingCall: (studentId: string, week: number, slot: string, videoLink?: string) => void;
  bookCsmCall: (studentId: string, slot: string) => void;
  submitHomework: (
    studentId: string,
    week: number,
    data: { written: string; link: string; stuckOn: string; fileName?: string | undefined },
  ) => void;
  submitCheckin: (
    studentId: string,
    week: number,
    rating: number,
    metric1?: number,
    metric2?: number,
  ) => void;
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
  requestPause: (studentId: string, reason: string, resumeDate: string) => void;
  decidePauseRequest: (
    studentId: string,
    decision: "approved" | "denied",
    csmId: string,
    note?: string,
  ) => void;
  completeOnboarding: (studentId: string) => void;
  addWin: (studentId: string, week: number, text: string) => void;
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
  onboardFromGhl: (payload: OnboardingPayload) => OnboardingResult;
  simulateEnrollment: () => OnboardingResult;
  reassignStaff: (studentId: string, role: "coach" | "csm", staffId: string) => void;
  setOnboardingStatus: (studentId: string, status: OnboardingStatus) => void;
  onboardStaff: (input: { name: string; email: string; role: "coach" | "csm" }) => void;
  saveContentDraft: (week: number, content: import("./types").CoachWeekContent) => void;
  publishContent: (week: number) => void;
  discardContentDraft: (week: number) => void;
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

  const bookCoachingCall: StoreCtx["bookCoachingCall"] = (id, week, slot, videoLink) => {
    const s = state.students.find((x) => x.id === id);
    if (!s || s.weekStatus !== "Ready to Book") return;
    const link =
      videoLink ??
      `https://${publicConfig.videoLinkDomain}/room/${id}-w${week}-${slot.slice(0, 6).replace(/\s/g, "")}`;
    updateStudent(id, (s) => ({
      ...s,
      weekStatus: "Call Booked",
      lastActivityDate: new Date().toISOString(),
      bookedCall: { week, slot, videoLink: link, at: slotToIso(slot) },
      timeRequest:
        s.timeRequest && !s.timeRequest.resolvedAt
          ? { ...s.timeRequest, resolvedAt: new Date().toISOString() }
          : (s.timeRequest ?? null),
    }));
    fire(s, "coaching_call_booked", {
      week: String(week),
      slot,
      coachId: s.coachId,
      videoLink: link,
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
    const wasRed = s.healthStatus === "Red";
    updateStudent(id, (s) => mutateSubmitHomework(s, week, data));
    fire(s, "homework_submitted", {
      week: String(week),
      weeksCompleted: String(s.weeksCompleted + 1),
    });
    if (wasRed) fire(s, "student_recovered", { from: "Red", to: "Green" });
    if (s.currentWeek + 1 > 12)
      fire(s, "program_complete", { weeksCompleted: String(s.weeksCompleted + 1) });
  };

  const submitCheckin: StoreCtx["submitCheckin"] = (id, week, rating, metric1, metric2) => {
    const s = state.students.find((x) => x.id === id);
    if (!s) return;
    updateStudent(id, (s) => mutateSubmitCheckin(s, week, rating, metric1, metric2));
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
    updateStudent(id, (s) => mutateAddCoachFeedback(s, week, feedback));
    fire(s, "feedback_ready", { week: String(week) });
  };

  const submitFeedback: StoreCtx["submitFeedback"] = (id, week, rating, clear) => {
    const s = state.students.find((x) => x.id === id);
    if (!s) return;
    updateStudent(id, (s) => mutateSubmitFeedback(s, week, rating));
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
    updateStudent(id, (s) => mutateLogSessionNote(s, week, outcome, progress, notes, shared));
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
    updateStudent(id, (s) =>
      mutateLogIntervention(s, reason, action, outcome, followUp, shareWithCoach),
    );
    fire(s, "intervention_logged", { reason, action, outcome });
  };

  const markRecovery: StoreCtx["markRecovery"] = (id) => {
    updateStudent(id, (s) => mutateMarkRecovery(s));
  };

  const stampLogin: StoreCtx["stampLogin"] = (id) => {
    updateStudent(id, (s) => mutateStampLogin(s));
  };

  const markFeedbackViewed: StoreCtx["markFeedbackViewed"] = (id, week) => {
    updateStudent(id, (s) => mutateMarkFeedbackViewed(s, week));
  };

  const requestCoachingTime: StoreCtx["requestCoachingTime"] = (id, week, preferredTimes, note) => {
    const s = state.students.find((x) => x.id === id);
    if (!s) return;
    updateStudent(id, (s) => mutateRequestCoachingTime(s, week, preferredTimes, note));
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
    updateStudent(id, (s) => mutateManualUnlockHomework(s, week, reason));
    fire(s, "homework_manually_unlocked", {
      week: String(week),
      reason,
      csmId: s.csmId,
    });
  };

  const setCoachFlag: StoreCtx["setCoachFlag"] = (id, note, coachId) => {
    const s = state.students.find((x) => x.id === id);
    if (!s) return;
    updateStudent(id, (s) => mutateSetCoachFlag(s, note, coachId));
    fire(s, "coach_flagged_csm", { note: note.trim(), csmId: s.csmId, coachId });
  };

  const resolveCoachFlag: StoreCtx["resolveCoachFlag"] = (id, resolutionNote) => {
    const s = state.students.find((x) => x.id === id);
    if (!s || !s.coachFlag) return;
    const note = resolutionNote?.trim() || undefined;
    updateStudent(id, (s) => mutateResolveCoachFlag(s, resolutionNote));
    fire(s, "coach_flag_resolved", { resolutionNote: note ?? "" });
  };

  const setProgramStatus: StoreCtx["setProgramStatus"] = (id, status, until) => {
    const s = state.students.find((x) => x.id === id);
    if (!s) return;
    updateStudent(id, (s) => mutateSetProgramStatus(s, status, until));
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

  const addWin: StoreCtx["addWin"] = (id, week, text) => {
    if (!text.trim()) return;
    updateStudent(id, (s) => applyAddWin(s, week, text));
    const s = state.students.find((x) => x.id === id);
    if (s) fire(s, "win_logged", { week: String(week), text: text.trim() });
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
      const next: DemoState = { ...prev, students: [newStudent, ...prev.students] };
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

  const onboardFromGhl: StoreCtx["onboardFromGhl"] = (payload) => {
    const { student, duplicate, coachId, csmId, reason } = buildOnboardedStudent(
      state.students,
      state.staff,
      payload,
    );
    if (duplicate || !student) {
      return {
        ok: true,
        duplicate: true,
        coachName: state.staff.find((x) => x.id === (coachId ?? ""))?.name,
        csmName: state.staff.find((x) => x.id === csmId)?.name,
        reason: undefined,
      };
    }
    setState((prev) => {
      const next: DemoState = { ...prev, students: [student, ...prev.students] };
      saveState(next);
      return next;
    });
    fire(student, "student_onboarded", {
      program: student.program,
      coachId: student.coachId,
      csmId: student.csmId,
      week: "1",
    });
    if (coachId) {
      fire(student, "portal_sync_back", {
        assigned_coach: coachId,
        program_start_date: student.startDate,
        portal_status: "account_created",
        tag: "portal-created",
      });
    } else {
      fire(student, "onboarding_no_coach", { reason: reason ?? "" });
    }
    return {
      ok: true,
      duplicate: false,
      coachName: coachId ? state.staff.find((x) => x.id === coachId)?.name : undefined,
      csmName: state.staff.find((x) => x.id === csmId)?.name,
      waiting: !coachId,
      reason,
    };
  };

  const simulateEnrollment: StoreCtx["simulateEnrollment"] = () => {
    const existing = state.students.filter(
      (s) => s.email.startsWith("sim") && s.email.endsWith("@student.com"),
    );
    return onboardFromGhl(samplePayload(existing.length + 1));
  };

  const reassignStaff: StoreCtx["reassignStaff"] = (studentId, role, staffId) => {
    updateStudent(studentId, (s) =>
      role === "coach" ? { ...s, coachId: staffId } : { ...s, csmId: staffId },
    );
    const s = state.students.find((x) => x.id === studentId);
    if (s) {
      fire(s, "staff_reassigned", {
        role,
        staffId,
        [role === "coach" ? "assigned_coach" : "assigned_csm"]: staffId,
      });
    }
  };

  const setOnboardingStatus: StoreCtx["setOnboardingStatus"] = (studentId, status) => {
    updateStudent(studentId, (s) => ({
      ...s,
      onboardingStatus: advanceOnboarding(s.onboardingStatus, status),
    }));
    const s = state.students.find((x) => x.id === studentId);
    if (s) fire(s, "onboarding_status_updated", { status });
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

  const saveContentDraft: StoreCtx["saveContentDraft"] = (week, content) => {
    setState((prev) => {
      const next: DemoState = {
        ...prev,
        contentDrafts: { ...prev.contentDrafts, [week]: { ...content, week } },
      };
      saveState(next);
      return next;
    });
  };

  const publishContent: StoreCtx["publishContent"] = (week) => {
    setState((prev) => {
      const draft = prev.contentDrafts[week];
      if (!draft) return prev;
      // In the prototype, "publish" simply keeps the draft as the live override.
      // (Drafts ARE the live override here; the toggle exists to model the
      // production publish flow and to fire the CRM event.)
      const s = prev.students[0];
      if (s) {
        fire(s, "week_content_updated", { week: String(week) });
      }
      return prev;
    });
  };

  const discardContentDraft: StoreCtx["discardContentDraft"] = (week) => {
    setState((prev) => {
      const next: DemoState = {
        ...prev,
        contentDrafts: { ...prev.contentDrafts, [week]: null },
      };
      saveState(next);
      return next;
    });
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
        addWin,
        onboardStudent,
        onboardFromGhl,
        simulateEnrollment,
        reassignStaff,
        setOnboardingStatus,
        onboardStaff,
        saveContentDraft,
        publishContent,
        discardContentDraft,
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
