import type {
  Student,
  CallOutcome,
  ProgressRating,
  ProgramStatus,
  OnboardingStepKey,
  ApprovalType,
  OutcomeType,
  MilestoneKey,
  Milestone,
} from "./types";
import { TOTAL_WEEKS } from "./program-data";
import { slotToIso } from "./demo-store";
import {
  applyRequestPause,
  applyDecidePauseRequest,
  applyCompleteOnboarding,
  applySetProgramStatus,
} from "./pause-store";
import { applyAddWin } from "./level3-store";

/**
 * Pure mutation helpers for student records.
 * The store calls these so it stays thin; the logic lives here.
 *
 * Each function takes the current student and returns the next student
 * (no side effects, no state). The store wraps them with updateStudent +
 * fires CRM events.
 */

export function mutateBookCoachingCall(
  s: Student,
  week: number,
  slot: string,
  realVideoLink?: string,
): Student {
  if (s.weekStatus !== "Ready to Book") return s;
  // Use the real video link from the booking response when available. When the
  // booking response does not include one, store "" — never a synthetic link
  // (it would open a non-existent room). The UI shows a calendar-invite notice.
  const videoLink = realVideoLink || "";
  return {
    ...s,
    weekStatus: "Call Booked",
    lastActivityDate: new Date().toISOString(),
    bookedCall: { week, slot, videoLink, at: slotToIso(slot) },
    sessionNotes: s.sessionNotes,
    timeRequest:
      s.timeRequest && !s.timeRequest.resolvedAt
        ? { ...s.timeRequest, resolvedAt: new Date().toISOString() }
        : (s.timeRequest ?? null),
  };
}

export interface SubmitHomeworkData {
  written: string;
  link: string;
  stuckOn: string;
  fileName?: string | undefined;
}

export function mutateSubmitHomework(s: Student, week: number, data: SubmitHomeworkData): Student {
  const nowIso = new Date().toISOString();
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
    pipelineStage: nextWeek > TOTAL_WEEKS ? "Completed" : `Week ${Math.min(nextWeek, TOTAL_WEEKS)}`,
  };
}

export function mutateSubmitCheckin(
  s: Student,
  week: number,
  rating: number,
  metric1?: number,
  metric2?: number,
): Student {
  const nowIso = new Date().toISOString();
  const ratings = [
    ...s.feedbackRatings,
    {
      rating,
      source: "weekly_checkin" as const,
      at: nowIso,
      week,
      metric1: metric1 ?? undefined,
      metric2: metric2 ?? undefined,
    },
  ];
  const avg = Math.round((ratings.reduce((a, b) => a + b.rating, 0) / ratings.length) * 10) / 10;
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
}

export function mutateAddCoachFeedback(s: Student, week: number, feedback: string): Student {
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
        feedbackAt: new Date().toISOString(),
      },
    },
    lastActivityDate: new Date().toISOString(),
  };
}

export function mutateSubmitFeedback(s: Student, week: number, rating: number): Student {
  const nowIso = new Date().toISOString();
  const ratings = [...s.feedbackRatings, { rating, source: "session" as const, at: nowIso }];
  const avg = Math.round((ratings.reduce((a, b) => a + b.rating, 0) / ratings.length) * 10) / 10;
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
}

export function mutateLogSessionNote(
  s: Student,
  week: number,
  outcome: CallOutcome,
  progress: ProgressRating,
  notes: string,
  shared?: { summary: string; actionItems: string[] },
  recordingUrl?: string,
): Student {
  const hasShared = !!(shared && shared.summary.trim().length > 0);
  const cleanedItems = (shared?.actionItems ?? [])
    .map((a) => a.trim())
    .filter((a) => a.length > 0)
    .slice(0, 3);
  const trimmedRecording = recordingUrl?.trim();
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
        recordingUrl: trimmedRecording ? trimmedRecording : undefined,
      },
    ],
  };
}

export function mutateLogIntervention(
  s: Student,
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
): Student {
  return {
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
        cause: recovery?.cause,
        ownerId: recovery?.ownerId,
        isRecoveryPlan: recovery?.isRecoveryPlan,
      },
    ],
    lastActivityDate: new Date().toISOString(),
  };
}

/** Update an existing intervention (e.g. set the outcome of a recovery plan). */
export function mutateUpdateIntervention(
  s: Student,
  interventionId: string,
  updates: {
    outcome?: string | undefined;
    cause?: string | undefined;
    ownerId?: string | undefined;
    action?: string | undefined;
  },
): Student {
  return {
    ...s,
    interventions: s.interventions.map((iv) =>
      iv.id === interventionId
        ? {
            ...iv,
            outcome: updates.outcome ?? iv.outcome,
            cause: updates.cause ?? iv.cause,
            ownerId: updates.ownerId ?? iv.ownerId,
            action: updates.action ?? iv.action,
          }
        : iv,
    ),
    lastActivityDate: new Date().toISOString(),
  };
}

