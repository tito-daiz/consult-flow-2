// Server-only mutation dispatcher. Applies a named pure mutation helper
// to a Student and returns the next Student. Imported by data-write.functions.ts
// so the server function stays a thin wrapper.

import type {
  Student,
  CallOutcome,
  ProgressRating,
  OnboardingStatus,
  OnboardingStepKey,
  ProgramStatus,
  ApprovalType,
  OutcomeType,
  MilestoneKey,
  VaTaskType,
} from "./types";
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
  mutateAddHeadFlag,
  mutateResolveHeadFlag,
  mutateEditHomeworkReview,
  mutateAddProfileComment,
  mutateSetProgramStatus,
  mutateSetTimezone,
  mutateBookCsmCall,
  mutateCompleteCsmCall,
  mutateSaveCallNotes,
  mutateMarkCallFollowupSent,
  mutateAddFollowup,
  mutateSendFollowup,
  mutateRecordReply,
  mutateUpdateIntervention,
  mutateCompleteOnboardingStep,
  mutateCreateApproval,
  mutateDecideApproval,
  mutateAddOutcome,
  mutateVerifyOutcome,
  mutateConfirmMilestone,
  applyRequestPause,
  applyDecidePauseRequest,
  applyCompleteOnboarding,
  applyAddWin,
  type SubmitHomeworkData,
} from "./student-mutations";
import { mutateSaveGraduationReport } from "./graduation-report";
import {
  mutateStartAdditionalSupport,
  mutateDecideAdditionalSupport,
  mutateEndAdditionalSupport,
} from "./additional-support";
import { waiveCsmCall } from "./csm-calls";
import { mutateCreateVaTask, mutateCompleteVaTask } from "./va-tasks";
import {
  mutateStartOffboarding,
  mutateToggleOffboardingStep,
  mutateSetOffboardingFinalStatus,
  mutateSetOffboardingMeta,
  type OffboardingStepKey,
  type OffboardingFinalStatus,
} from "./offboarding";
import {
  mutateSetConsent,
  mutateAddGrowthSignal,
  mutateAddReferral,
  mutateUpdateReferral,
  type ConsentType,
  type GrowthSignalType,
} from "./consent-growth";
import {
  mutateSendPaymentReminder,
  mutateEscalatePayment,
  mutateDecidePaymentEscalation,
  mutateReactivatePayment,
} from "./payments";
import { mutateLogGroupSession } from "./group-session-mutations";
import { advanceOnboarding } from "./onboarding";
import {
  mutateOpenRefundCase,
  mutateAddRefundCaseEntry,
  mutateCloseRefundCase,
} from "./refund-cases";
import { mutateSendMessage } from "./messages";
import { mutateSendFollowupInChat } from "./followup-chat";
import type { Message } from "./message-types";

