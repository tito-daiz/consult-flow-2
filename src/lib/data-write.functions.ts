// Thin server-function wrappers for writes. Safe to import from routes/
// components — the build replaces these with RPC stubs in client bundles.
// All real work is in data.server.ts / mutations.server.ts.

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  fetchStudent,
  fetchStaff,
  fetchAllStudents,
  fetchActiveAnnouncements,
  setAnnouncement as dbSetAnnouncement,
  clearAnnouncements as dbClearAnnouncements,
} from "./data.server";
import { persistStudentDiff, insertStudentRow } from "./student-write.server";
import { applyMutation } from "./mutations.server";
import { buildOnboardedStudent, OnboardingPayloadSchema, samplePayload } from "./onboarding";
import { trackEvent } from "./crm.server";
import { publicConfig } from "./config";
import type { Student, Staff } from "./types";

// ---------- Generic student mutation ----------

export const mutateStudentFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      studentId: z.string(),
      mutation: z.string(),
      params: z.record(z.string(), z.unknown()),
    }),
  )
  .handler(async ({ context, data }) => {
    const oldStudent = await fetchStudent(context.supabase, data.studentId);
    if (!oldStudent) throw new Error("Student not found");
    const newStudent = applyMutation(oldStudent, data.mutation, data.params);
    await persistStudentDiff(context.supabase, oldStudent, newStudent);

    // Fire CRM notification events for mutations that require student-facing
    // notifications. The CRM workflow listens for these event keys and sends
    // the email / WhatsApp message. The app never sends messages directly —
    // it only fires the event so the CRM workflow can act on it.
    const contact = {
      email: newStudent.email,
      name: newStudent.name,
      phone: newStudent.phone,
    };
    const m = data.mutation;

    if (m === "addCoachFeedback") {
      // Coach submitted feedback on homework → notify the student
      const week = (data.params as Record<string, unknown>)["week"] as number;
      await trackEvent("feedback_ready", contact, {
        week: String(week),
        student_name: newStudent.name,
        portal_url: publicConfig.portalLoginUrl || "/auth",
      });
    }

    if (m === "bookCoachingCall") {
      // Coaching call booked → fire homework-due reminder + call reminder.
      // The CRM workflow schedules a reminder for the homework that's due
      // before the next session, and a call reminder with the slot + link.
      const week = (data.params as Record<string, unknown>)["week"] as number;
      const booked = newStudent.bookedCall;
      await trackEvent("homework_due_reminder", contact, {
        week: String(week),
        next_week: String(week + 1),
        student_name: newStudent.name,
        portal_url: publicConfig.portalLoginUrl || "/auth",
      });
      if (booked) {
        await trackEvent("call_reminder", contact, {
          call_type: "coaching",
          week: String(week),
          slot: booked.slot,
          video_link: booked.videoLink,
          student_name: newStudent.name,
        });
      }
    }

    if (m === "bookCsmCall") {
      // CSM call booked → fire a call reminder with the slot
      const week = (data.params as Record<string, unknown>)["week"] as number;
      const call = newStudent.csmCalls?.[week];
      if (call) {
        await trackEvent("call_reminder", contact, {
          call_type: "csm",
          week: String(week),
          slot: call.slot ?? "",
          student_name: newStudent.name,
        });
      }
    }

    return newStudent as Student;
  });

// ---------- Announcements ----------

export const saveAnnouncementFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ text: z.string(), activeUntil: z.string() }))
  .handler(async ({ context, data }) => {
    await dbSetAnnouncement(context.supabase, data.text, data.activeUntil);
    return fetchActiveAnnouncements(context.supabase);
  });

export const clearAnnouncementsFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await dbClearAnnouncements(context.supabase);
    return fetchActiveAnnouncements(context.supabase);
  });

// ---------- Onboarding (webhook + manual + simulate) ----------

