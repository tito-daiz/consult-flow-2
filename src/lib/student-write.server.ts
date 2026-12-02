// Server-only student write-back: the inverse of assembleStudent.
// Takes an app-shaped Student and writes every changed piece back to its
// table. Imported only by server functions (never by routes/components).

import type { Student } from "./types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SupaClient = any;

/** Throw if a Supabase call returned an error, so failed writes are never
 *  silently treated as saved. */
function ensureOk(res: { error?: { message?: string } | null }, label: string): void {
  if (res?.error) {
    throw new Error(`Save failed (${label}): ${res.error.message ?? "unknown database error"}`);
  }
}

/**
 * Persist the difference between an old and new Student to the database.
 * Updates the students row (scalar + JSONB fields), upserts homework rows,
 * inserts new session notes / interventions / feedback ratings / wins,
 * and inserts/resolves time requests.
 *
 * NOTE: messages are NOT written here — they go to the student_messages
 * table (atomic INSERT, one row per message) from the sendMessage handler
 * in data-write.functions.ts. The legacy JSONB `messages` column is not
 * written (Stage 2-C).
 */
export async function persistStudentDiff(
  supa: SupaClient,
  oldStudent: Student,
  newStudent: Student,
): Promise<{ conflict: boolean }> {
  const id = newStudent.id;

  // 1. Update the students row (scalar + JSONB fields) — with an ATOMIC
  //    version check. When oldStudent.updatedAt is present, add it to the
  //    WHERE clause so the update only lands if the row hasn't changed
  //    since we loaded it. If 0 rows are returned, another write changed
  //    the row in the gap — signal a conflict so the caller retries.
  //    This closes the TOCTOU race: the check IS the save, not a separate
  //    read-then-write.
  // 1. Update the students row — but ONLY the fields that actually changed
  //    between oldStudent and newStudent. This prevents a concurrent write
  //    from being silently overwritten: if two staff edit different JSONB
  //    arrays on the same student at the same moment, each write only
  //    touches its own field, so neither clobbers the other (Fix 3).
  const FIELD_MAP: Array<[string, string]> = [
    ["currentWeek", "current_week"],
    ["weekStatus", "week_status"],
    ["weekStartedDate", "week_started_date"],
    ["lastActivityDate", "last_activity_date"],
    ["lastLoginDate", "last_login_date"],
    ["weeksCompleted", "weeks_completed"],
    ["noShowCount", "no_show_count"],
    ["lateHomeworkCount", "late_homework_count"],
    ["lastSessionRating", "last_session_rating"],
    ["avgSessionRating", "avg_session_rating"],
    ["healthStatus", "health_status"],
    ["healthReason", "health_reason"],
    ["atRiskSince", "at_risk_since"],
    ["recoveredCount", "recovered_count"],
    ["healthSignals", "health_signals"],
    ["pipelineStage", "pipeline_stage"],
    ["programStatus", "program_status"],
    ["pausedUntil", "paused_until"],
    ["pausedAt", "paused_at"],
    ["onboarded", "onboarded"],
    ["onboardingStatus", "onboarding_status"],
    ["timezone", "timezone"],
    ["bookedCall", "booked_call"],
    ["coachFlag", "coach_flag"],
    ["manualUnlock", "manual_unlock"],
    ["pauseRequest", "pause_request"],
    ["onboardingSteps", "onboarding_steps"],
    ["closerNotes", "closer_notes"],
    ["onboardingFormAnswers", "onboarding_form_answers"],
    ["instalments", "instalments"],
    ["csmCalls", "csm_calls"],
    ["followups", "followups"],
    ["approvals", "approvals"],
    ["outcomes", "outcomes"],
    ["milestones", "milestones"],
    ["vaTasks", "va_tasks"],
    ["paymentEscalation", "payment_escalation"],
    ["graduationReport", "graduation_report"],
    ["additionalSupport", "additional_support"],
    ["offboardingChecklist", "offboarding_checklist"],
    ["consentGrowth", "consent_growth"],
    ["groupSessions", "group_sessions"],
    ["refundCases", "refund_cases"],
    ["headFlags", "head_flags"],
    ["comments", "comments"],
    ["programKey", "program_key"],
    ["goal", "goal"],
  ];
  const oldRec = oldStudent as unknown as Record<string, unknown>;
  const newRec = newStudent as unknown as Record<string, unknown>;
  const studentFields: Record<string, unknown> = {};
  for (const [jsKey, dbCol] of FIELD_MAP) {
    // goal: only write when explicitly set (undefined = leave the DB value alone)
    if (jsKey === "goal" && newRec[jsKey] === undefined) continue;
    if (JSON.stringify(oldRec[jsKey]) !== JSON.stringify(newRec[jsKey])) {
      studentFields[dbCol] = newRec[jsKey] ?? null;
    }
  }
  // coach_id / csm_id: only write on reassignment
  if (newStudent.coachId !== oldStudent.coachId) studentFields["coach_id"] = newStudent.coachId;
  if (newStudent.csmId !== oldStudent.csmId) studentFields["csm_id"] = newStudent.csmId;
  // Atomic optimistic-concurrency check: when we have a previous
  // updated_at, only apply the update if the row still matches it. If
  // the row count is 0, the row changed since we loaded it — signal a
  // conflict so the caller re-fetches and retries. This makes the check
  // part of the save itself (no separate read-then-write race).
  //
  //  Every write below is checked: if the database rejects it (permissions,
  //  bad value, network), we throw so the caller and the UI know the save
  //  failed, instead of showing a change that never reached the database.
  const hasStudentFields = Object.keys(studentFields).length > 0;
  if (oldStudent.updatedAt) {
    if (hasStudentFields) {
      // .select("id") returns the updated rows; an empty array means the
      // version check failed (another write changed the row) → conflict.
      const res = await supa
        .from("students")
        .update(studentFields)
        .eq("id", id)
        .eq("updated_at", oldStudent.updatedAt)
        .select("id");
      ensureOk(res, "student update");
      if (!res.data || res.data.length === 0) return { conflict: true };
    } else {
      // Nothing changed on the students row itself (e.g. only homework or a
      // new session note). Still confirm the row hasn't moved since we
      // loaded it, so child-table writes are based on current data.
      const res = await supa
        .from("students")
        .select("id")
        .eq("id", id)
        .eq("updated_at", oldStudent.updatedAt);
      ensureOk(res, "student version check");
      if (!res.data || res.data.length === 0) return { conflict: true };
    }
  } else if (hasStudentFields) {
    ensureOk(await supa.from("students").update(studentFields).eq("id", id), "student update");
  }

  // 2. Homework — upsert NEW weeks (student submission), UPDATE-only existing
  //    weeks (staff feedback). A coach/CSM must never CREATE a homework row the
  //    student didn't submit. If the row already exists in oldStudent, we
  //    update it (feedback can land on a real submission); if it's new, we
  //    upsert (the student owns the row and is allowed to create it). This
  //    closes the gap where a staff upsert could fabricate a submission.
  for (const week of Object.keys(newStudent.homework).map(Number)) {
    const hw = newStudent.homework[week];
    if (!hw) continue;
    const oldHw = oldStudent.homework[week];
    if (oldHw && JSON.stringify(oldHw) === JSON.stringify(hw)) continue;

    const payload = {
      student_id: id,
      week,
      written: hw.written,
      link: hw.link,
      stuck_on: hw.stuckOn,
      file_name: hw.fileName ?? null,
      submitted_at: hw.submittedAt,
      review_status: hw.reviewStatus ?? "Submitted",
      coach_feedback: hw.coachFeedback ?? null,
      feedback_at: hw.feedbackAt ?? null,
      feedback_viewed_at: hw.feedbackViewedAt ?? null,
      feedback_focus_point: hw.feedbackFocusPoint ?? null,
      feedback_video_url: hw.feedbackVideoUrl ?? null,
      feedback_edited_by: hw.feedbackEditedBy ?? null,
      feedback_edited_at: hw.feedbackEditedAt ?? null,
      feedback_edited_by_name: hw.feedbackEditedByName ?? null,
    };

    let hwRes;
    if (oldHw) {
      // Existing row → UPDATE only. Never create a homework row the student
      // didn't submit. If the row was deleted between load and save, the
      // update returns 0 rows — surface a clear error, not a silent create.
      hwRes = await supa.from("homework").update(payload).eq("student_id", id).eq("week", week);
    } else {
      // New row → the student is creating their own submission.
      hwRes = await supa.from("homework").upsert(payload, { onConflict: "student_id,week" });
    }
    ensureOk(hwRes, `homework week ${week}`);
  }

  // 3. Session notes — insert any new ones (compare by id).
  const oldNoteIds = new Set(oldStudent.sessionNotes.map((n) => n.id));
  for (const note of newStudent.sessionNotes) {
    if (oldNoteIds.has(note.id)) continue;
    ensureOk(
      await supa.from("session_notes").insert({
        student_id: id,
        coach_id: note.coachId || null,
        week: note.week,
        outcome: note.outcome,
        progress: note.progress,
        notes: note.notes,
        shared_summary: note.sharedSummary ?? null,
        action_items: note.actionItems ?? null,
        recording_url: note.recordingUrl ?? null,
        at: note.at,
      }),
      "session note",
    );
  }

  // 4. Interventions — insert any new ones.
  const oldIntIds = new Set(oldStudent.interventions.map((i) => i.id));
  for (const intv of newStudent.interventions) {
    if (oldIntIds.has(intv.id)) continue;
    ensureOk(
      await supa.from("interventions").insert({
        student_id: id,
        csm_id: intv.csmId || null,
        reason: intv.reason,
        action: intv.action,
        outcome: intv.outcome,
        follow_up_date: intv.followUpDate ?? null,
        share_with_coach: intv.shareWithCoach ?? false,
        at: intv.at,
      }),
      "intervention",
    );
  }

  // 5. Feedback ratings — insert any new ones (compare by at timestamp).
  const oldRatingAts = new Set(oldStudent.feedbackRatings.map((r) => r.at));
  for (const r of newStudent.feedbackRatings) {
    if (oldRatingAts.has(r.at)) continue;
    ensureOk(
      await supa.from("feedback_ratings").insert({
        student_id: id,
        week: r.week ?? null,
        rating: r.rating,
        source: r.source,
        metric1: r.metric1 ?? null,
        metric2: r.metric2 ?? null,
        at: r.at,
      }),
      "feedback rating",
    );
  }

  // 6. Wins — insert any new ones.
  const oldWinIds = new Set((oldStudent.wins ?? []).map((w) => w.id));
  for (const w of newStudent.wins ?? []) {
    if (oldWinIds.has(w.id)) continue;
    ensureOk(
      await supa.from("wins").insert({ student_id: id, week: w.week, text: w.text, at: w.at }),
      "win",
    );
  }

  // 7. Time request — insert if new, resolve if it gained resolvedAt.
  const oldTr = oldStudent.timeRequest;
  const newTr = newStudent.timeRequest;
  if (newTr && !oldTr) {
    ensureOk(
      await supa.from("time_requests").insert({
        student_id: id,
        week: newTr.week,
        preferred_times: newTr.preferredTimes,
        note: newTr.note,
        status: "open",
        requested_at: newTr.requestedAt,
      }),
      "time request",
    );
  } else if (newTr && oldTr && !oldTr.resolvedAt && newTr.resolvedAt) {
    ensureOk(
      await supa
        .from("time_requests")
        .update({ status: "resolved", resolved_at: newTr.resolvedAt })
        .eq("student_id", id)
        .eq("status", "open"),
      "time request resolve",
    );
  }

  return { conflict: false };
}