export function applyMutation(
  student: Student,
  mutation: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  params: any,
): Student {
  const p = params as Record<string, unknown>;
  switch (mutation) {
    case "bookCoachingCall":
      // Pass the real video link from the booking response (if present) so the
      // student's Join button opens the actual meeting, not a generated fallback.
      return mutateBookCoachingCall(
        student,
        p["week"] as number,
        p["slot"] as string,
        p["videoLink"] as string | undefined,
      );
    case "submitHomework":
      return mutateSubmitHomework(student, p["week"] as number, p["data"] as SubmitHomeworkData);
    case "submitCheckin":
      return mutateSubmitCheckin(
        student,
        p["week"] as number,
        p["rating"] as number,
        p["metric1"] as number | undefined,
        p["metric2"] as number | undefined,
      );
    case "addCoachFeedback":
      return mutateAddCoachFeedback(student, p["week"] as number, p["feedback"] as string);
    case "submitFeedback":
      return mutateSubmitFeedback(student, p["week"] as number, p["rating"] as number);
    case "logSessionNote":
      return mutateLogSessionNote(
        student,
        p["week"] as number,
        p["outcome"] as CallOutcome,
        p["progress"] as ProgressRating,
        p["notes"] as string,
        p["shared"] as { summary: string; actionItems: string[] } | undefined,
        p["recordingUrl"] as string | undefined,
      );
    case "logIntervention":
      return mutateLogIntervention(
        student,
        p["reason"] as string,
        p["action"] as string,
        p["outcome"] as string,
        p["followUp"] as string | undefined,
        p["shareWithCoach"] as boolean | undefined,
        p["recovery"] as
          | {
              cause?: string | undefined;
              ownerId?: string | undefined;
              isRecoveryPlan?: boolean | undefined;
            }
          | undefined,
      );
    case "updateIntervention":
      return mutateUpdateIntervention(student, p["interventionId"] as string, {
        outcome: p["outcome"] as string | undefined,
        cause: p["cause"] as string | undefined,
        ownerId: p["ownerId"] as string | undefined,
        action: p["action"] as string | undefined,
      });
    case "markRecovery":
      return mutateMarkRecovery(student);
    case "stampLogin":
      return mutateStampLogin(student);
    case "markFeedbackViewed":
      return mutateMarkFeedbackViewed(student, p["week"] as number);
    case "requestCoachingTime":
      return mutateRequestCoachingTime(
        student,
        p["week"] as number,
        p["preferredTimes"] as string,
        p["note"] as string,
      );
    case "manualUnlockHomework":
      return mutateManualUnlockHomework(student, p["week"] as number, p["reason"] as string);
    case "setCoachFlag":
      return mutateSetCoachFlag(student, p["note"] as string, p["coachId"] as string);
    case "addHeadFlag":
      return mutateAddHeadFlag(
        student,
        p["to"] as "head_csm" | "head_coach",
        p["reason"] as string,
        p["note"] as string,
        p["flaggedBy"] as string,
      );
    case "resolveHeadFlag":
      return mutateResolveHeadFlag(
        student,
        p["flagId"] as string,
        p["resolvedBy"] as string,
        p["resolutionNote"] as string | undefined,
      );
    case "editHomeworkReview":
      return mutateEditHomeworkReview(
        student,
        p["week"] as number,
        {
          feedback: p["feedback"] as string,
          focusPoint: p["focusPoint"] as string | undefined,
          videoUrl: p["videoUrl"] as string | undefined,
        },
        p["editedBy"] as string | undefined,
        p["editedByName"] as string | undefined,
      );
    case "addProfileComment":
      return mutateAddProfileComment(student, {
        text: p["text"] as string,
        by: p["by"] as string,
        byName: p["byName"] as string,
        byRole: p["byRole"] as string,
        target: p["target"] as string | undefined,
      });
    case "resolveCoachFlag":
      return mutateResolveCoachFlag(student, p["resolutionNote"] as string | undefined);
    case "setProgramStatus":
      return mutateSetProgramStatus(
        student,
        p["status"] as ProgramStatus,
        p["until"] as string | undefined,
      );
    case "requestPause":
      return applyRequestPause(student, p["reason"] as string, p["resumeDate"] as string);
    case "decidePauseRequest":
      return applyDecidePauseRequest(
        student,
        p["decision"] as "approved" | "denied",
        p["csmId"] as string,
        p["note"] as string | undefined,
      );
    case "completeOnboarding":
      return applyCompleteOnboarding(student);
    case "addWin":
      return applyAddWin(student, p["week"] as number, p["text"] as string);
    case "reassignStaff":
      return p["role"] === "coach"
        ? { ...student, coachId: p["staffId"] as string }
        : { ...student, csmId: p["staffId"] as string };
    case "setOnboardingStatus":
      return {
        ...student,
        onboardingStatus: advanceOnboarding(
          student.onboardingStatus,
          p["status"] as OnboardingStatus,
        ),
      };
    case "setTimezone":
      return mutateSetTimezone(student, p["timezone"] as string);
    case "bookCsmCall":
      return mutateBookCsmCall(student, p["week"] as number, p["slot"] as string);
    case "completeCsmCall":
      return mutateCompleteCsmCall(student, p["week"] as number, p["onTime"] as boolean);
    case "waiveCsmCall":
      return waiveCsmCall(student, p["week"] as number, p["by"] as string, p["reason"] as string);
    case "saveCallNotes":
      return mutateSaveCallNotes(student, p["week"] as number, {
        notes: p["notes"] as string,
        docFields: p["docFields"] as Record<string, string>,
        followupDraft: p["followupDraft"] as string,
      });
    case "markCallFollowupSent":
      return mutateMarkCallFollowupSent(student, p["week"] as number);
    case "addFollowup":
      return mutateAddFollowup(student, {
        id: p["id"] as string,
        kind: p["kind"] as "after_session" | "before_next",
        week: p["week"] as number,
        sessionWeek: p["sessionWeek"] as number,
        draft: p["draft"] as string,
      });
    case "sendFollowup":
      return mutateSendFollowup(student, p["followupId"] as string);
    case "sendFollowupInChat": {
      const result = mutateSendFollowupInChat(
        student,
        p["followupId"] as string,
        p["draftText"] as string,
      );
      // The caller (data-write.functions.ts) persists the message into
      // student_messages and the student diff separately. We return the
      // updated student; the message is passed via params for the caller.
      (p as Record<string, unknown>)["__chatMessage"] = result.message;
      return result.student;
    }
    case "recordReply":
      return mutateRecordReply(
        student,
        p["followupId"] as string,
        p["replied"] as boolean,
        p["note"] as string | undefined,
      );
    case "completeOnboardingStep":
      return mutateCompleteOnboardingStep(student, p["step"] as OnboardingStepKey);
    case "createApproval":
      return mutateCreateApproval(
        student,
        p["type"] as ApprovalType,
        p["summary"] as string,
        p["detail"] as Record<string, string> | undefined,
      );
    case "decideApproval":
      return mutateDecideApproval(
        student,
        p["approvalId"] as string,
        p["decision"] as "approved" | "declined",
        p["decidedBy"] as string,
        p["note"] as string | undefined,
      );
    case "addOutcome":
      return mutateAddOutcome(student, {
        type: p["type"] as OutcomeType,
        company: p["company"] as string,
        role: p["role"] as string,
        date: p["date"] as string,
        stage: p["stage"] as string,
        outcome: p["outcome"] as string,
        note: p["note"] as string | undefined,
        evidenceUrl: p["evidenceUrl"] as string | undefined,
        evidenceFileName: p["evidenceFileName"] as string | undefined,
        evidenceRedacted: p["evidenceRedacted"] as boolean | undefined,
        loggedBy: p["loggedBy"] as string,
      });
    case "verifyOutcome":
      return mutateVerifyOutcome(student, p["outcomeId"] as string, p["verifiedBy"] as string);
    case "confirmMilestone":
      return mutateConfirmMilestone(
        student,
        p["key"] as MilestoneKey,
        p["confirmedBy"] as string,
        p["note"] as string | undefined,
      );
    case "createVaTask":
      return mutateCreateVaTask(
        student,
        p["type"] as VaTaskType,
        p["requestedBy"] as string,
        p["note"] as string | undefined,
      );
    case "completeVaTask":
      return mutateCompleteVaTask(student, p["taskId"] as string);
    case "logGroupSession":
      return mutateLogGroupSession(student, {
        week: p["week"] as number,
        date: p["date"] as string,
        title: p["title"] as string | undefined,
        attendees: p["attendees"] as string[],
        loggedBy: p["loggedBy"] as string,
      });
    case "sendPaymentReminder":
      return mutateSendPaymentReminder(student, p["instalmentLabel"] as string);
    case "escalatePayment":
      return mutateEscalatePayment(student, p["instalmentLabel"] as string, p["summary"] as string);
    case "decidePaymentEscalation":
      return mutateDecidePaymentEscalation(
        student,
        p["decision"] as "approved" | "declined",
        p["decidedBy"] as string,
        p["note"] as string | undefined,
      );
    case "reactivatePayment":
      return mutateReactivatePayment(
        student,
        p["instalmentLabel"] as string,
        p["paidAt"] as string,
      );
    case "saveGraduationReport":
      return mutateSaveGraduationReport(student, p["text"] as string, p["reviewed"] as boolean);
    case "startAdditionalSupport":
      return mutateStartAdditionalSupport(student, p["pack"] as string, p["requestedBy"] as string);
    case "decideAdditionalSupport":
      return mutateDecideAdditionalSupport(
        student,
        p["decision"] as "approved" | "declined",
        p["decidedBy"] as string,
        p["note"] as string | undefined,
      );
    case "endAdditionalSupport":
      return mutateEndAdditionalSupport(student, p["note"] as string | undefined);
    case "startOffboarding":
      return mutateStartOffboarding(student);
    case "toggleOffboardingStep":
      return mutateToggleOffboardingStep(student, p["step"] as OffboardingStepKey);
    case "setOffboardingFinalStatus":
      return mutateSetOffboardingFinalStatus(student, p["finalStatus"] as OffboardingFinalStatus);
    case "setOffboardingMeta":
      return mutateSetOffboardingMeta(
        student,
        p["nextOwner"] as string,
        p["finalFollowupDate"] as string,
      );
    case "setConsent":
      return mutateSetConsent(
        student,
        p["type"] as ConsentType,
        p["status"] as "pending" | "granted" | "declined",
        p["requestedBy"] as string,
        p["note"] as string | undefined,
      );
    case "addGrowthSignal":
      return mutateAddGrowthSignal(
        student,
        p["type"] as GrowthSignalType,
        p["description"] as string,
        p["createdBy"] as string,
      );
    case "addReferral": {
      const refArg: {
        referredName: string;
        referredContact: string;
        enrolmentValue?: number;
        note?: string;
      } = {
        referredName: p["referredName"] as string,
        referredContact: p["referredContact"] as string,
      };
      if (p["enrolmentValue"] != null) refArg.enrolmentValue = p["enrolmentValue"] as number;
      if (p["note"] != null) refArg.note = p["note"] as string;
      return mutateAddReferral(student, refArg, p["createdBy"] as string);
    }
    case "updateReferral": {
      const upd: {
        status?: "pending" | "enrolled" | "paid" | "not_enrolled";
        enrolmentValue?: number;
        note?: string;
      } = {};
      if (p["status"] != null)
        upd.status = p["status"] as "pending" | "enrolled" | "paid" | "not_enrolled";
      if (p["enrolmentValue"] != null) upd.enrolmentValue = p["enrolmentValue"] as number;
      if (p["note"] != null) upd.note = p["note"] as string;
      return mutateUpdateReferral(student, p["referralId"] as string, upd);
    }
    case "openRefundCase":
      return mutateOpenRefundCase(student, p["approvalId"] as string, p["createdBy"] as string);
    case "addRefundCaseEntry":
      return mutateAddRefundCaseEntry(
        student,
        p["caseId"] as string,
        p["section"] as "chats" | "recordings" | "notes",
        p["text"] as string,
        p["by"] as string,
      );
    case "closeRefundCase":
      return mutateCloseRefundCase(student, p["caseId"] as string);
    case "sendMessage": {
      const msg = p["message"] as Omit<Message, "id" | "at"> & {
        at?: string | undefined;
      };
      return mutateSendMessage(student, {
        text: msg.text,
        senderId: msg.senderId,
        senderRole: msg.senderRole,
        senderName: msg.senderName,
        ...(msg.at !== undefined ? { at: msg.at } : {}),
      });
    }
    default:
      return student;
  }
}
