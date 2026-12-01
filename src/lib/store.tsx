import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  getMyStudent,
  getMyStaff,
  getAllStaff,
  getCoachRoster,
  getCsmRoster,
  getAllStudents,
  getActiveAnnouncements,
} from "./data.functions";
import {
  mutateStudentFn,
  saveAnnouncementFn,
  clearAnnouncementsFn,
  onboardStudentFn,
  onboardFromGhlFn,
  onboardStaffFn,
} from "./data-write.functions";
import type {
  Student,
  Staff,
  CallOutcome,
  ProgressRating,
  ProgramStatus,
  OnboardingStepKey,
  MilestoneKey,
  VaTaskType,
} from "./types";
import type { OnboardingPayload, OnboardingResult, OnboardingStatus } from "./onboarding";
import type { CoachWeekContent } from "./types";

// Query keys
const Q = {
  myStudent: ["myStudent"] as const,
  myStaff: ["myStaff"] as const,
  allStaff: ["allStaff"] as const,
  coachRoster: ["coachRoster"] as const,
  csmRoster: ["csmRoster"] as const,
  allStudents: ["allStudents"] as const,
  announcements: ["announcements"] as const,
};

interface StoreCtx {
  // Compatibility shim: mirrors the old DemoState shape so existing
  // components that read `state.students` / `state.staff` / `state.announcements`
  // keep working without a rewrite. Derived from the real DB queries.
  state: {
    students: Student[];
    staff: Staff[];
    announcements: { id: string; text: string; activeUntil: string }[];
    contentDrafts: Record<number, CoachWeekContent | null>;
  };
  // Data (from the real database via TanStack Query)
  myStudent: Student | null | undefined;
  myStaff: Staff | null | undefined;
  allStaff: Staff[];
  roster: Student[];
  allStudents: Student[];
  announcements: { id: string; text: string; activeUntil: string }[];
  loading: boolean;
  // Lookups
  getStudent: (id: string) => Student | undefined;
  // Mutations (all go through server functions → real database)
  bookCoachingCall: (
    studentId: string,
    week: number,
    slot: string,
    videoLink?: string,
  ) => Promise<void>;
  bookCsmCall: (studentId: string, week: number, slot: string) => Promise<void>;
  waiveCsmCall: (studentId: string, week: number, reason: string) => Promise<void>;
  completeCsmCall: (studentId: string, week: number, onTime: boolean) => Promise<void>;
  saveCallNotes: (
    studentId: string,
    week: number,
    data: { notes: string; docFields: Record<string, string>; followupDraft: string },
  ) => Promise<void>;
  markCallFollowupSent: (studentId: string, week: number) => Promise<void>;
  addFollowup: (
    studentId: string,
    kind: "after_session" | "before_next",
    week: number,
    sessionWeek: number,
    draft: string,
  ) => Promise<void>;
  sendFollowup: (studentId: string, followupId: string) => Promise<void>;
  sendFollowupInChat: (studentId: string, followupId: string, draftText: string) => Promise<void>;
  recordReply: (
    studentId: string,
    followupId: string,
    replied: boolean,
    note?: string,
  ) => Promise<void>;
  submitHomework: (
    studentId: string,
    week: number,
    data: { written: string; link: string; stuckOn: string; fileName?: string | undefined },
  ) => Promise<void>;
  submitCheckin: (
    studentId: string,
    week: number,
    rating: number,
    metric1?: number,
    metric2?: number,
  ) => Promise<void>;
  addCoachFeedback: (studentId: string, week: number, feedback: string) => Promise<void>;
  submitFeedback: (
    studentId: string,
    week: number,
    rating: number,
    clear: string,
    comment: string,
  ) => Promise<void>;
  logSessionNote: (
    studentId: string,
    week: number,
    outcome: CallOutcome,
    progress: ProgressRating,
    notes: string,
    shared?: { summary: string; actionItems: string[] } | undefined,
    recordingUrl?: string,
  ) => Promise<void>;
  logIntervention: (
    studentId: string,
    reason: string,
    action: string,
    outcome: string,
    followUp?: string,
    shareWithCoach?: boolean,
    recovery?: {
      cause?: string | undefined;
      ownerId?: string | undefined;
      isRecoveryPlan?: boolean | undefined;
    },
  ) => Promise<void>;
  updateIntervention: (
    studentId: string,
    interventionId: string,
    updates: { outcome?: string; cause?: string; ownerId?: string; action?: string },
  ) => Promise<void>;
  markRecovery: (studentId: string) => Promise<void>;
  stampLogin: (studentId: string) => Promise<void>;
  markFeedbackViewed: (studentId: string, week: number) => Promise<void>;
  requestCoachingTime: (
    studentId: string,
    week: number,
    preferredTimes: string,
    note: string,
  ) => Promise<void>;
  manualUnlockHomework: (studentId: string, week: number, reason: string) => Promise<void>;
  setCoachFlag: (studentId: string, note: string, coachId: string) => Promise<void>;
  resolveCoachFlag: (studentId: string, resolutionNote?: string) => Promise<void>;
  addHeadFlag: (
    studentId: string,
    to: "head_csm" | "head_coach",
    reason: string,
    note: string,
    flaggedBy: string,
  ) => Promise<void>;
  resolveHeadFlag: (
    studentId: string,
    flagId: string,
    resolvedBy: string,
    resolutionNote?: string,
  ) => Promise<void>;
  editHomeworkReview: (
    studentId: string,
    week: number,
    review: { feedback: string; focusPoint?: string | undefined; videoUrl?: string | undefined },
    editedBy?: string,
    editedByName?: string,
  ) => Promise<void>;
  addProfileComment: (
    studentId: string,
    text: string,
    by: string,
    byName: string,
    byRole: string,
    target?: string,
  ) => Promise<void>;
  setProgramStatus: (studentId: string, status: ProgramStatus, until?: string) => Promise<void>;
  setAnnouncement: (text: string, activeUntil: string) => Promise<void>;
  clearAnnouncement: () => Promise<void>;
  requestPause: (studentId: string, reason: string, resumeDate: string) => Promise<void>;
  decidePauseRequest: (
    studentId: string,
    decision: "approved" | "denied",
    csmId: string,
    note?: string,
  ) => Promise<void>;
  completeOnboarding: (studentId: string) => Promise<void>;
  setTimezone: (studentId: string, timezone: string) => Promise<void>;
  completeOnboardingStep: (studentId: string, step: OnboardingStepKey) => Promise<void>;
  addWin: (studentId: string, week: number, text: string) => Promise<void>;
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
  }) => Promise<void>;
  onboardFromGhl: (payload: OnboardingPayload) => Promise<OnboardingResult>;
  reassignStaff: (studentId: string, role: "coach" | "csm", staffId: string) => Promise<void>;
  setOnboardingStatus: (studentId: string, status: OnboardingStatus) => Promise<void>;
  onboardStaff: (input: {
    name: string;
    email: string;
    role: "coach" | "head_coach" | "csm" | "head_csm" | "va";
  }) => Promise<void>;
  createApproval: (
    studentId: string,
    type: "pause" | "coach_change" | "extra_coaching" | "discount" | "refund",
    summary: string,
    detail?: Record<string, string>,
  ) => Promise<void>;
  decideApproval: (
    studentId: string,
    approvalId: string,
    decision: "approved" | "declined",
    decidedBy: string,
    note?: string,
  ) => Promise<void>;
  addOutcome: (
    studentId: string,
    outcome: {
      type: "application" | "recruiter_response" | "interview" | "offer" | "promotion";
      company: string;
      role: string;
      date: string;
      stage: string;
      outcome: string;
      note?: string;
      evidenceUrl?: string;
      evidenceFileName?: string;
      evidenceRedacted?: boolean;
      loggedBy: string;
    },
  ) => Promise<void>;
  verifyOutcome: (studentId: string, outcomeId: string, verifiedBy: string) => Promise<void>;
  confirmMilestone: (
    studentId: string,
    key: MilestoneKey,
    confirmedBy: string,
    note?: string,
  ) => Promise<void>;
  createVaTask: (
    studentId: string,
    type: VaTaskType,
    requestedBy: string,
    note?: string,
  ) => Promise<void>;
  completeVaTask: (studentId: string, taskId: string) => Promise<void>;
  logGroupSession: (
    studentId: string,
    session: {
      week: number;
      date: string;
      title?: string;
      attendees: string[];
      loggedBy: string;
    },
  ) => Promise<void>;
  sendPaymentReminder: (studentId: string, instalmentLabel: string) => Promise<void>;
  escalatePayment: (studentId: string, instalmentLabel: string, summary: string) => Promise<void>;
  decidePaymentEscalation: (
    studentId: string,
    decision: "approved" | "declined",
    decidedBy: string,
    note?: string,
  ) => Promise<void>;
  reactivatePayment: (studentId: string, instalmentLabel: string, paidAt: string) => Promise<void>;
  saveGraduationReport: (studentId: string, text: string, reviewed: boolean) => Promise<void>;
  startAdditionalSupport: (studentId: string, pack: string, requestedBy: string) => Promise<void>;
  decideAdditionalSupport: (
    studentId: string,
    decision: "approved" | "declined",
    decidedBy: string,
    note?: string,
  ) => Promise<void>;
  endAdditionalSupport: (studentId: string, note?: string) => Promise<void>;
  startOffboarding: (studentId: string) => Promise<void>;
  toggleOffboardingStep: (
    studentId: string,
    step: import("./offboarding").OffboardingStepKey,
  ) => Promise<void>;
  setOffboardingFinalStatus: (
    studentId: string,
    finalStatus: import("./offboarding").OffboardingFinalStatus,
  ) => Promise<void>;
  setOffboardingMeta: (
    studentId: string,
    nextOwner: string,
    finalFollowupDate: string,
  ) => Promise<void>;
  openRefundCase: (studentId: string, approvalId: string, createdBy: string) => Promise<void>;
  addRefundCaseEntry: (
    studentId: string,
    caseId: string,
    section: "chats" | "recordings" | "notes",
    text: string,
    by: string,
  ) => Promise<void>;
  closeRefundCase: (studentId: string, caseId: string) => Promise<void>;
  sendMessage: (
    studentId: string,
    text: string,
    senderId: string,
    senderRole: "student" | "staff",
    senderName: string,
  ) => Promise<void>;
  saveContentDraft: (week: number, content: CoachWeekContent) => void;
  publishContent: (week: number) => void;
  discardContentDraft: (week: number) => void;
  // Refetch helpers
  invalidateAll: () => void;
}

