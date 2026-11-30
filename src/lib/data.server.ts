// Server-only data layer for Cloud.
// Reads and writes all 10 tables and assembles/disassembles the Student
// shape the app uses. Imported only by server functions (never by routes
// or components directly).

import type {
  Student,
  Staff,
  HomeworkSubmission,
  SessionNote,
  Intervention,
  FeedbackEntry,
  Win,
  TimeRequest,
  ManualUnlock,
  CoachFlag,
  PauseRequest,
  ProgramStatus,
  WeekStatus,
  HealthStatus,
  ReviewStatus,
  OnboardingStatus,
} from "./types";
import type { Message } from "./message-types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type SupaClient = any;

// ---------- Row shapes (snake_case from the DB) ----------

interface StudentRow {
  id: string;
  user_id: string | null;
  name: string;
  email: string;
  phone: string | null;
  program: string;
  start_date: string;
  goal: string | null;
  coach_id: string | null;
  csm_id: string | null;
  current_week: number;
  week_status: string;
  week_started_date: string;
  last_activity_date: string | null;
  last_login_date: string | null;
  weeks_completed: number | null;
  no_show_count: number | null;
  late_homework_count: number | null;
  last_session_rating: number | null;
  avg_session_rating: number | null;
  health_status: string;
  health_reason: string | null;
  at_risk_since: string | null;
  recovered_count: number | null;
  health_signals: Record<string, unknown> | null;
  csm_calls: Record<string, unknown> | null;
  followups: unknown[] | null;
  whatsapp_link: string | null;
  pipeline_stage: string | null;
  program_status: string;
  paused_until: string | null;
  paused_at: string | null;
  updated_at: string | null;
  onboarded: boolean | null;
  ghl_contact_id: string | null;
  onboarding_status: string | null;
  onboarding_steps: Record<string, string> | null;
  timezone: string | null;
  is_test: boolean | null;
  booked_call: unknown;
  coach_flag: unknown;
  manual_unlock: unknown;
  pause_request: unknown;
  closer_notes: string | null;
  onboarding_form_answers: Record<string, string> | null;
  instalments: unknown[] | null;
  approvals: unknown[] | null;
  outcomes: unknown[] | null;
  milestones: Record<string, unknown> | null;
  va_tasks: unknown[] | null;
  payment_escalation: unknown | null;
  offboarding_checklist: unknown | null;
  consent_growth: unknown | null;
  group_sessions: unknown[] | null;
  refund_cases: unknown[] | null;
  program_key: string | null;
}

interface HomeworkRow {
  id: string;
  week: number;
  written: string | null;
  link: string | null;
  stuck_on: string | null;
  file_name: string | null;
  submitted_at: string;
  review_status: string | null;
  coach_feedback: string | null;
  feedback_at: string | null;
  feedback_viewed_at: string | null;
  feedback_focus_point: string | null;
  feedback_video_url: string | null;
}

interface SessionNoteRow {
  id: string;
  week: number;
  outcome: string;
  progress: string;
  notes: string | null;
  coach_id: string | null;
  shared_summary: string | null;
  action_items: string[] | null;
  recording_url: string | null;
  at: string;
}

interface InterventionRow {
  id: string;
  reason: string;
  action: string | null;
  outcome: string | null;
  follow_up_date: string | null;
  csm_id: string | null;
  share_with_coach: boolean | null;
  at: string;
}

interface FeedbackRow {
  id: string;
  week: number | null;
  rating: number;
  source: string;
  metric1: number | null;
  metric2: number | null;
  at: string;
}

interface WinRow {
  id: string;
  week: number;
  text: string;
  at: string;
}

interface TimeRequestRow {
  id: string;
  week: number;
  preferred_times: string | null;
  note: string | null;
  status: string;
  requested_at: string;
  resolved_at: string | null;
}

interface StudentMessageRow {
  id: string;
  student_id: string;
  text: string;
  sender_id: string;
  sender_role: string;
  sender_name: string;
  at: string;
}