export function mutateMarkRecovery(s: Student): Student {
  return {
    ...s,
    healthStatus: "Green",
    healthReason: "",
    atRiskSince: null,
    recoveredCount: s.recoveredCount + 1,
  };
}

export function mutateStampLogin(s: Student): Student {
  return {
    ...s,
    lastLoginDate: new Date().toISOString(),
    lastActivityDate: new Date().toISOString(),
  };
}

export function mutateMarkFeedbackViewed(s: Student, week: number): Student {
  const hw = s.homework[week];
  if (!hw) return s;
  return {
    ...s,
    homework: {
      ...s.homework,
      [week]: { ...hw, feedbackViewedAt: new Date().toISOString() },
    },
  };
}

export function mutateRequestCoachingTime(
  s: Student,
  week: number,
  preferredTimes: string,
  note: string,
): Student {
  return {
    ...s,
    timeRequest: { week, requestedAt: new Date().toISOString(), preferredTimes, note },
    lastActivityDate: new Date().toISOString(),
  };
}

export function mutateManualUnlockHomework(s: Student, week: number, reason: string): Student {
  return {
    ...s,
    manualUnlock: { week, unlockedAt: new Date().toISOString(), reason, csmId: s.csmId },
    lastActivityDate: new Date().toISOString(),
  };
}

export function mutateSetCoachFlag(s: Student, note: string, coachId: string): Student {
  return {
    ...s,
    coachFlag: { note: note.trim(), flaggedAt: new Date().toISOString(), flaggedBy: coachId },
  };
}

export function mutateResolveCoachFlag(s: Student, resolutionNote?: string): Student {
  if (!s.coachFlag) return s;
  const note = resolutionNote?.trim() || undefined;
  return {
    ...s,
    coachFlag: {
      ...s.coachFlag,
      resolvedAt: new Date().toISOString(),
      resolutionNote: note,
    },
  };
}

/** Set program status with pause-aware weekStartedDate shifting.
 *  When pausing, records when the pause starts. When resuming, shifts
 *  weekStartedDate forward by the actual pause duration. */
export function mutateSetProgramStatus(s: Student, status: ProgramStatus, until?: string): Student {
  return applySetProgramStatus(s, status, until);
}

/** Set the student's time zone (auto-detected on first login or chosen in onboarding). */
export function mutateSetTimezone(s: Student, timezone: string): Student {
  return { ...s, timezone: timezone.trim() || undefined };
}

/** Book a CSM call against the CSM's calendar (guidebook six-call schedule). */
export function mutateBookCsmCall(s: Student, week: number, slot: string): Student {
  const calls = s.csmCalls ?? {};
  return {
    ...s,
    csmCalls: {
      ...calls,
      [week]: { week, status: "booked", slot, bookedAt: new Date().toISOString() },
    },
    lastActivityDate: new Date().toISOString(),
  };
}

/** Mark a CSM call as done, recording whether it happened on time. */
export function mutateCompleteCsmCall(s: Student, week: number, onTime: boolean): Student {
  const calls = s.csmCalls ?? {};
  return {
    ...s,
    csmCalls: {
      ...calls,
      [week]: {
        ...(calls[week] ?? { week, status: "done" }),
        week,
        status: "done",
        completedAt: new Date().toISOString(),
        onTime,
      },
    },
    lastActivityDate: new Date().toISOString(),
  };
}

/** Save the call workspace documentation: notes, doc fields, and follow-up draft. */
export function mutateSaveCallNotes(
  s: Student,
  week: number,
  data: { notes: string; docFields: Record<string, string>; followupDraft: string },
): Student {
  const calls = s.csmCalls ?? {};
  return {
    ...s,
    csmCalls: {
      ...calls,
      [week]: {
        ...(calls[week] ?? { week, status: "booked" as const }),
        week,
        notes: data.notes,
        docFields: data.docFields,
        followupDraft: data.followupDraft,
      },
    },
    lastActivityDate: new Date().toISOString(),
  };
}

/** Mark the call's follow-up message as sent. */
export function mutateMarkCallFollowupSent(s: Student, week: number): Student {
  const calls = s.csmCalls ?? {};
  return {
    ...s,
    csmCalls: {
      ...calls,
      [week]: {
        ...(calls[week] ?? { week, status: "done" }),
        week,
        followupSentAt: new Date().toISOString(),
      },
    },
    lastActivityDate: new Date().toISOString(),
  };
}