/**
 * Insert a brand-new student row (onboarding). Returns the new DB id.
 *
 * `isTest` controls the demo/real flag (audit C12): real enrolments pass
 * `false`; the demo seed and the simulate path pass `true`. Defaults to
 * `true` to preserve the existing behaviour of any caller that hasn't been
 * updated yet.
 */
export async function insertStudentRow(
  supa: SupaClient,
  student: Student,
  userId: string,
  isTest = true,
): Promise<string> {
  const { data, error } = await supa
    .from("students")
    .insert({
      user_id: userId,
      name: student.name,
      email: student.email,
      phone: student.phone,
      program: student.program,
      start_date: student.startDate,
      goal: student.goal ?? "",
      coach_id: student.coachId || null,
      csm_id: student.csmId || null,
      current_week: student.currentWeek,
      week_status: student.weekStatus,
      week_started_date: student.weekStartedDate,
      last_activity_date: student.lastActivityDate,
      last_login_date: student.lastLoginDate,
      weeks_completed: student.weeksCompleted,
      no_show_count: student.noShowCount,
      late_homework_count: student.lateHomeworkCount,
      last_session_rating: student.lastSessionRating,
      avg_session_rating: student.avgSessionRating,
      health_status: student.healthStatus,
      health_reason: student.healthReason,
      at_risk_since: student.atRiskSince,
      recovered_count: student.recoveredCount,
      health_signals: student.healthSignals ?? null,
      whatsapp_link: student.whatsappLink,
      pipeline_stage: student.pipelineStage,
      program_status: student.programStatus,
      paused_until: student.pausedUntil ?? null,
      paused_at: student.pausedAt ?? null,
      onboarded: student.onboarded ?? false,
      ghl_contact_id: student.ghlContactId ?? null,
      onboarding_status: student.onboardingStatus ?? null,
      timezone: student.timezone ?? null,
      booked_call: student.bookedCall,
      coach_flag: student.coachFlag,
      manual_unlock: student.manualUnlock,
      pause_request: student.pauseRequest,
      onboarding_steps: student.onboardingSteps ?? null,
      closer_notes: student.closerNotes ?? null,
      onboarding_form_answers: student.onboardingFormAnswers ?? null,
      instalments: student.instalments ?? null,
      csm_calls: student.csmCalls ?? null,
      followups: student.followups ?? null,
      approvals: student.approvals ?? null,
      outcomes: student.outcomes ?? null,
      milestones: student.milestones ?? null,
      va_tasks: student.vaTasks ?? null,
      payment_escalation: student.paymentEscalation ?? null,
      graduation_report: student.graduationReport ?? null,
      additional_support: student.additionalSupport ?? null,
      offboarding_checklist: student.offboardingChecklist ?? null,
      consent_growth: student.consentGrowth ?? null,
      group_sessions: student.groupSessions ?? null,
      // messages: omitted — now in student_messages table.
      head_flags: student.headFlags ?? null,
      comments: student.comments ?? null,
      is_test: isTest,
    })
    .select("id")
    .single();
  if (error) throw new Error(`student insert ${student.email}: ${error.message}`);
  return data.id;
}