export const onboardFromGhlFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(OnboardingPayloadSchema)
  .handler(async ({ data: payload }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { getOrCreateAuthUserWithResetLink } = await import("./seed.server");

    const allStudents = await fetchAllStudents(supabaseAdmin);
    const allStaff = await fetchStaff(supabaseAdmin);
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
      supabaseAdmin,
      student.email,
      student.name,
      redirectTo,
    );
    await supabaseAdmin
      .from("user_roles")
      .upsert({ user_id: uid, role: "student" }, { onConflict: "user_id,role" });
    const newId = await insertStudentRow(supabaseAdmin, student, uid);

    // CRM events
    await trackEvent(
      "student_onboarded",
      { email: student.email, name: student.name, phone: student.phone },
      { program: student.program, coachId: coachId ?? "", csmId, week: "1" },
    );
    if (coachId) {
      await trackEvent(
        "portal_sync_back",
        { email: student.email, name: student.name },
        {
          assigned_coach: coachId,
          program_start_date: student.startDate,
          portal_status: "account_created",
          tag: "portal-created",
        },
      );
    } else {
      await trackEvent("onboarding_no_coach", { email: student.email }, { reason: reason ?? "" });
    }

    // Fire welcome + set-password events → CRM workflow sends welcome email
    // and WhatsApp with the recovery link (never the password itself).
    await trackEvent(
      "student_welcome",
      { email: student.email, name: student.name, phone: student.phone },
      {
        portal_login_url: publicConfig.portalLoginUrl || "/auth",
        coach_name: coachId ? (allStaff.find((x) => x.id === coachId)?.name ?? "") : "",
        csm_name: allStaff.find((x) => x.id === csmId)?.name ?? "",
      },
    );
    if (resetLink) {
      await trackEvent(
        "student_set_password",
        { email: student.email, name: student.name, phone: student.phone },
        { set_password_url: resetLink, portal_login_url: publicConfig.portalLoginUrl || "/auth" },
      );
    }
    await supabaseAdmin
      .from("students")
      .update({ onboarding_status: "welcome_sent" })
      .eq("id", newId);

    return {
      ok: true,
      duplicate: false,
      coachName: coachId ? allStaff.find((x) => x.id === coachId)?.name : undefined,
      csmName: allStaff.find((x) => x.id === csmId)?.name,
      waiting: !coachId,
      reason,
    };
  });

export const simulateEnrollmentFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { getOrCreateAuthUserWithResetLink } = await import("./seed.server");
    const { buildOnboardedStudent } = await import("./onboarding");
    const { insertStudentRow } = await import("./student-write.server");

    const allStudents = await fetchAllStudents(supabaseAdmin);
    const allStaff = await fetchStaff(supabaseAdmin);
    const count = allStudents.filter(
      (s) => s.email.startsWith("sim") && s.email.endsWith("@student.com"),
    ).length;
    const payload = samplePayload(count + 1);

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

    const redirectTo = `${publicConfig.portalLoginUrl || "/auth"}`;
    const { uid, resetLink } = await getOrCreateAuthUserWithResetLink(
      supabaseAdmin,
      student.email,
      student.name,
      redirectTo,
    );
    await supabaseAdmin
      .from("user_roles")
      .upsert({ user_id: uid, role: "student" }, { onConflict: "user_id,role" });
    const newId = await insertStudentRow(supabaseAdmin, student, uid);

    await trackEvent(
      "student_onboarded",
      { email: student.email, name: student.name, phone: student.phone },
      { program: student.program, coachId: coachId ?? "", csmId, week: "1" },
    );

    // Fire welcome + set-password events → CRM workflow sends welcome email
    // and WhatsApp with the recovery link (never the password itself).
    await trackEvent(
      "student_welcome",
      { email: student.email, name: student.name, phone: student.phone },
      {
        portal_login_url: publicConfig.portalLoginUrl || "/auth",
        coach_name: coachId ? (allStaff.find((x) => x.id === coachId)?.name ?? "") : "",
        csm_name: allStaff.find((x) => x.id === csmId)?.name ?? "",
      },
    );
    if (resetLink) {
      await trackEvent(
        "student_set_password",
        { email: student.email, name: student.name, phone: student.phone },
        { set_password_url: resetLink, portal_login_url: publicConfig.portalLoginUrl || "/auth" },
      );
    }
    await supabaseAdmin
      .from("students")
      .update({ onboarding_status: "welcome_sent" })
      .eq("id", newId);

    return {
      ok: true,
      duplicate: false,
      coachName: coachId ? allStaff.find((x) => x.id === coachId)?.name : undefined,
      csmName: allStaff.find((x) => x.id === csmId)?.name,
      waiting: !coachId,
      reason,
    };
  });

