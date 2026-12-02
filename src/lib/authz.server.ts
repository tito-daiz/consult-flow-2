// Server-side authorization for the generic mutation endpoint.
// Given the verified session (userId + claims) and the target student +
// mutation name, decides whether the caller is allowed to act.

import type { Student } from "./types";

// Mutations a student may perform on their OWN record only.
export const STUDENT_MUTATIONS = new Set([
  "submitHomework",
  "submitCheckin",
  "submitFeedback",
  "addWin",
  "addOutcome",
  "requestPause",
  "setTimezone",
  "completeOnboardingStep",
  "completeOnboarding",
  "bookCoachingCall",
  "bookCsmCall",
  "requestCoachingTime",
  "markFeedbackViewed",
  "stampLogin",
  "sendMessage",
  "setConsent",
  "addGrowthSignal",
  "addReferral",
]);

// Mutations a staff member may perform on assigned students (leadership/heads: any).
// sendMessage is also in STUDENT_MUTATIONS — a student writes to their own
// thread, and staff write to their assigned student's thread.
export const STAFF_MUTATIONS = new Set([
  "addCoachFeedback",
  "logSessionNote",
  "logIntervention",
  "updateIntervention",
  "markRecovery",
  "manualUnlockHomework",
  "setCoachFlag",
  "resolveCoachFlag",
  "addHeadFlag",
  "resolveHeadFlag",
  "addProfileComment",
  "setProgramStatus",
  "decidePauseRequest",
  "reassignStaff",
  "setOnboardingStatus",
  "bookCsmCall",
  "completeCsmCall",
  "waiveCsmCall",
  "saveCallNotes",
  "markCallFollowupSent",
  "addFollowup",
  "sendFollowup",
  "sendFollowupInChat",
  "recordReply",
  "createApproval",
  "decideApproval",
  "verifyOutcome",
  "confirmMilestone",
  "createVaTask",
  "completeVaTask",
  "logGroupSession",
  "sendPaymentReminder",
  "escalatePayment",
  "decidePaymentEscalation",
  "reactivatePayment",
  "saveGraduationReport",
  "startAdditionalSupport",
  "decideAdditionalSupport",
  "endAdditionalSupport",
  "startOffboarding",
  "toggleOffboardingStep",
  "setOffboardingFinalStatus",
  "setOffboardingMeta",
  "updateReferral",
  "openRefundCase",
  "addRefundCaseEntry",
  "closeRefundCase",
  "sendMessage",
]);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SupaClient = any;

/** Load the caller's identity from the verified session: staff id + role,
 *  their own student id (if any), and all their user_roles. */
export async function loadCallerIdentity(
  supa: SupaClient,
  userId: string,
): Promise<{
  staffId: string | undefined;
  staffRole: string | undefined;
  myStudentId: string | undefined;
  userRoles: string[];
  isLeadership: boolean;
  isHead: boolean;
}> {
  const [staffRow, myStudentRow, rolesRows] = await Promise.all([
    supa.from("staff").select("id,role,email").eq("user_id", userId).maybeSingle(),
    supa.from("students").select("id,user_id").eq("user_id", userId).maybeSingle(),
    supa.from("user_roles").select("role").eq("user_id", userId),
  ]);

  const staffId = (staffRow.data as { id?: string } | null)?.id ?? undefined;
  const staffRole = (staffRow.data as { role?: string } | null)?.role ?? undefined;
  const myStudentId = (myStudentRow.data as { id?: string } | null)?.id ?? undefined;
  const userRoles = ((rolesRows.data as { role: string }[] | null) ?? []).map((r) => r.role);
  const isLeadership =
    userRoles.includes("admin") ||
    userRoles.includes("leadership") ||
    staffRole === "admin" ||
    staffRole === "leadership";
  const isHead =
    userRoles.includes("head_csm") ||
    userRoles.includes("head_coach") ||
    staffRole === "head_csm" ||
    staffRole === "head_coach";

  return { staffId, staffRole, myStudentId, userRoles, isLeadership, isHead };
}

/** Authorize a mutation. Throws if the caller may not act on this student
 *  with this mutation.
 *
 *  A mutation may be valid for both students and staff (e.g. sendMessage:
 *  a student writes to their own thread, staff write to their assigned
 *  student's thread). In that case the caller is authorized if EITHER the
 *  student-self check OR the staff-assigned check passes. */
export function authorizeMutation(
  identity: Awaited<ReturnType<typeof loadCallerIdentity>>,
  student: Student,
  mutation: string,
): void {
  const isStudentMutation = STUDENT_MUTATIONS.has(mutation);
  const isStaffMutation = STAFF_MUTATIONS.has(mutation);

  if (!isStudentMutation && !isStaffMutation) {
    throw new Error(`Unknown mutation: ${mutation}`);
  }

  // Student-self check: the caller is the student on their own record.
  const studentSelfOk = isStudentMutation && student.id === identity.myStudentId;

  // Staff-assigned check: leadership/heads act on any student; other staff
  // only on students assigned to them.
  let staffOk = false;
  if (isStaffMutation) {
    if (identity.isLeadership || identity.isHead) {
      staffOk = true;
    } else {
      staffOk =
        (identity.staffId !== undefined && student.coachId === identity.staffId) ||
        student.csmId === identity.staffId;
    }
  }

  if (!studentSelfOk && !staffOk) {
    // Give the most relevant error message for the caller's situation.
    if (isStaffMutation && !identity.isLeadership && !identity.isHead) {
      throw new Error("Unauthorized: this student is not assigned to you.");
    }
    throw new Error("Unauthorized: you can only act on your own record.");
  }
}