interface StaffRow {
  id: string;
  app_id: string | null;
  user_id: string | null;
  name: string;
  email: string;
  role: string;
  color: string | null;
  max_students: number | null;
}

// ---------- Mappers (DB row → app type) ----------

// Drops keys whose value is `undefined` so exactOptionalPropertyTypes stays
// happy when assembling optional fields from nullable DB columns.
function compact<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out as T;
}

// exactOptionalPropertyTypes: true forbids assigning `undefined` to an
// optional property, so we only set optional keys when they have a value.
function mapHomework(r: HomeworkRow): HomeworkSubmission {
  const base: HomeworkSubmission = {
    week: r.week,
    written: r.written ?? "",
    link: r.link ?? "",
    stuckOn: r.stuck_on ?? "",
    submittedAt: r.submitted_at,
    reviewStatus: (r.review_status as ReviewStatus) ?? "Submitted",
  };
  if (r.file_name) base.fileName = r.file_name;
  if (r.coach_feedback) base.coachFeedback = r.coach_feedback;
  if (r.feedback_at) base.feedbackAt = r.feedback_at;
  if (r.feedback_viewed_at) base.feedbackViewedAt = r.feedback_viewed_at;
  if (r.feedback_focus_point) base.feedbackFocusPoint = r.feedback_focus_point;
  if (r.feedback_video_url) base.feedbackVideoUrl = r.feedback_video_url;
  return base;
}

function mapSessionNote(r: SessionNoteRow): SessionNote {
  const base: SessionNote = {
    id: r.id,
    week: r.week,
    outcome: r.outcome as SessionNote["outcome"],
    progress: r.progress as SessionNote["progress"],
    notes: r.notes ?? "",
    coachId: r.coach_id ?? "",
    at: r.at,
  };
  if (r.shared_summary) base.sharedSummary = r.shared_summary;
  if (r.action_items) base.actionItems = r.action_items;
  if (r.recording_url) base.recordingUrl = r.recording_url;
  return base;
}

function mapIntervention(r: InterventionRow): Intervention {
  const base: Intervention = {
    id: r.id,
    reason: r.reason,
    action: r.action ?? "",
    outcome: r.outcome ?? "",
    csmId: r.csm_id ?? "",
    at: r.at,
    shareWithCoach: r.share_with_coach ?? false,
  };
  if (r.follow_up_date) base.followUpDate = r.follow_up_date;
  return base;
}

function mapFeedback(r: FeedbackRow): FeedbackEntry {
  const base: FeedbackEntry = {
    rating: r.rating,
    source: r.source as FeedbackEntry["source"],
    at: r.at,
  };
  if (r.week != null) base.week = r.week;
  if (r.metric1 != null) base.metric1 = r.metric1;
  if (r.metric2 != null) base.metric2 = r.metric2;
  return base;
}

function mapWin(r: WinRow): Win {
  return { id: r.id, week: r.week, text: r.text, at: r.at };
}

function mapMessage(r: StudentMessageRow): Message {
  return {
    id: r.id,
    text: r.text,
    senderId: r.sender_id,
    senderRole: r.sender_role as Message["senderRole"],
    senderName: r.sender_name,
    at: r.at,
  };
}

function mapTimeRequest(r: TimeRequestRow | null): TimeRequest | null {
  if (!r) return null;
  const base: TimeRequest = {
    week: r.week,
    requestedAt: r.requested_at,
    preferredTimes: r.preferred_times ?? "",
    note: r.note ?? "",
  };
  if (r.resolved_at) base.resolvedAt = r.resolved_at;
  return base;
}

function mapBookedCall(raw: unknown): Student["bookedCall"] {
  if (!raw || typeof raw !== "object") return null;
  const b = raw as Record<string, unknown>;
  const at = typeof b["at"] === "string" ? b["at"] : undefined;
  const base: NonNullable<Student["bookedCall"]> = {
    week: Number(b["week"] ?? 0),
    slot: String(b["slot"] ?? ""),
    videoLink: String(b["videoLink"] ?? ""),
  };
  if (at) base.at = at;
  return base;
}

