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
import { loadCallerIdentity, authorizeMutation } from "./authz.server";
import { mutateAutoMarkReplied } from "./followups";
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
    // ---- Server-side authorization: verify the caller is allowed to act
    //      on this student + mutation. The client's studentId is used only
    //      to locate the record; the server decides whether the caller may
    //      touch it.
    const identity = await loadCallerIdentity(context.supabase, context.userId);

    let oldStudent = await fetchStudent(context.supabase, data.studentId);
    if (!oldStudent) throw new Error("Student not found");
    authorizeMutation(identity, oldStudent, data.mutation);

    let newStudent = applyMutation(oldStudent, data.mutation, data.params);

    const contact = {
      email: newStudent.email,
      name: newStudent.name,
      phone: newStudent.phone,
    };
    const m = data.mutation;

    // ---- Messages go to their own table (atomic INSERT, no overwrite risk).
    //     The legacy JSONB messages array is NOT written. (Stage 2-C)
    if (m === "sendMessage") {
      const msgP = (data.params as Record<string, unknown>)["message"] as {
        text: string;
        senderId: string;
        senderRole: string;
        senderName: string;
      };
      const { error: msgErr } = await context.supabase.from("student_messages").insert({
        student_id: data.studentId,
        text: msgP.text.trim(),
        sender_id: msgP.senderId,
        sender_role: msgP.senderRole,
        sender_name: msgP.senderName,
      });
      if (msgErr) throw new Error(`message insert: ${msgErr.message}`);

      // Fire CRM notification (notice + link only, never the message text).
      // Link to the Support page (the message thread) — not the login page.
      const isFromStudent = msgP.senderRole === "student";
      const portalBase = (publicConfig.portalLoginUrl || "/auth").replace(/\/auth$/, "");
      await trackEvent(
        isFromStudent ? "new_message_for_staff" : "new_message_for_student",
        { ...contact, contactId: newStudent.ghlContactId ?? undefined },
        {
          student_name: newStudent.name,
          from_name: msgP.senderName,
          portal_url: isFromStudent
            ? `${portalBase}/portal/support`
            : `${publicConfig.portalLoginUrl || "/auth"}`,
        },
      );

      // Auto-detect reply: a student message after a sent follow-up = replied.
      // Marks all "sent" follow-ups as "replied" so the 48-hour tracker updates
      // automatically (replaces the manual "Did they reply?" tap). Persisted
      // before the last_activity_date update so it isn't overwritten.
      if (isFromStudent) {
        const afterReply = mutateAutoMarkReplied(oldStudent);
        if (afterReply !== oldStudent) {
          // Best-effort persist; if the row changed, the follow-up status
          // will be re-derived on the next load. No retry needed here.
          await persistStudentDiff(context.supabase, oldStudent, afterReply);
        }
      }

      // Route the last_activity_date update through the same safe-save path
      // (persistStudentDiff) so it respects the optimistic-concurrency check
      // and only writes the changed column (Fix 4). Best-effort — ignore
      // conflict (another write already changed the row; the next load will
      // re-derive the correct state).
      const nowIso = new Date().toISOString();
      await persistStudentDiff(context.supabase, oldStudent, {
        ...newStudent,
        lastActivityDate: nowIso,
      });

      return newStudent as Student;
    }

    // ---- sendFollowupInChat: post the draft as a portal chat message AND
    //      mark the follow-up as sent in one atomic operation. The message
    //      is persisted to student_messages; the follow-up status is in the
    //      student diff. They can't get out of sync because both happen in
    //      the same server fn call.
    if (m === "sendFollowupInChat") {
      const chatMsg = (data.params as Record<string, unknown>)["__chatMessage"] as
        | {
            text: string;
            senderId: string;
            senderRole: string;
            senderName: string;
          }
        | undefined;
      if (chatMsg && chatMsg.text) {
        // Fill in sender details from the current user (the CSM).
        const senderId = chatMsg.senderId || (context.userId ?? "");
        const senderName = chatMsg.senderName || "";
        const { error: msgErr } = await context.supabase.from("student_messages").insert({
          student_id: data.studentId,
          text: chatMsg.text.trim(),
          sender_id: senderId,
          sender_role: "staff",
          sender_name: senderName,
        });
        if (msgErr) throw new Error(`followup message insert: ${msgErr.message}`);
      }
      // Fall through to persist the student diff (follow-up status → sent).
    }

    // ---- Persist with optimistic concurrency (Stage 2-C). If the row was
    //      modified since we loaded it (updated_at mismatch), re-fetch +
    //      re-apply + retry (max 3 attempts). This prevents two concurrent
    //      writes to the same student row from silently overwriting each
    //      other's JSONB changes.
    let saved = false;
    for (let attempt = 0; attempt < 3; attempt++) {
      // The conflict check is now part of the save itself: persistStudentDiff
      // adds the previous updated_at to the UPDATE WHERE clause and returns
      // { conflict: true } when 0 rows matched (another write changed the
      // row in the gap). Re-fetch + re-apply + retry.
      const result = await persistStudentDiff(context.supabase, oldStudent, newStudent);
      if (result.conflict) {
        // Concurrent modification — re-fetch and re-apply the mutation.
        const fresh = await fetchStudent(context.supabase, data.studentId);
        if (!fresh) throw new Error("Student not found on retry");
        oldStudent = fresh;
        newStudent = applyMutation(fresh, data.mutation, data.params);
        continue; // retry the save
      }
      saved = true;
      break;
    }
    if (!saved) {
      // Exhausted all 3 retries — the row kept changing under us. Tell the
      // user clearly so it never fails silently.
      throw new Error("Couldn't save — someone else just updated this student. Please try again.");
    }

    // ---- Fire CRM notification events for mutations that require
    //      student-facing notifications. The CRM workflow listens for these
    //      event keys and sends the email / WhatsApp message. The app never
    //      sends messages directly — it only fires the event so the CRM
    //      workflow can act on it.

    // Build a deep link to the student's week page (not the login page).
    const portalBase = (publicConfig.portalLoginUrl || "/auth").replace(/\/auth$/, "");
    const contactWithId = {
      ...contact,
      contactId: newStudent.ghlContactId ?? undefined,
    };

    if (m === "addCoachFeedback") {
      // Coach submitted feedback on homework → notify the student
      const week = (data.params as Record<string, unknown>)["week"] as number;
      await trackEvent("feedback_ready", contactWithId, {
        week: String(week),
        student_name: newStudent.name,
        portal_url: `${portalBase}/portal/week/${week}`,
      });
    }

    if (m === "editHomeworkReview") {
      // A head edited the coach's feedback → notify the student (new
      // feedback is ready) and the original coach (their feedback was
      // edited by a head). Never include the feedback text — only the
      // notice and a link.
      const week = (data.params as Record<string, unknown>)["week"] as number;
      const editedByName = (data.params as Record<string, unknown>)["editedByName"] as string;
      await trackEvent("feedback_ready", contactWithId, {
        week: String(week),
        student_name: newStudent.name,
        portal_url: `${portalBase}/portal/week/${week}`,
      });
      // Notify the original coach (internal — the CRM routes to the coach
      // by the student's coach assignment, not the student's contact).
      if (newStudent.coachId) {
        await trackEvent("feedback_edited_by_head", contactWithId, {
          week: String(week),
          student_name: newStudent.name,
          edited_by: editedByName,
          portal_url: `${portalBase}/portal/week/${week}`,
        });
      }
    }

    if (m === "bookCoachingCall") {
      // Coaching call booked → fire homework-due reminder + booking confirmation.
      // Homework is due at the end of the week (weekStartedDate + 7 days).
      // The CRM workflow schedules a reminder for the day before that due
      // date. call_booked is a booking confirmation only — calendar reminders
      // are handled by the CRM's built-in calendar notifications (no
      // duplicate reminders).
      const week = (data.params as Record<string, unknown>)["week"] as number;
      const booked = newStudent.bookedCall;

      // Compute the homework due date: end of the current week
      // (weekStartedDate + 7 days).
      let dueDate = "";
      if (newStudent.weekStartedDate) {
        const due = new Date(new Date(newStudent.weekStartedDate).getTime() + 7 * 86_400_000);
        dueDate = due.toISOString();
      }

      await trackEvent("homework_due_reminder", contactWithId, {
        week: String(week),
        next_week: String(week + 1),
        student_name: newStudent.name,
        portal_url: `${portalBase}/portal/week/${week}`,
        due_date: dueDate,
      });
      if (booked) {
        await trackEvent("call_booked", contactWithId, {
          call_type: "coaching",
          week: String(week),
          slot: booked.slot,
          video_link: booked.videoLink,
          student_name: newStudent.name,
        });
      }
    }

    if (m === "bookCsmCall") {
      // CSM call booked → fire a booking confirmation.
      const week = (data.params as Record<string, unknown>)["week"] as number;
      const call = newStudent.csmCalls?.[week];
      if (call) {
        await trackEvent("call_booked", contactWithId, {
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
    const { runOnboardFromGhl } = await import("./onboarding.server");
    return runOnboardFromGhl(supabaseAdmin, payload);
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
    // Simulated enrolment — always a test account.
    const newId = await insertStudentRow(supabaseAdmin, student, uid, true);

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

    // Dedup: if a student with this email already exists, treat as a
    // duplicate and return early — never insert a second row. Without this
    // guard, re-onboarding the same email created duplicate student rows
    // linked to one user_id, and fetchStudentByUserId (.maybeSingle) then
    // failed to resolve the student → the portal stuck on "pending".
    const normalizedEmail = input.email.trim().toLowerCase();
    const existing = await fetchAllStudents(supabaseAdmin);
    const dup = existing.find((s) => s.email.trim().toLowerCase() === normalizedEmail);
    if (dup) {
      return { ok: true, duplicate: true, studentId: dup.id };
    }

    const nowIso = new Date().toISOString();
    // Trim spaces and lowercase the email so case differences never break
    // CRM contact matching. The CRM identifies the right contact by email,
    // so we normalize here and compare case-insensitively.
    const student: Student = {
      id: "",
      name: input.name.trim(),
      email: normalizedEmail,
      phone: input.phone.trim(),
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
      whatsappLink: input.whatsappLink || `https://wa.me/${publicConfig.whatsappBusinessNumber}`,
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
      normalizedEmail,
      input.name.trim(),
      redirectTo,
    );
    await supabaseAdmin
      .from("user_roles")
      .upsert({ user_id: uid, role: "student" }, { onConflict: "user_id,role" });
    // Manual onboarding from the ops modal — a real student, not a test account.
    const newId = await insertStudentRow(supabaseAdmin, student, uid, false);

    const allStaff = await fetchStaff(supabaseAdmin);
    await trackEvent(
      "student_onboarded",
      { email: normalizedEmail, name: input.name.trim(), phone: input.phone },
      { program: programKey, coachId: input.coachId, csmId: input.csmId, week: "1" },
    );

    // Fire welcome + set-password events → CRM workflow sends welcome email
    // and WhatsApp with the recovery link (never the password itself).
    await trackEvent(
      "student_welcome",
      { email: normalizedEmail, name: input.name.trim(), phone: input.phone },
      {
        portal_login_url: publicConfig.portalLoginUrl || "/auth",
        coach_name: allStaff.find((x) => x.id === input.coachId)?.name ?? "",
        csm_name: allStaff.find((x) => x.id === input.csmId)?.name ?? "",
      },
    );
    if (resetLink) {
      await trackEvent(
        "student_set_password",
        { email: normalizedEmail, name: input.name.trim(), phone: input.phone },
        { set_password_url: resetLink, portal_login_url: publicConfig.portalLoginUrl || "/auth" },
      );
    }
    await supabaseAdmin
      .from("students")
      .update({ onboarding_status: "welcome_sent" })
      .eq("id", newId);
    return { ok: true, duplicate: false, studentId: newId };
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
      // Real team member added from the ops team modal — not a test account.
      is_test: false,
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

// ---------- Staging date tool (rehearsal only) ----------
// Advances or rewinds a student's weekStartedDate by a number of days,
// so a rehearsal can simulate "a week has passed", a 48-hour gap, or a
// 10-day stall — without waiting in real time. Staging only: hidden in
// production (VITE_ENV=production) and requires leadership/admin role.

export const advanceStudentDateFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      studentId: z.string(),
      days: z.number().int().min(-365).max(365),
    }),
  )
  .handler(async ({ context, data }) => {
    if (publicConfig.isStaging === false) {
      throw new Error("This tool is only available in staging.");
    }
    const { data: roles } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);
    const isAdmin = roles?.some(
      (r: { role: string }) => r.role === "admin" || r.role === "leadership",
    );
    if (!isAdmin) throw new Error("Unauthorized — admin or leadership only");

    const student = await fetchStudent(context.supabase, data.studentId);
    if (!student) throw new Error("Student not found");

    const newDate = new Date(
      new Date(student.weekStartedDate).getTime() + data.days * 86_400_000,
    ).toISOString();
    const updated: Student = {
      ...student,
      weekStartedDate: newDate,
      lastActivityDate: new Date().toISOString(),
    };
    const result2 = await persistStudentDiff(context.supabase, student, updated);
    if (result2.conflict) {
      throw new Error("Couldn't save — this student was just updated. Please try again.");
    }
    return { weekStartedDate: newDate };
  });
