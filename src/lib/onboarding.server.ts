// Server-only onboarding processor — the shared core that both the
// auth-protected server function (onboardFromGhlFn, called from the ops
// Automation test panel) and the CRM webhook route (/api/onboard) call.
//
// The webhook has no Cloud session, so it cannot call the requireSupabaseAuth
// server function directly. Instead both paths verify their caller (auth
// middleware vs webhook secret) and then hand off to this helper, which does
// the actual student creation, role assignment, and CRM event firing.

import { fetchAllStudents, fetchStaff } from "./data.server";
import { buildOnboardedStudent, type OnboardingPayload, type OnboardingResult } from "./onboarding";
import { insertStudentRow } from "./student-write.server";
import { trackEvent } from "./crm.server";
import { publicConfig } from "./config";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SupaAdmin = any;

/**
 * Process a CRM onboarding payload: dedup, assign coach by capacity, create
 * the auth user with a recovery link, insert the student row (is_test=false
 * — these are real enrolments), and fire the CRM welcome / set-password /
 * sync-back events. Idempotent on ghlContactId.
 */
export async function runOnboardFromGhl(
  admin: SupaAdmin,
  payload: OnboardingPayload,
): Promise<OnboardingResult> {
  const { getOrCreateAuthUserWithResetLink } = await import("./seed.server");

  const allStudents = await fetchAllStudents(admin);
  const allStaff = await fetchStaff(admin);
  const { student, duplicate, coachId, csmId, reason } = buildOnboardedStudent(
    allStudents,
    allStaff,
    payload,
  );

  if (duplicate || !student) {
    return {
      ok: true,
      duplicate: true,
      coachName: allStaff.find((x) => x.id === (coachId ?? ""))?.name,
      csmName: allStaff.find((x) => x.id === csmId)?.name,
      reason: undefined,
    };
  }

  // Create auth user with a random password nobody knows + a recovery link.
  const redirectTo = `${publicConfig.portalLoginUrl || "/auth"}`;
  const { uid, resetLink } = await getOrCreateAuthUserWithResetLink(
    admin,
    student.email,
    student.name,
    redirectTo,
  );
  await admin
    .from("user_roles")
    .upsert({ user_id: uid, role: "student" }, { onConflict: "user_id,role" });
  // Real enrolment from the CRM webhook — never a test account.
  const newId = await insertStudentRow(admin, student, uid, false);

  // CRM events — include the GHL contact ID whenever we have it so the CRM
  // workflow can identify the exact contact (email is the fallback key).
  const contactObj = {
    email: student.email,
    name: student.name,
    phone: student.phone,
    contactId: student.ghlContactId ?? undefined,
  };

  await trackEvent("student_onboarded", contactObj, {
    program: student.program,
    coachId: coachId ?? "",
    csmId,
    week: "1",
  });
  if (coachId) {
    await trackEvent("portal_sync_back", contactObj, {
      assigned_coach: coachId,
      program_start_date: student.startDate,
      portal_status: "account_created",
      tag: "portal-created",
    });
  } else {
    await trackEvent("onboarding_no_coach", contactObj, { reason: reason ?? "" });
  }

  // Fire welcome + set-password events → CRM workflow sends welcome email
  // and WhatsApp with the recovery link (never the password itself).
  await trackEvent("student_welcome", contactObj, {
    portal_login_url: publicConfig.portalLoginUrl || "/auth",
    coach_name: coachId ? (allStaff.find((x) => x.id === coachId)?.name ?? "") : "",
    csm_name: allStaff.find((x) => x.id === csmId)?.name ?? "",
  });
  if (resetLink) {
    await trackEvent("student_set_password", contactObj, {
      set_password_url: resetLink,
      portal_login_url: publicConfig.portalLoginUrl || "/auth",
    });
  }
  await admin.from("students").update({ onboarding_status: "welcome_sent" }).eq("id", newId);

  return {
    ok: true,
    duplicate: false,
    coachName: coachId ? allStaff.find((x) => x.id === coachId)?.name : undefined,
    csmName: allStaff.find((x) => x.id === csmId)?.name,
    waiting: !coachId,
    reason,
  };
}