function mapCoachFlag(raw: unknown): CoachFlag | null {
  if (!raw || typeof raw !== "object") return null;
  const f = raw as Record<string, unknown>;
  const resolvedAt = typeof f["resolvedAt"] === "string" ? f["resolvedAt"] : undefined;
  const resolutionNote = typeof f["resolutionNote"] === "string" ? f["resolutionNote"] : undefined;
  const base: CoachFlag = {
    note: String(f["note"] ?? ""),
    flaggedAt: String(f["flaggedAt"] ?? ""),
    flaggedBy: String(f["flaggedBy"] ?? ""),
  };
  if (resolvedAt) base.resolvedAt = resolvedAt;
  if (resolutionNote) base.resolutionNote = resolutionNote;
  return base;
}

function mapManualUnlock(raw: unknown): ManualUnlock | null {
  if (!raw || typeof raw !== "object") return null;
  const m = raw as Record<string, unknown>;
  return {
    week: Number(m["week"] ?? 0),
    unlockedAt: String(m["unlockedAt"] ?? ""),
    reason: String(m["reason"] ?? ""),
    csmId: String(m["csmId"] ?? ""),
  };
}

function mapPauseRequest(raw: unknown): PauseRequest | null {
  if (!raw || typeof raw !== "object") return null;
  const p = raw as Record<string, unknown>;
  const decidedAt = typeof p["decidedAt"] === "string" ? p["decidedAt"] : undefined;
  const decidedBy = typeof p["decidedBy"] === "string" ? p["decidedBy"] : undefined;
  const decisionNote = typeof p["decisionNote"] === "string" ? p["decisionNote"] : undefined;
  const base: PauseRequest = {
    status: (p["status"] as PauseRequest["status"]) ?? "request",
    requestedAt: String(p["requestedAt"] ?? ""),
    reason: String(p["reason"] ?? ""),
    resumeDate: String(p["resumeDate"] ?? ""),
    csmId: String(p["csmId"] ?? ""),
  };
  if (decidedAt) base.decidedAt = decidedAt;
  if (decidedBy) base.decidedBy = decidedBy;
  if (decisionNote) base.decisionNote = decisionNote;
  return base;
}

function mapStaff(r: StaffRow): Staff {
  // Always use the DB UUID as the id — the students table FKs (coach_id,
  // csm_id) reference staff.id (uuid), so the app id must match. The legacy
  // app_id ("coach-1") is kept only for the seed bridge, not as the runtime id.
  const base: Staff = {
    id: r.id,
    name: r.name,
    email: r.email,
    role: r.role as Staff["role"],
    color: r.color ?? "oklch(0.5 0.01 107)",
  };
  if (r.max_students != null) base.maxStudents = r.max_students;
  return base;
}

// ---------- Full assembly: one student + all child rows ----------

export async function fetchStudent(supa: SupaClient, studentId: string): Promise<Student | null> {
  const { data: row, error } = await supa
    .from("students")
    .select("*")
    .eq("id", studentId)
    .maybeSingle();
  if (error || !row) return null;
  return assembleStudent(supa, row as StudentRow);
}

export async function fetchStudentByUserId(
  supa: SupaClient,
  userId: string,
): Promise<Student | null> {
  const { data: row, error } = await supa
    .from("students")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (error || !row) return null;
  return assembleStudent(supa, row as StudentRow);
}