const Ctx = createContext<StoreCtx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();

  // useServerFn must be called at the top level of the component (it's a
  // hook) — never inside a queryFn callback.
  const getMyStudentFn = useServerFn(getMyStudent);
  const getMyStaffFn = useServerFn(getMyStaff);
  const getAllStaffFn = useServerFn(getAllStaff);
  const getCoachRosterFn = useServerFn(getCoachRoster);
  const getCsmRosterFn = useServerFn(getCsmRoster);
  const getAllStudentsFn = useServerFn(getAllStudents);
  const getActiveAnnouncementsFn = useServerFn(getActiveAnnouncements);

  // Reads — all go through authenticated server functions to the real DB.
  const myStudentQ = useQuery({
    queryKey: Q.myStudent,
    queryFn: () => getMyStudentFn({ data: undefined }),
  });
  const myStaffQ = useQuery({
    queryKey: Q.myStaff,
    queryFn: () => getMyStaffFn({ data: undefined }),
  });
  const allStaffQ = useQuery({
    queryKey: Q.allStaff,
    queryFn: () => getAllStaffFn({ data: undefined }),
  });
  const coachRosterQ = useQuery({
    queryKey: Q.coachRoster,
    queryFn: () => getCoachRosterFn({ data: undefined }),
  });
  const csmRosterQ = useQuery({
    queryKey: Q.csmRoster,
    queryFn: () => getCsmRosterFn({ data: undefined }),
  });
  const allStudentsQ = useQuery({
    queryKey: Q.allStudents,
    queryFn: () => getAllStudentsFn({ data: undefined }),
  });
  const announcementsQ = useQuery({
    queryKey: Q.announcements,
    queryFn: () => getActiveAnnouncementsFn({ data: undefined }),
  });

  const invalidateAll = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: Q.myStudent });
    queryClient.invalidateQueries({ queryKey: Q.myStaff });
    queryClient.invalidateQueries({ queryKey: Q.allStaff });
    queryClient.invalidateQueries({ queryKey: Q.coachRoster });
    queryClient.invalidateQueries({ queryKey: Q.csmRoster });
    queryClient.invalidateQueries({ queryKey: Q.allStudents });
    queryClient.invalidateQueries({ queryKey: Q.announcements });
  }, [queryClient]);

  // The mutate server fn wrapper.
  const mutate = useServerFn(mutateStudentFn);

  // Run a mutation against the real DB, then invalidate so reads refresh.
  const runMutation = useCallback(
    async (studentId: string, mutation: string, params: Record<string, unknown>) => {
      try {
        await mutate({ data: { studentId, mutation, params } });
      } catch (err) {
        // Never fail silently: tell the user the change was NOT saved, then
        // refresh so the screen shows what's really in the database.
        const msg = err instanceof Error ? err.message : String(err);
        toast.error("Your change was not saved", { description: msg });
        invalidateAll();
        throw err;
      }
      invalidateAll();
    },
    [mutate, invalidateAll],
  );

  // ---------- Mutations ----------

  const bookCoachingCall: StoreCtx["bookCoachingCall"] = (id, week, slot, videoLink) =>
    runMutation(id, "bookCoachingCall", { week, slot, videoLink });

  const bookCsmCall: StoreCtx["bookCsmCall"] = (id, week, slot) =>
    runMutation(id, "bookCsmCall", { week, slot });
  const waiveCsmCall: StoreCtx["waiveCsmCall"] = (id, week, reason) =>
    runMutation(id, "waiveCsmCall", { week, by: myStaff?.id ?? "", reason });
  const completeCsmCall: StoreCtx["completeCsmCall"] = (id, week, onTime) =>
    runMutation(id, "completeCsmCall", { week, onTime });

  const saveCallNotes: StoreCtx["saveCallNotes"] = (id, week, data) =>
    runMutation(id, "saveCallNotes", {
      week,
      notes: data.notes,
      docFields: data.docFields,
      followupDraft: data.followupDraft,
    });

  const markCallFollowupSent: StoreCtx["markCallFollowupSent"] = (id, week) =>
    runMutation(id, "markCallFollowupSent", { week });

  const addFollowup: StoreCtx["addFollowup"] = (id, kind, week, sessionWeek, draft) =>
    runMutation(id, "addFollowup", {
      id: `fu-${Date.now()}-${kind}`,
      kind,
      week,
      sessionWeek,
      draft,
    });

  const sendFollowup: StoreCtx["sendFollowup"] = (id, followupId) =>
    runMutation(id, "sendFollowup", { followupId });

  const sendFollowupInChat: StoreCtx["sendFollowupInChat"] = (id, followupId, draftText) =>
    runMutation(id, "sendFollowupInChat", { followupId, draftText });

  const recordReply: StoreCtx["recordReply"] = (id, followupId, replied, note) =>
    runMutation(id, "recordReply", { followupId, replied, note });

  const submitHomework: StoreCtx["submitHomework"] = (id, week, data) =>
    runMutation(id, "submitHomework", { week, data });

  const submitCheckin: StoreCtx["submitCheckin"] = (id, week, rating, metric1, metric2) =>
    runMutation(id, "submitCheckin", { week, rating, metric1, metric2 });

  const addCoachFeedback: StoreCtx["addCoachFeedback"] = (id, week, feedback) =>
    runMutation(id, "addCoachFeedback", { week, feedback });

  const submitFeedback: StoreCtx["submitFeedback"] = (id, week, rating) =>
    runMutation(id, "submitFeedback", { week, rating });

  const logSessionNote: StoreCtx["logSessionNote"] = (
    id,
    week,
    outcome,
    progress,
    notes,
    shared,
    recordingUrl,
  ) => runMutation(id, "logSessionNote", { week, outcome, progress, notes, shared, recordingUrl });

  const logIntervention: StoreCtx["logIntervention"] = (
    id,
    reason,
    action,
    outcome,
    followUp,
    shareWithCoach,
    recovery,
  ) =>
    runMutation(id, "logIntervention", {
      reason,
      action,
      outcome,
      followUp,
      shareWithCoach,
      recovery,
    });

  const updateIntervention: StoreCtx["updateIntervention"] = (id, interventionId, updates) =>
    runMutation(id, "updateIntervention", { interventionId, ...updates });

  const markRecovery: StoreCtx["markRecovery"] = (id) => runMutation(id, "markRecovery", {});

  const stampLogin: StoreCtx["stampLogin"] = (id) => runMutation(id, "stampLogin", {});

  const markFeedbackViewed: StoreCtx["markFeedbackViewed"] = (id, week) =>
    runMutation(id, "markFeedbackViewed", { week });

  const requestCoachingTime: StoreCtx["requestCoachingTime"] = (id, week, preferredTimes, note) =>
    runMutation(id, "requestCoachingTime", { week, preferredTimes, note });

  const manualUnlockHomework: StoreCtx["manualUnlockHomework"] = (id, week, reason) =>
    runMutation(id, "manualUnlockHomework", { week, reason });

  const setCoachFlag: StoreCtx["setCoachFlag"] = (id, note, coachId) =>
    runMutation(id, "setCoachFlag", { note, coachId });

  const resolveCoachFlag: StoreCtx["resolveCoachFlag"] = (id, resolutionNote) =>
    runMutation(id, "resolveCoachFlag", { resolutionNote });

  const addHeadFlag: StoreCtx["addHeadFlag"] = (id, to, reason, note, flaggedBy) =>
    runMutation(id, "addHeadFlag", { to, reason, note, flaggedBy });

  const resolveHeadFlag: StoreCtx["resolveHeadFlag"] = (id, flagId, resolvedBy, resolutionNote) =>
    runMutation(id, "resolveHeadFlag", { flagId, resolvedBy, resolutionNote });
  const editHomeworkReview: StoreCtx["editHomeworkReview"] = (
    id,
    week,
    review,
    editedBy,
    editedByName,
  ) =>
    runMutation(id, "editHomeworkReview", {
      week,
      feedback: review.feedback,
      focusPoint: review.focusPoint,
      videoUrl: review.videoUrl,
      editedBy,
      editedByName,
    });

  const addProfileComment: StoreCtx["addProfileComment"] = (id, text, by, byName, byRole, target) =>
    runMutation(id, "addProfileComment", { text, by, byName, byRole, target });

  const setProgramStatus: StoreCtx["setProgramStatus"] = (id, status, until) =>
    runMutation(id, "setProgramStatus", { status, until });

  const requestPause: StoreCtx["requestPause"] = (id, reason, resumeDate) =>
    runMutation(id, "requestPause", { reason, resumeDate });

  const decidePauseRequest: StoreCtx["decidePauseRequest"] = (id, decision, csmId, note) =>
    runMutation(id, "decidePauseRequest", { decision, csmId, note });

  const completeOnboarding: StoreCtx["completeOnboarding"] = (id) =>
    runMutation(id, "completeOnboarding", {});

  const setTimezone: StoreCtx["setTimezone"] = (id, timezone) =>
    runMutation(id, "setTimezone", { timezone });

  const completeOnboardingStep: StoreCtx["completeOnboardingStep"] = (id, step) =>
    runMutation(id, "completeOnboardingStep", { step });

  const addWin: StoreCtx["addWin"] = (id, week, text) => runMutation(id, "addWin", { week, text });

  const reassignStaff: StoreCtx["reassignStaff"] = (id, role, staffId) =>
    runMutation(id, "reassignStaff", { role, staffId });

  const setOnboardingStatus: StoreCtx["setOnboardingStatus"] = (id, status) =>
    runMutation(id, "setOnboardingStatus", { status });

  const createApproval: StoreCtx["createApproval"] = (id, type, summary, detail) =>
    runMutation(id, "createApproval", { type, summary, detail });

  const decideApproval: StoreCtx["decideApproval"] = (id, approvalId, decision, decidedBy, note) =>
    runMutation(id, "decideApproval", { approvalId, decision, decidedBy, note });

  const addOutcome: StoreCtx["addOutcome"] = (id, outcome) =>
    runMutation(id, "addOutcome", { ...outcome });

  const verifyOutcome: StoreCtx["verifyOutcome"] = (id, outcomeId, verifiedBy) =>
    runMutation(id, "verifyOutcome", { outcomeId, verifiedBy });

  const confirmMilestone: StoreCtx["confirmMilestone"] = (id, key, confirmedBy, note) =>
    runMutation(id, "confirmMilestone", { key, confirmedBy, note });

  const createVaTask: StoreCtx["createVaTask"] = (id, type, requestedBy, note) =>
    runMutation(id, "createVaTask", { type, requestedBy, note });

  const completeVaTask: StoreCtx["completeVaTask"] = (id, taskId) =>
    runMutation(id, "completeVaTask", { taskId });

  const logGroupSession: StoreCtx["logGroupSession"] = (id, session) =>
    runMutation(id, "logGroupSession", { ...session });

  const sendPaymentReminder: StoreCtx["sendPaymentReminder"] = (id, instalmentLabel) =>
    runMutation(id, "sendPaymentReminder", { instalmentLabel });

  const escalatePayment: StoreCtx["escalatePayment"] = (id, instalmentLabel, summary) =>
    runMutation(id, "escalatePayment", { instalmentLabel, summary });

  const decidePaymentEscalation: StoreCtx["decidePaymentEscalation"] = (
    id,
    decision,
    decidedBy,
    note,
  ) => runMutation(id, "decidePaymentEscalation", { decision, decidedBy, note });

  const reactivatePayment: StoreCtx["reactivatePayment"] = (id, instalmentLabel, paidAt) =>
    runMutation(id, "reactivatePayment", { instalmentLabel, paidAt });

  const saveGraduationReport: StoreCtx["saveGraduationReport"] = (id, text, reviewed) =>
    runMutation(id, "saveGraduationReport", { text, reviewed });

  const startAdditionalSupport: StoreCtx["startAdditionalSupport"] = (id, pack, requestedBy) =>
    runMutation(id, "startAdditionalSupport", { pack, requestedBy });

  const decideAdditionalSupport: StoreCtx["decideAdditionalSupport"] = (
    id,
    decision,
    decidedBy,
    note,
  ) => runMutation(id, "decideAdditionalSupport", { decision, decidedBy, note });

  const endAdditionalSupport: StoreCtx["endAdditionalSupport"] = (id, note) =>
    runMutation(id, "endAdditionalSupport", { note });

  const startOffboarding: StoreCtx["startOffboarding"] = (id) =>
    runMutation(id, "startOffboarding", {});
  const toggleOffboardingStep: StoreCtx["toggleOffboardingStep"] = (id, step) =>
    runMutation(id, "toggleOffboardingStep", { step });
  const setOffboardingFinalStatus: StoreCtx["setOffboardingFinalStatus"] = (id, finalStatus) =>
    runMutation(id, "setOffboardingFinalStatus", { finalStatus });
  const setOffboardingMeta: StoreCtx["setOffboardingMeta"] = (id, nextOwner, finalFollowupDate) =>
    runMutation(id, "setOffboardingMeta", { nextOwner, finalFollowupDate });

  const openRefundCase: StoreCtx["openRefundCase"] = (id, approvalId, createdBy) =>
    runMutation(id, "openRefundCase", { approvalId, createdBy });
  const addRefundCaseEntry: StoreCtx["addRefundCaseEntry"] = (id, caseId, section, text, by) =>
    runMutation(id, "addRefundCaseEntry", { caseId, section, text, by });
  const closeRefundCase: StoreCtx["closeRefundCase"] = (id, caseId) =>
    runMutation(id, "closeRefundCase", { caseId });
  const sendMessage: StoreCtx["sendMessage"] = (id, text, senderId, senderRole, senderName) =>
    runMutation(id, "sendMessage", { message: { text, senderId, senderRole, senderName } });

  // ---------- Announcements ----------
  const saveAnn = useServerFn(saveAnnouncementFn);
  const clearAnn = useServerFn(clearAnnouncementsFn);

  const setAnnouncement: StoreCtx["setAnnouncement"] = async (text, activeUntil) => {
    await saveAnn({ data: { text, activeUntil } });
    invalidateAll();
  };
  const clearAnnouncement: StoreCtx["clearAnnouncement"] = async () => {
    await clearAnn({ data: undefined });
    invalidateAll();
  };

  // ---------- Onboarding ----------
  const onboardStudentSrv = useServerFn(onboardStudentFn);
  const onboardFromGhlSrv = useServerFn(onboardFromGhlFn);
  const onboardStaffSrv = useServerFn(onboardStaffFn);

  const onboardStudent: StoreCtx["onboardStudent"] = async (input) => {
    await onboardStudentSrv({ data: input });
    invalidateAll();
  };

  const onboardFromGhl: StoreCtx["onboardFromGhl"] = async (payload) => {
    const res = await onboardFromGhlSrv({ data: payload });
    invalidateAll();
    return res;
  };

  const onboardStaff: StoreCtx["onboardStaff"] = async (input) => {
    await onboardStaffSrv({ data: input });
    invalidateAll();
  };

  // ---------- Content drafts (client-only, not persisted to DB yet) ----------
  const [contentDrafts, setContentDrafts] = useState<Record<number, CoachWeekContent | null>>({});
  const saveContentDraft: StoreCtx["saveContentDraft"] = (week, content) =>
    setContentDrafts((prev) => ({ ...prev, [week]: { ...content, week } }));
  const publishContent: StoreCtx["publishContent"] = () => {};
  const discardContentDraft: StoreCtx["discardContentDraft"] = (week) =>
    setContentDrafts((prev) => ({ ...prev, [week]: null }));

  // ---------- Derived data ----------
  const myStaff = myStaffQ.data ?? null;
  const allStaff = allStaffQ.data ?? [];
  const announcements = announcementsQ.data ?? [];

  // Roster: which list depends on role. We expose all three and let the
  // consumer pick. For the signed-in user we pick the right one.
  const roster = coachRosterQ.data ?? csmRosterQ.data ?? [];
  const allStudents = allStudentsQ.data ?? [];

  // Build a flat lookup of every student we've loaded, for getStudent().
  const studentMap = new Map<string, Student>();
  for (const s of allStudents) studentMap.set(s.id, s);
  for (const s of roster) studentMap.set(s.id, s);
  const myStudent = myStudentQ.data;
  if (myStudent) studentMap.set(myStudent.id, myStudent);

  const getStudent = (id: string) => studentMap.get(id);

  const loading = myStudentQ.isLoading || allStaffQ.isLoading || allStudentsQ.isLoading;

  // Compatibility shim mirroring the old DemoState shape.
  const state = {
    students: allStudents,
    staff: allStaff,
    announcements,
    contentDrafts,
  };

  return (
    <Ctx.Provider
      value={{
        state,
        myStudent,
        myStaff,
        allStaff,
        roster,
        allStudents,
        announcements,
        loading,
        getStudent,
        bookCoachingCall,
        bookCsmCall,
        waiveCsmCall,
        completeCsmCall,
        saveCallNotes,
        markCallFollowupSent,
        addFollowup,
        sendFollowup,
        sendFollowupInChat,
        recordReply,
        submitHomework,
        submitCheckin,
        addCoachFeedback,
        submitFeedback,
        logSessionNote,
        logIntervention,
        updateIntervention,
        markRecovery,
        stampLogin,
        markFeedbackViewed,
        requestCoachingTime,
        manualUnlockHomework,
        setCoachFlag,
        resolveCoachFlag,
        addHeadFlag,
        resolveHeadFlag,
        editHomeworkReview,
        addProfileComment,
        setProgramStatus,
        setAnnouncement,
        clearAnnouncement,
        requestPause,
        decidePauseRequest,
        completeOnboarding,
        setTimezone,
        completeOnboardingStep,
        addWin,
        onboardStudent,
        onboardFromGhl,
        reassignStaff,
        setOnboardingStatus,
        onboardStaff,
        createApproval,
        decideApproval,
        addOutcome,
        verifyOutcome,
        confirmMilestone,
        createVaTask,
        completeVaTask,
        logGroupSession,
        sendPaymentReminder,
        escalatePayment,
        decidePaymentEscalation,
        reactivatePayment,
        saveGraduationReport,
        startAdditionalSupport,
        decideAdditionalSupport,
        endAdditionalSupport,
        startOffboarding,
        toggleOffboardingStep,
        setOffboardingFinalStatus,
        setOffboardingMeta,
        openRefundCase,
        addRefundCaseEntry,
        closeRefundCase,
        sendMessage,
        saveContentDraft,
        publishContent,
        discardContentDraft,
        invalidateAll,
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

export { daysSince } from "./demo-store";