export const onboardStudentFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      name: z.string(),
      email: z.string().email(),
      phone: z.string(),
      program: z.string(),
      startDate: z.string(),
      goal: z.string(),
      coachId: z.string(),
      csmId: z.string(),
      whatsappLink: z.string(),
    }),
  )
  .handler(async ({ data: input }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { getOrCreateAuthUserWithResetLink } = await import("./seed.server");

    // Multi-program support (audit A23): `program` arrives as a program KEY
    // (publicConfig.programs). Resolve the display name for the legacy
    // `program` column, and record the key on the student row.
    const programEntry = publicConfig.programs.find((p) => p.key === input.program);
    const programName = programEntry?.name ?? input.program;
    const programKey = programEntry?.key ?? publicConfig.defaultProgramKey;

    const nowIso = new Date().toISOString();
    const student: Student = {
      id: "",
      name: input.name,
      email: input.email,
      phone: input.phone,
      program: programName,
      programKey,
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
      healthSignals: undefined,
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
      onboarded: false,
      onboardingStatus: "account_created",
      ghlContactId: undefined,
      timezone: undefined,
    };

    const redirectTo = `${publicConfig.portalLoginUrl || "/auth"}`;
    const { uid, resetLink } = await getOrCreateAuthUserWithResetLink(
      supabaseAdmin,
      input.email,
      input.name,
      redirectTo,
    );
    await supabaseAdmin
      .from("user_roles")
      .upsert({ user_id: uid, role: "student" }, { onConflict: "user_id,role" });
    const newId = await insertStudentRow(supabaseAdmin, student, uid);

    const allStaff = await fetchStaff(supabaseAdmin);
    await trackEvent(
      "student_onboarded",
      { email: input.email, name: input.name, phone: input.phone },
      { program: programKey, coachId: input.coachId, csmId: input.csmId, week: "1" },
    );

    // Fire welcome + set-password events → CRM workflow sends welcome email
    // and WhatsApp with the recovery link (never the password itself).
    await trackEvent(
      "student_welcome",
      { email: input.email, name: input.name, phone: input.phone },
      {
        portal_login_url: publicConfig.portalLoginUrl || "/auth",
        coach_name: allStaff.find((x) => x.id === input.coachId)?.name ?? "",
        csm_name: allStaff.find((x) => x.id === input.csmId)?.name ?? "",
      },
    );
    if (resetLink) {
      await trackEvent(
        "student_set_password",
        { email: input.email, name: input.name, phone: input.phone },
        { set_password_url: resetLink, portal_login_url: publicConfig.portalLoginUrl || "/auth" },
      );
    }
    await supabaseAdmin
      .from("students")
      .update({ onboarding_status: "welcome_sent" })
      .eq("id", newId);
  });

export const onboardStaffFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      name: z.string(),
      email: z.string().email(),
      role: z.enum(["coach", "head_coach", "csm", "head_csm", "va"]),
    }),
  )
  .handler(async ({ data: input }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { getOrCreateAuthUserWithResetLink } = await import("./seed.server");

    const redirectTo = `${publicConfig.portalLoginUrl || "/auth"}`;
    const { uid, resetLink } = await getOrCreateAuthUserWithResetLink(
      supabaseAdmin,
      input.email,
      input.name,
      redirectTo,
    );
    await supabaseAdmin
      .from("user_roles")
      .upsert({ user_id: uid, role: input.role }, { onConflict: "user_id,role" });
    const { error } = await supabaseAdmin.from("staff").insert({
      user_id: uid,
      name: input.name,
      email: input.email,
      role: input.role,
      is_test: true,
    });
    if (error) {
      throw new Error(
        error.code === "23505"
          ? `A team member with ${input.email} already exists. Use a different email.`
          : `Could not add team member: ${error.message}`,
      );
    }

    // Fire set-password event → CRM workflow sends the recovery link by email
    // and WhatsApp (never the password itself).
    if (resetLink) {
      await trackEvent(
        "staff_set_password",
        { email: input.email, name: input.name },
        { set_password_url: resetLink, portal_login_url: publicConfig.portalLoginUrl || "/auth" },
      );
    }

    return fetchStaff(supabaseAdmin) as Promise<Staff[]>;
  });