async function assembleStudent(supa: SupaClient, row: StudentRow): Promise<Student> {
  const id = row.id;

  const [hw, notes, interventions, ratings, wins, tr, msgs] = await Promise.all([
    supa.from("homework").select("*").eq("student_id", id).order("week"),
    supa.from("session_notes").select("*").eq("student_id", id).order("at"),
    supa.from("interventions").select("*").eq("student_id", id).order("at"),
    supa.from("feedback_ratings").select("*").eq("student_id", id).order("at"),
    supa.from("wins").select("*").eq("student_id", id).order("at"),
    supa
      .from("time_requests")
      .select("*")
      .eq("student_id", id)
      .order("requested_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    // Messages: read from the student_messages table (one row per message),
    // the atomic source of truth (Stage 2-C). Not the legacy JSONB array.
    supa.from("student_messages").select("*").eq("student_id", id).order("at"),
  ]);

  const homework: Record<number, HomeworkSubmission> = {};
  for (const h of (hw.data ?? []) as HomeworkRow[]) {
    homework[h.week] = mapHomework(h);
  }

  return compact({
    id,
    name: row.name,
    email: row.email,
    phone: row.phone ?? "",
    program: row.program,
    startDate: row.start_date,
    goal: row.goal || undefined,
    coachId: row.coach_id ?? "",
    csmId: row.csm_id ?? "",
    currentWeek: row.current_week,
    weekStatus: row.week_status as WeekStatus,
    weekStartedDate: row.week_started_date,
    lastActivityDate: row.last_activity_date ?? row.week_started_date,
    lastLoginDate: row.last_login_date ?? row.week_started_date,
    weeksCompleted: row.weeks_completed ?? 0,
    noShowCount: row.no_show_count ?? 0,
    lateHomeworkCount: row.late_homework_count ?? 0,
    lastSessionRating: row.last_session_rating ?? 0,
    avgSessionRating: row.avg_session_rating ?? 0,
    healthStatus: row.health_status as HealthStatus,
    healthReason: row.health_reason ?? "",
    atRiskSince: row.at_risk_since,
    recoveredCount: row.recovered_count ?? 0,
    healthSignals: (row.health_signals as Student["healthSignals"]) ?? undefined,
    csmCalls: (row.csm_calls as Student["csmCalls"]) ?? undefined,
    followups: (row.followups as Student["followups"]) ?? undefined,
    whatsappLink: row.whatsapp_link ?? "",
    pipelineStage: row.pipeline_stage ?? "",
    programStatus: row.program_status as ProgramStatus,
    pausedUntil: row.paused_until ?? undefined,
    pausedAt: row.paused_at ?? undefined,
    timeRequest: mapTimeRequest(tr.data as TimeRequestRow | null),
    manualUnlock: mapManualUnlock(row.manual_unlock),
    coachFlag: mapCoachFlag(row.coach_flag),
    pauseRequest: mapPauseRequest(row.pause_request),
    onboarded: row.onboarded ?? undefined,
    ghlContactId: row.ghl_contact_id,
    onboardingStatus: (row.onboarding_status as OnboardingStatus) ?? undefined,
    onboardingSteps: (row.onboarding_steps as Student["onboardingSteps"]) ?? undefined,
    timezone: row.timezone ?? undefined,
    closerNotes: row.closer_notes ?? undefined,
    onboardingFormAnswers:
      (row.onboarding_form_answers as Student["onboardingFormAnswers"]) ?? undefined,
    instalments: (row.instalments as Student["instalments"]) ?? undefined,
    approvals: (row.approvals as Student["approvals"]) ?? undefined,
    outcomes: (row.outcomes as Student["outcomes"]) ?? undefined,
    milestones: (row.milestones as Student["milestones"]) ?? undefined,
    vaTasks: (row.va_tasks as Student["vaTasks"]) ?? undefined,
    paymentEscalation: (row.payment_escalation as Student["paymentEscalation"]) ?? undefined,
    graduationReport:
      ((row as unknown as Record<string, unknown>)[
        "graduation_report"
      ] as Student["graduationReport"]) ?? undefined,
    additionalSupport:
      ((row as unknown as Record<string, unknown>)[
        "additional_support"
      ] as Student["additionalSupport"]) ?? undefined,
    offboardingChecklist:
      ((row as unknown as Record<string, unknown>)[
        "offboarding_checklist"
      ] as Student["offboardingChecklist"]) ?? undefined,
    consentGrowth:
      ((row as unknown as Record<string, unknown>)["consent_growth"] as Student["consentGrowth"]) ??
      undefined,
    bookedCall: mapBookedCall(row.booked_call),
    groupSessions:
      ((row as unknown as Record<string, unknown>)["group_sessions"] as Student["groupSessions"]) ??
      undefined,
    messages: ((msgs.data ?? []) as StudentMessageRow[]).map(mapMessage),
    headFlags:
      ((row as unknown as Record<string, unknown>)["head_flags"] as Student["headFlags"]) ??
      undefined,
    comments:
      ((row as unknown as Record<string, unknown>)["comments"] as Student["comments"]) ?? undefined,
    refundCases:
      ((row as unknown as Record<string, unknown>)["refund_cases"] as Student["refundCases"]) ??
      undefined,
    programKey:
      ((row as unknown as Record<string, unknown>)["program_key"] as string | undefined) ??
      undefined,
    homework,
    sessionNotes: ((notes.data ?? []) as SessionNoteRow[]).map(mapSessionNote),
    interventions: ((interventions.data ?? []) as InterventionRow[]).map(mapIntervention),
    feedbackRatings: ((ratings.data ?? []) as FeedbackRow[]).map(mapFeedback),
    wins: ((wins.data ?? []) as WinRow[]).map(mapWin),
    updatedAt: row.updated_at ?? undefined,
  });
}

// ---------- Staff ----------

export async function fetchStaff(supa: SupaClient): Promise<Staff[]> {
  const { data, error } = await supa.from("staff").select("*");
  if (error || !data) return [];
  return (data as StaffRow[]).map(mapStaff);
}

export async function fetchStaffByUserId(supa: SupaClient, userId: string): Promise<Staff | null> {
  const { data, error } = await supa.from("staff").select("*").eq("user_id", userId).maybeSingle();
  if (error || !data) return null;
  return mapStaff(data as StaffRow);
}

// ---------- Student list (for coach / CSM / admin rosters) ----------

export async function fetchStudentsForCoach(
  supa: SupaClient,
  coachStaffId: string,
): Promise<Student[]> {
  const { data, error } = await supa.from("students").select("id").eq("coach_id", coachStaffId);
  if (error || !data) return [];
  return Promise.all((data as { id: string }[]).map((r) => fetchStudent(supa, r.id))).then(
    (xs) => xs.filter(Boolean) as Student[],
  );
}

export async function fetchStudentsForCsm(
  supa: SupaClient,
  csmStaffId: string,
): Promise<Student[]> {
  const { data, error } = await supa.from("students").select("id").eq("csm_id", csmStaffId);
  if (error || !data) return [];
  return Promise.all((data as { id: string }[]).map((r) => fetchStudent(supa, r.id))).then(
    (xs) => xs.filter(Boolean) as Student[],
  );
}

export async function fetchAllStudents(supa: SupaClient): Promise<Student[]> {
  const { data, error } = await supa.from("students").select("id");
  if (error || !data) return [];
  return Promise.all((data as { id: string }[]).map((r) => fetchStudent(supa, r.id))).then(
    (xs) => xs.filter(Boolean) as Student[],
  );
}

// ---------- Student core-field update ----------

export async function updateStudentFields(
  supa: SupaClient,
  studentId: string,
  fields: Record<string, unknown>,
): Promise<void> {
  await supa.from("students").update(fields).eq("id", studentId);
}

// ---------- Homework ----------

export async function upsertHomework(
  supa: SupaClient,
  studentId: string,
  week: number,
  data: {
    written: string;
    link: string;
    stuckOn: string;
    fileName?: string;
  },
): Promise<void> {
  await supa.from("homework").upsert(
    {
      student_id: studentId,
      week,
      written: data.written,
      link: data.link,
      stuck_on: data.stuckOn,
      file_name: data.fileName ?? null,
      submitted_at: new Date().toISOString(),
      review_status: "Submitted",
    },
    { onConflict: "student_id,week" },
  );
}

export async function setCoachFeedback(
  supa: SupaClient,
  studentId: string,
  week: number,
  feedback: string,
): Promise<void> {
  await supa
    .from("homework")
    .update({
      coach_feedback: feedback,
      feedback_at: new Date().toISOString(),
      review_status: "Feedback ready",
    })
    .eq("student_id", studentId)
    .eq("week", week);
}

export async function markFeedbackViewed(
  supa: SupaClient,
  studentId: string,
  week: number,
): Promise<void> {
  await supa
    .from("homework")
    .update({ feedback_viewed_at: new Date().toISOString() })
    .eq("student_id", studentId)
    .eq("week", week);
}

// ---------- Session notes ----------

export async function insertSessionNote(
  supa: SupaClient,
  studentId: string,
  coachId: string,
  data: {
    week: number;
    outcome: string;
    progress: string;
    notes: string;
    sharedSummary?: string;
    actionItems?: string[];
    recordingUrl?: string;
  },
): Promise<void> {
  await supa.from("session_notes").insert({
    student_id: studentId,
    coach_id: coachId,
    week: data.week,
    outcome: data.outcome,
    progress: data.progress,
    notes: data.notes,
    shared_summary: data.sharedSummary ?? null,
    action_items: data.actionItems ?? null,
    recording_url: data.recordingUrl ?? null,
  });
}

// ---------- Interventions ----------

export async function insertIntervention(
  supa: SupaClient,
  studentId: string,
  csmId: string,
  data: {
    reason: string;
    action: string;
    outcome: string;
    followUp?: string;
    shareWithCoach?: boolean;
  },
): Promise<void> {
  await supa.from("interventions").insert({
    student_id: studentId,
    csm_id: csmId,
    reason: data.reason,
    action: data.action,
    outcome: data.outcome,
    follow_up_date: data.followUp ?? null,
    share_with_coach: data.shareWithCoach ?? false,
  });
}

// ---------- Feedback ratings ----------

export async function insertFeedbackRating(
  supa: SupaClient,
  studentId: string,
  data: {
    week?: number;
    rating: number;
    source: string;
    metric1?: number;
    metric2?: number;
  },
): Promise<void> {
  await supa.from("feedback_ratings").insert({
    student_id: studentId,
    week: data.week ?? null,
    rating: data.rating,
    source: data.source,
    metric1: data.metric1 ?? null,
    metric2: data.metric2 ?? null,
  });
}

// ---------- Wins ----------

export async function insertWin(
  supa: SupaClient,
  studentId: string,
  week: number,
  text: string,
): Promise<void> {
  await supa.from("wins").insert({ student_id: studentId, week, text });
}

// ---------- Time requests ----------

export async function insertTimeRequest(
  supa: SupaClient,
  studentId: string,
  week: number,
  preferredTimes: string,
  note: string,
): Promise<void> {
  await supa.from("time_requests").insert({
    student_id: studentId,
    week,
    preferred_times: preferredTimes,
    note,
    status: "open",
  });
}

export async function resolveOpenTimeRequest(supa: SupaClient, studentId: string): Promise<void> {
  await supa
    .from("time_requests")
    .update({ status: "resolved", resolved_at: new Date().toISOString() })
    .eq("student_id", studentId)
    .eq("status", "open");
}

// ---------- Announcements ----------

export async function fetchActiveAnnouncements(
  supa: SupaClient,
): Promise<{ id: string; text: string; activeUntil: string }[]> {
  const { data, error } = await supa
    .from("announcements")
    .select("id,text,active_until")
    .gte("active_until", new Date().toISOString());
  if (error || !data) return [];
  return (data as { id: string; text: string; active_until: string }[]).map((r) => ({
    id: r.id,
    text: r.text,
    activeUntil: r.active_until,
  }));
}

export async function setAnnouncement(
  supa: SupaClient,
  text: string,
  activeUntil: string,
): Promise<void> {
  await supa.from("announcements").insert({
    text,
    active_until: new Date(activeUntil).toISOString(),
  });
}

export async function clearAnnouncements(supa: SupaClient): Promise<void> {
  await supa.from("announcements").delete().gte("active_until", new Date().toISOString());
}