// ---------- Twice-weekly follow-ups (guidebook section 05) ----------

/** Add a follow-up to the student's follow-ups list. */
export function mutateAddFollowup(
  s: Student,
  followup: {
    id: string;
    kind: "after_session" | "before_next";
    week: number;
    sessionWeek: number;
    draft: string;
  },
): Student {
  const followups = s.followups ?? [];
  // Don't duplicate: same kind + sessionWeek
  if (followups.some((f) => f.kind === followup.kind && f.sessionWeek === followup.sessionWeek)) {
    return s;
  }
  return {
    ...s,
    followups: [
      ...followups,
      {
        id: followup.id,
        kind: followup.kind,
        studentId: s.id,
        week: followup.week,
        sessionWeek: followup.sessionWeek,
        status: "draft",
        draft: followup.draft,
        createdAt: new Date().toISOString(),
      },
    ],
    lastActivityDate: new Date().toISOString(),
  };
}

/** Mark a follow-up as sent (the CSM sent the WhatsApp message). */
export function mutateSendFollowup(s: Student, followupId: string): Student {
  const followups = s.followups ?? [];
  return {
    ...s,
    followups: followups.map((f) =>
      f.id === followupId ? { ...f, status: "sent", sentAt: new Date().toISOString() } : f,
    ),
    lastActivityDate: new Date().toISOString(),
  };
}

/** Record whether the student replied within 48 hours. */
export function mutateRecordReply(
  s: Student,
  followupId: string,
  replied: boolean,
  note?: string,
): Student {
  const followups = s.followups ?? [];
  return {
    ...s,
    followups: followups.map((f) =>
      f.id === followupId
        ? {
            ...f,
            status: replied ? "replied" : "no_reply",
            repliedAt: new Date().toISOString(),
            note: note?.trim() || undefined,
          }
        : f,
    ),
    lastActivityDate: new Date().toISOString(),
  };
}

// ---------- Onboarding tracker (guidebook section 03) ----------

/** Mark an onboarding-tracker step as done (records the timestamp). */
export function mutateCompleteOnboardingStep(s: Student, step: OnboardingStepKey): Student {
  const steps = s.onboardingSteps ?? {};
  // Don't overwrite if already done (idempotent).
  if (steps[step]) return s;
  return {
    ...s,
    onboardingSteps: { ...steps, [step]: new Date().toISOString() },
    lastActivityDate: new Date().toISOString(),
  };
}

// Re-export Level 2 + Level 3 helpers so the store can import them all from here
export { applyRequestPause, applyDecidePauseRequest, applyCompleteOnboarding, applyAddWin };

// ---------- Approval requests (guidebook section 09) ----------

/** Create a management approval request (pause, coach change, extra coaching,
 *  discount, refund). Routes to the Head of CSMs for a decision. */
export function mutateCreateApproval(
  s: Student,
  type: ApprovalType,
  summary: string,
  detail?: Record<string, string>,
): Student {
  const approvals = s.approvals ?? [];
  return {
    ...s,
    approvals: [
      ...approvals,
      {
        id: `ap-${Date.now()}`,
        type,
        status: "pending",
        requestedBy: s.csmId,
        requestedAt: new Date().toISOString(),
        summary: summary.trim(),
        detail: detail && Object.keys(detail).length > 0 ? detail : undefined,
      },
    ],
    lastActivityDate: new Date().toISOString(),
  };
}

/** Decide an approval request (approve or decline). Records who decided and
 *  their note. */
export function mutateDecideApproval(
  s: Student,
  approvalId: string,
  decision: "approved" | "declined",
  decidedBy: string,
  note?: string,
): Student {
  const approvals = s.approvals ?? [];
  return {
    ...s,
    approvals: approvals.map((a) =>
      a.id === approvalId
        ? {
            ...a,
            status: decision,
            decidedBy,
            decidedAt: new Date().toISOString(),
            decisionNote: note?.trim() || undefined,
          }
        : a,
    ),
    lastActivityDate: new Date().toISOString(),
  };
}

// ---------- Outcomes and evidence log (guidebook section 06) ----------

/** Add a career outcome (application, interview, offer, etc.) logged by the
 *  student or CSM. Replaces the old "leads" results numbers. */
export function mutateAddOutcome(
  s: Student,
  outcome: {
    type: OutcomeType;
    company: string;
    role: string;
    date: string;
    stage: string;
    outcome: string;
    note?: string | undefined;
    evidenceUrl?: string | undefined;
    evidenceFileName?: string | undefined;
    evidenceRedacted?: boolean | undefined;
    loggedBy: string;
  },
): Student {
  const outcomes = s.outcomes ?? [];
  return {
    ...s,
    outcomes: [
      ...outcomes,
      {
        id: `oc-${Date.now()}`,
        type: outcome.type,
        company: outcome.company.trim(),
        role: outcome.role.trim(),
        date: outcome.date,
        stage: outcome.stage.trim(),
        outcome: outcome.outcome.trim(),
        note: outcome.note?.trim() || undefined,
        evidenceUrl: outcome.evidenceUrl?.trim() || undefined,
        evidenceFileName: outcome.evidenceFileName || undefined,
        evidenceRedacted: outcome.evidenceRedacted ?? false,
        verification: "unverified" as const,
        loggedBy: outcome.loggedBy,
        loggedAt: new Date().toISOString(),
      },
    ],
    lastActivityDate: new Date().toISOString(),
  };
}

/** Verify an outcome (CSM confirms the evidence). Never "dishonest" — only
 *  Verified or Unverified. */
export function mutateVerifyOutcome(s: Student, outcomeId: string, verifiedBy: string): Student {
  const outcomes = s.outcomes ?? [];
  return {
    ...s,
    outcomes: outcomes.map((o) =>
      o.id === outcomeId
        ? {
            ...o,
            verification: "verified" as const,
            verifiedBy,
            verifiedAt: new Date().toISOString(),
          }
        : o,
    ),
    lastActivityDate: new Date().toISOString(),
  };
}

// ---------- Coach-confirmed milestones (guidebook section 06, item 16) ----------

/** Confirm a program milestone (CV or LinkedIn completion). Coach-only —
 *  the CSM can see but not change these. */
export function mutateConfirmMilestone(
  s: Student,
  key: MilestoneKey,
  confirmedBy: string,
  note?: string,
): Student {
  const milestones: Record<MilestoneKey, Milestone> =
    s.milestones ?? ({} as Record<MilestoneKey, Milestone>);
  return {
    ...s,
    milestones: {
      ...milestones,
      [key]: {
        key,
        confirmedAt: new Date().toISOString(),
        confirmedBy,
        note: note?.trim() || undefined,
      },
    },
    lastActivityDate: new Date().toISOString(),
  };
}

export function mutateAddHeadFlag(
  s: Student,
  to: "head_csm" | "head_coach",
  reason: string,
  note: string,
  flaggedBy: string,
): Student {
  const flags = s.headFlags ?? [];
  const flag: import("./head-flags").HeadFlag = {
    id: `hf-${Date.now()}`,
    to,
    reason: reason.trim(),
    note: note.trim(),
    flaggedBy,
    flaggedAt: new Date().toISOString(),
    status: "open",
  };
  return { ...s, headFlags: [...flags, flag] };
}

export function mutateResolveHeadFlag(
  s: Student,
  flagId: string,
  resolvedBy: string,
  resolutionNote?: string,
): Student {
  const flags = s.headFlags ?? [];
  return {
    ...s,
    headFlags: flags.map((f) =>
      f.id === flagId
        ? {
            ...f,
            status: "resolved",
            resolvedBy,
            resolvedAt: new Date().toISOString(),
            resolutionNote: resolutionNote?.trim() || undefined,
          }
        : f,
    ),
  };
}

/** Step 5 — heads can edit / approve the coach's homework feedback. */
export function mutateEditHomeworkReview(
  s: Student,
  week: number,
  review: {
    feedback: string;
    focusPoint?: string | undefined;
    videoUrl?: string | undefined;
  },
  editedBy?: string,
  editedByName?: string | undefined,
): Student {
  const hw = s.homework[week];
  if (!hw) return s;
  return {
    ...s,
    homework: {
      ...s.homework,
      [week]: {
        ...hw,
        coachFeedback: review.feedback,
        feedbackAt: new Date().toISOString(),
        feedbackFocusPoint: review.focusPoint,
        feedbackVideoUrl: review.videoUrl,
        reviewStatus: "Feedback ready",
        feedbackEditedBy: editedBy,
        feedbackEditedAt: new Date().toISOString(),
        feedbackEditedByName: editedByName,
      },
    },
    lastActivityDate: new Date().toISOString(),
  };
}

/** Step 5 — ClickUp-style profile comment on a student record. */
export function mutateAddProfileComment(
  s: Student,
  comment: {
    text: string;
    by: string;
    byName: string;
    byRole: string;
    target?: string | undefined;
  },
): Student {
  const c: import("./profile-comments").ProfileComment = {
    id: `pc-${Date.now()}`,
    text: comment.text,
    by: comment.by,
    byName: comment.byName,
    byRole: comment.byRole,
    at: new Date().toISOString(),
    ...(comment.target ? { target: comment.target } : {}),
  };
  return { ...s, comments: [...(s.comments ?? []), c] };
}
