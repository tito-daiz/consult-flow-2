export type Role =
  "student" | "coach" | "head_coach" | "csm" | "head_csm" | "va" | "leadership" | "admin";

/** Onboarding status (app-owned, synced to CRM portal_status). */
export type OnboardingStatus =
  "account_created" | "welcome_sent" | "first_login" | "week1_call_booked";

/** The six onboarding-tracker steps (guidebook section 03). */
export type OnboardingStepKey =
  | "account_created"
  | "csm_welcome"
  | "form_completed"
  | "onboarding_call"
  | "recap_sent"
  | "first_session_booked";

export type WeekStatus =
  "Ready to Book" | "Call Booked" | "Homework Open" | "Homework Submitted" | "Complete";

export type HealthStatus = "Green" | "Yellow" | "Red" | "Paused";

/**
 * The seven health signals from the CSM Program Guidebook (section 07).
 * Each signal is one of: "green" (on track), "yellow" (early warning),
 * "red" (serious), or "not_tracked" (no data yet — never counts as green).
 *
 * The overall rule: any Red = Red; otherwise any Yellow = Yellow;
 * only all-green = Green. "Not tracked yet" never counts as green.
 */
export type SignalLevel = "green" | "yellow" | "red" | "not_tracked";

export type SignalKey =
  "communication" | "booking" | "attendance" | "homework" | "sentiment" | "payment" | "delivery";

export interface HealthSignal {
  level: SignalLevel;
  reason: string;
  /** When the signal was last evaluated (ISO). */
  at: string;
}

export type HealthSignals = Record<SignalKey, HealthSignal>;

export const SIGNAL_LABELS: Record<SignalKey, string> = {
  communication: "Communication",
  booking: "Booking",
  attendance: "Attendance",
  homework: "Homework",
  sentiment: "Sentiment",
  payment: "Payment",
  delivery: "Delivery quality",
};
export type CallOutcome = "Showed" | "No-Show" | "Rescheduled";
export type ProgressRating = "On Track" | "Needs Support" | "Off Track";

export interface Staff {
  id: string;
  name: string;
  email: string;
  role: "coach" | "head_coach" | "csm" | "head_csm" | "va" | "admin";
  color: string;
  appId?: string | undefined;
  /** Max active students for capacity-based coach assignment (default 15). */
  maxStudents?: number | undefined;
  /** Phase 3: "I'm away" date ranges for availability. */
  awayDates?: { from: string; to: string }[] | undefined;
}

export type ReviewStatus = "Submitted" | "Feedback ready";

export interface HomeworkSubmission {
  week: number;
  written: string;
  link: string;
  stuckOn: string;
  fileName?: string | undefined;
  submittedAt: string;
  reviewStatus?: ReviewStatus;
  coachFeedback?: string;
  feedbackAt?: string;
  feedbackViewedAt?: string;
  feedbackFocusPoint?: string | undefined;
  feedbackVideoUrl?: string | undefined;
  feedbackEditedBy?: string | undefined;
  feedbackEditedAt?: string | undefined;
  feedbackEditedByName?: string | undefined;
}

/** Level 3: a student "win" — kept with full history for testimonials. */
export interface Win {
  id: string;
  week: number;
  text: string;
  at: string;
}

/**
 * Program lifecycle status — the guidebook's distinct journeys.
 * "active" and "additional_support" are in-program (count toward active
 * totals); "paused" and "paused_payment" are paused (excluded from active
 * health counts); "graduated", "cancelled_refunded", and "complete" are
 * exited (excluded from active counts entirely).
 */
export type ProgramStatus =
  | "active"
  | "paused"
  | "paused_payment"
  | "graduated"
  | "additional_support"
  | "cancelled_refunded"
  | "complete";

export const PROGRAM_STATUS_LABELS: Record<ProgramStatus, string> = {
  active: "Active",
  paused: "Paused (approved request)",
  paused_payment: "Paused (payment)",
  graduated: "Graduated",
  additional_support: "Additional support (3 months)",
  cancelled_refunded: "Cancelled / refunded",
  complete: "Complete",
};

export interface ProgramStatusEffect {
  /** Whether the in-portal chat stays open (replaces groupOpen). */
  chatOpen: boolean;
  /** Whether the student keeps community group access. */
  communityAccess: boolean;
  /** Whether the student keeps portal access. */
  portalAccess: boolean;
  /** Short description of what this status means. */
  description: string;
}

export const PROGRAM_STATUS_EFFECTS: Record<ProgramStatus, ProgramStatusEffect> = {
  active: {
    chatOpen: true,
    communityAccess: true,
    portalAccess: true,
    description: "In the 12-week program.",
  },
  paused: {
    chatOpen: true,
    communityAccess: true,
    portalAccess: true,
    description: "Paused by approved request. Portal and chat stay open.",
  },
  paused_payment: {
    chatOpen: true,
    communityAccess: false,
    portalAccess: true,
    description:
      "Paused for payment. Portal chat stays open; community access removed by the VA.",
  },
  graduated: {
    chatOpen: false,
    communityAccess: true,
    portalAccess: false,
    description: "Graduated. Portal chat read-only; community access stays; portal closed.",
  },
  additional_support: {
    chatOpen: true,
    communityAccess: true,
    portalAccess: true,
    description: "3-month additional support. Chat and portal stay open; progress continues.",
  },
  cancelled_refunded: {
    chatOpen: false,
    communityAccess: false,
    portalAccess: false,
    description: "Cancelled or refunded. All access closed.",
  },
  complete: {
    chatOpen: false,
    communityAccess: true,
    portalAccess: false,
    description: "Program complete. Portal closed; community access stays.",
  },
};

/** Whether the student is in an active coaching phase (counts toward active totals). */
export function isProgramActive(s: { programStatus: ProgramStatus }): boolean {
  return s.programStatus === "active" || s.programStatus === "additional_support";
}

/** Whether the student is paused (excluded from active health counts). */
export function isProgramPaused(s: { programStatus: ProgramStatus }): boolean {
  return s.programStatus === "paused" || s.programStatus === "paused_payment";
}

/** Whether the student has exited the program (graduated, cancelled, or complete). */
export function isProgramExited(s: { programStatus: ProgramStatus }): boolean {
  return (
    s.programStatus === "graduated" ||
    s.programStatus === "cancelled_refunded" ||
    s.programStatus === "complete"
  );
}

/** A student's request for a different coaching-call time (Part B1). */
export interface TimeRequest {
  week: number;
  requestedAt: string;
  preferredTimes: string;
  note: string;
  /** Set when a coaching call is booked, so the request auto-resolves. */
  resolvedAt?: string | undefined;
}

/** A CSM/admin manual homework unlock without a booked call (Part B2). */
export interface ManualUnlock {
  week: number;
  unlockedAt: string;
  reason: string;
  csmId: string;
}

/** A program-wide announcement shown on the student home screen. */
export interface Announcement {
  id: string;
  text: string;
  activeUntil: string;
}

export interface FeedbackEntry {
  rating: number;
  source: "session" | "weekly_checkin";
  at: string;
  /** Which week this rating belongs to (weekly check-ins). */
  week?: number | undefined;
  /** Level 3: results metric 1 (e.g. leads/conversations started). */
  metric1?: number | undefined;
  /** Level 3: results metric 2, optional (e.g. sales calls booked). */
  metric2?: number | undefined;
}

export interface SessionNote {
  id: string;
  week: number;
  outcome: CallOutcome;
  progress: ProgressRating;
  notes: string;
  coachId: string;
  at: string;
  /** Phase 2: shared summary the student sees on their week page. */
  sharedSummary?: string | undefined;
  /** Phase 2: up to 3 action items the student sees. */
  actionItems?: string[] | undefined;
  /** Recording link (e.g. Fathom) for the coaching session, shown on the
   *  student's week page above the coach's shared summary. */
  recordingUrl?: string | undefined;
}

/** A coach's handoff flag to the CSM (open until resolved). */
export interface CoachFlag {
  note: string;
  flaggedAt: string;
  flaggedBy: string;
  resolvedAt?: string | undefined;
  /** Phase 2: CSM's note when resolving the flag. */
  resolutionNote?: string | undefined;
}

export interface Intervention {
  id: string;
  reason: string;
  action: string;
  outcome: string;
  followUpDate?: string | undefined;
  csmId: string;
  at: string;
  /** Phase 2: whether to share this intervention note with the coach. */
  shareWithCoach?: boolean | undefined;
  /** Recovery plan: the root cause of the issue being addressed. */
  cause?: string | undefined;
  /** Recovery plan: who owns the actions (staff id). */
  ownerId?: string | undefined;
  /** Recovery plan: whether this is a structured recovery plan (not just a touchpoint). */
  isRecoveryPlan?: boolean | undefined;
}

/** A student's request to pause their program (Level 2). */
export interface PauseRequest {
  /** "request" = awaiting CSM decision; "approved" = paused; "denied" = declined. */
  status: "request" | "approved" | "denied";
  requestedAt: string;
  reason: string;
  /** Requested resume date (student's preference). */
  resumeDate: string;
  /** The CSM the request was routed to. */
  csmId: string;
  /** Set when the CSM decides. */
  decidedAt?: string | undefined;
  decidedBy?: string | undefined;
  /** CSM's note when approving/denying. */
  decisionNote?: string | undefined;
}

export interface Student {
  id: string;
  name: string;
  email: string;
  phone: string;
  program: string;
  startDate: string;
  goal?: string | undefined;
  /** The student's IANA time zone (e.g. "America/New_York"). Auto-detected on
   *  first login, editable during onboarding. Used for calendar booking and
   *  call-time display so slots show in the student's local time. */
  timezone?: string | undefined;
  coachId: string;
  csmId: string;
  currentWeek: number;
  weekStatus: WeekStatus;
  weekStartedDate: string;
  lastActivityDate: string;
  lastLoginDate: string;
  weeksCompleted: number;
  noShowCount: number;
  lateHomeworkCount: number;
  lastSessionRating: number;
  avgSessionRating: number;
  healthStatus: HealthStatus;
  healthReason: string;
  atRiskSince: string | null;
  recoveredCount: number;
  /** The seven guidebook health signals (auditable per-signal). */
  healthSignals?: HealthSignals | undefined;
  whatsappLink: string;
  bookedCall: { week: number; slot: string; videoLink: string; at?: string | undefined } | null;
  pipelineStage: string;
  homework: Record<number, HomeworkSubmission>;
  sessionNotes: SessionNote[];
  interventions: Intervention[];
  feedbackRatings: FeedbackEntry[];
  /** Program lifecycle (Level 1: active / paused / complete). */
  programStatus: ProgramStatus;
  pausedUntil?: string | undefined;
  pausedAt?: string | undefined;
  /** Row modification timestamp (updated_at) for optimistic concurrency checks. */
  updatedAt?: string | undefined;
  timeRequest?: TimeRequest | null;
  manualUnlock?: ManualUnlock | null;
  /** Open coach handoff flag for the CSM (null once resolved). */
  coachFlag?: CoachFlag | null;
  /** Level 2: a student's pause request awaiting CSM decision. */
  pauseRequest?: PauseRequest | null;
  /** Level 2: true once the student has completed first-login onboarding. */
  onboarded?: boolean | undefined;
  /** Level 3: wins log — full history, kept for testimonials. */
  wins?: Win[] | undefined;
  /** CRM contact ID — the unique link for webhook dedup. */
  ghlContactId?: string | null | undefined;
  /** Onboarding status (app-owned, synced to CRM portal_status). */
  onboardingStatus?: OnboardingStatus | undefined;
  /** The six onboarding-tracker steps (guidebook section 03), keyed by step.
   *  Value = ISO timestamp when the step was completed. */
  onboardingSteps?: Partial<Record<OnboardingStepKey, string>> | undefined;
  /** The six mandatory CSM calls (guidebook section 04), keyed by week.
   *  Each call tracks whether it was booked, happened on time, and the slot. */
  csmCalls?: Record<number, CsmCall> | undefined;
  /** Twice-weekly follow-ups (guidebook section 05): after-session and
   *  before-next-session, with 48-hour reply tracking. */
  followups?: Followup[] | undefined;
  /** Sales handover (guidebook section 03): the closer's notes from the
   *  enrolment call, so the CSM never asks the student to repeat info. */
  closerNotes?: string | undefined;
  /** Sales handover: the onboarding form answers (goal, situation, etc.)
   *  captured at enrolment. Stored as JSONB on the student. */
  onboardingFormAnswers?: Record<string, string> | undefined;
  /** Sales handover: the instalment schedule, mirrored from CRM payment
   *  webhooks (GHL is the source of truth for money). Display-only. */
  instalments?: Instalment[] | undefined;
  /** Management approval requests (guidebook section 09): pause, coach
   *  change, extra coaching, discount, refund. Each routes to the Head of
   *  CSMs (or Operations Manager as backup) for a decision. */
  approvals?: ApprovalRequest[] | undefined;
  /** Career outcomes log (guidebook section 06): applications, interviews,
   *  offers and promotions with verification status. Stored as JSONB. */
  outcomes?: Outcome[] | undefined;
  /** Coach-confirmed program milestones (guidebook section 06): CV and
   *  LinkedIn completion, confirmed by the coach with a date. The CSM can
   *  see these but not change them. */
  milestones?: Record<MilestoneKey, Milestone> | undefined;
  /** VA task board (guidebook item 17): hand-offs for the VA to create the
   *  private WhatsApp group, remove or restore community access, or close
   *  the group. Stored as JSONB on the student. */
  vaTasks?: VaTask[] | undefined;
  /** Payment escalation (guidebook section 09): when an instalment is 7+
   *  days overdue and still unpaid in CRM, the CSM escalates to the Head of
   *  CSMs for approval to pause for payment. */
  paymentEscalation?: PaymentEscalation | undefined;
  /** Graduation report (guidebook item 19): the CSM's before/after summary. */
  graduationReport?: GraduationReport | undefined;
  /** Additional support (guidebook item 20): a 3-month tracking mode for
   *  students who need extended support after the 12-week program. Keeps
   *  the private group and agreed access open while progress and outcomes
   *  continue to be tracked. */
  additionalSupport?: AdditionalSupport | undefined;
  /** Offboarding checklist (guidebook item 21): the graduation checklist
   *  inside the profile, ending with a final status, next owner and final
   *  follow-up date. */
  offboardingChecklist?: import("./offboarding").OffboardingChecklist | undefined;
  /** Consent and growth (guidebook item 22): consent records, growth
   *  signals (auto-blocked for Yellow/Red), and referrals with the 1.5%
   *  reward calculated for Finance. Stored as JSONB. */
  consentGrowth?: import("./consent-growth").ConsentGrowth | undefined;
  groupSessions?: import("./group-sessions").GroupSession[] | undefined;
  /** In-portal message thread (shared between student, CSM, coach, and
   *  operations heads). Stored as a JSONB array on the student. */
  messages?: import("./message-types").Message[] | undefined;
  /** Refund case files (audit item A19): one record per refund case holding
   *    chats, recordings and notes. The CSM builds the case; leadership reviews. */
  refundCases?: import("./refund-cases").RefundCase[] | undefined;
  /** Manual flags to a head (Step 4): a CSM flags to the Head of CSMs, a
   *  coach flags to the Head Coach, with a reason + short note. Resolved by
   *  the head. Stored as a JSONB array on the student. */
  headFlags?: import("./head-flags").HeadFlag[] | undefined;
  comments?: import("./profile-comments").ProfileComment[] | undefined;
  /** Multi-program key (audit item A23): identifies which program's content
   *  and data this student belongs to. Defaults to "khallek_msaytar". */
  programKey?: string | undefined;
  /** Whether this is a test/demo student (excluded from production views).
   *  Set when onboarding a demo account; real students have this false/undefined. */
  isTest?: boolean | undefined;
}

/** Graduation report (guidebook item 19): a before/after summary drafted
 *  from verified data. The CSM reviews and edits it before the Week 12
 *  call. The guidebook warns against exaggerating results. */
export interface GraduationReport {
  /** The auto-drafted before/after summary text (read-only reference). */
  draft: string;
  /** The CSM's edited version — null until they save. */
  savedText: string | null;
  /** When the report was last saved (ISO), null until first save. */
  savedAt: string | null;
  /** Whether the CSM has reviewed and approved the draft for the Week 12 call. */
  reviewed: boolean;
  /** When the CSM marked it reviewed (ISO). */
  reviewedAt: string | null;
}

/** Additional support (guidebook item 20). An eligibility pack for
 *  management review, then a 3-month tracking mode that keeps the private
 *  WhatsApp group and agreed access open while progress and outcomes
 *  continue to be tracked. */
export interface AdditionalSupport {
  /** "requested" = CSM built the pack, awaiting management review;
   *  "approved" = management approved, 3-month tracking active;
   *  "declined" = management declined; "ended" = the period ended. */
  status: "requested" | "approved" | "declined" | "ended";
  /** The eligibility pack — facts summary for management review. */
  pack: string;
  /** When the request was created (ISO). */
  requestedAt: string;
  /** Staff id of who requested it. */
  requestedBy: string;
  /** When management decided (ISO). */
  decidedAt?: string | undefined;
  /** Staff id of the approver. */
  decidedBy?: string | undefined;
  /** The approver's note. */
  decisionNote?: string | undefined;
  /** When the 3-month tracking period starts (ISO), set on approval. */
  startedAt?: string | undefined;
  /** When the 3-month tracking period ends (ISO), set on approval (90 days). */
  endsAt?: string | undefined;
  /** When the period ended (ISO), if status is "ended". */
  endedAt?: string | undefined;
  /** Optional note when ending the period. */
  endNote?: string | undefined;
}

/** A Day-7 payment escalation (guidebook section 09, item 11). The CSM
 *  verifies the instalment is still unpaid in CRM, builds a case summary,
 *  and routes it to the Head of CSMs. After approval: the pause message is
 *  drafted, a VA task removes community access, and the status is set to
 *  "paused_payment". When CRM confirms payment: a VA task restores access,
 *  a reactivation message is drafted, and the status reverts. */
export interface PaymentEscalation {
  /** Which instalment label triggered the escalation. */
  instalmentLabel: string;
  /** "pending" = awaiting management decision; "approved" / "declined". */
  status: "pending" | "approved" | "declined";
  /** The case summary the CSM built. */
  summary: string;
  /** When the escalation was created (ISO). */
  escalatedAt: string;
  /** Staff id of the approver. */
  decidedBy?: string | undefined;
  decidedAt?: string | undefined;
  decisionNote?: string | undefined;
}

/** One instalment in a student's payment plan (mirrored from CRM). */
export interface Instalment {
  /** Label, e.g. "Deposit", "Instalment 1 of 3". */
  label: string;
  /** Amount with currency, e.g. "SAR 3,000". */
  amount: string;
  /** Due date (ISO). */
  dueDate: string;
  /** "paid" | "overdue" | "pending" | "failed". */
  status: "paid" | "overdue" | "pending" | "failed";
  /** When payment was confirmed (ISO), if paid. */
  paidAt?: string | undefined;
  /** How many payment reminders the CSM has sent for this instalment. */
  remindersSent?: number | undefined;
  /** When the last reminder was sent (ISO). */
  lastReminderAt?: string | undefined;
}

/** The kind of management approval a CSM can request (guidebook section 09). */
export type ApprovalType = "pause" | "coach_change" | "extra_coaching" | "discount" | "refund";

export const APPROVAL_TYPE_LABELS: Record<ApprovalType, string> = {
  pause: "Pause",
  coach_change: "Coach change",
  extra_coaching: "Extra coaching",
  discount: "Discount",
  refund: "Refund",
};

/** A management approval request (guidebook section 09). Routes to the Head
 *  of CSMs (or Operations Manager as backup) for a decision. */
export interface ApprovalRequest {
  id: string;
  type: ApprovalType;
  /** "pending" = awaiting decision; "approved" / "declined" = decided. */
  status: "pending" | "approved" | "declined";
  /** The CSM who requested the approval (staff id). */
  requestedBy: string;
  /** When the request was created (ISO). */
  requestedAt: string;
  /** The case summary — why the request is being made. */
  summary: string;
  /** Optional structured detail, e.g. the proposed new coach id for a
   *  coach change, the discount amount, the refund amount. */
  detail?: Record<string, string> | undefined;
  /** Who approved or declined (staff id). */
  decidedBy?: string | undefined;
  /** When the decision was made (ISO). */
  decidedAt?: string | undefined;
  /** The approver's note. */
  decisionNote?: string | undefined;
}

/** One career outcome logged by the student or CSM (guidebook section 06). */
export type OutcomeType =
  "application" | "recruiter_response" | "interview" | "offer" | "promotion";

export const OUTCOME_TYPE_LABELS: Record<OutcomeType, string> = {
  application: "Job application",
  recruiter_response: "Recruiter response",
  interview: "Interview",
  offer: "Job offer",
  promotion: "Promotion / salary increase",
};

export interface Outcome {
  id: string;
  type: OutcomeType;
  company: string;
  role: string;
  /** Date of the outcome (ISO). */
  date: string;
  /** Current stage, e.g. "Applied", "Phone screen", "Onsite", "Final". */
  stage: string;
  /** Result, e.g. "Pending", "Rejected", "Offer received", "Accepted". */
  outcome: string;
  note?: string | undefined;
  /** Optional evidence link (student may redact confidential details). */
  evidenceUrl?: string | undefined;
  evidenceFileName?: string | undefined;
  /** Whether the student redacted confidential details before sharing. */
  evidenceRedacted?: boolean | undefined;
  /** "unverified" or "verified" — never "dishonest". */
  verification: "unverified" | "verified";
  /** Staff id of the verifier. */
  verifiedBy?: string | undefined;
  verifiedAt?: string | undefined;
  /** Who logged this: "student" or a staff id. */
  loggedBy: string;
  loggedAt: string;
}

/** A coach-confirmed program milestone (guidebook section 06, item 16).
 *  The coach confirms CV and LinkedIn completion with a date from their
 *  session notes. The CSM can see these but not change them. */
export type MilestoneKey = "cv_complete" | "linkedin_complete";

export const MILESTONE_LABELS: Record<MilestoneKey, string> = {
  cv_complete: "CV complete",
  linkedin_complete: "LinkedIn profile complete",
};

export interface Milestone {
  key: MilestoneKey;
  /** ISO timestamp when the milestone was confirmed. */
  confirmedAt: string;
  /** Staff id of the coach who confirmed it. */
  confirmedBy: string;
  /** Optional note from the coach. */
  note?: string | undefined;
}

/** The kind of VA hand-off task (guidebook item 17).
 *  Private WhatsApp groups are retired — student conversations happen in
 *  the in-portal chat now. Only community-group access tasks remain. */
export type VaTaskType =
  "remove_community_access" | "restore_community_access";

export const VA_TASK_LABELS: Record<VaTaskType, string> = {
  remove_community_access: "Remove community access",
  restore_community_access: "Restore community access",
};

/** A VA hand-off task (guidebook item 17). Stored as JSONB on the student. */
export interface VaTask {
  id: string;
  type: VaTaskType;
  /** "open" = awaiting the VA; "done" = completed. */
  status: "open" | "done";
  /** Staff id of who requested the task. */
  requestedBy: string;
  /** When the task was created (ISO). */
  requestedAt: string;
  /** When the VA marked it done (ISO). */
  completedAt?: string | undefined;
  /** Optional note for the VA. */
  note?: string | undefined;
}

/** A twice-weekly CSM follow-up (guidebook section 05). */
export interface Followup {
  id: string;
  /** "after_session" = created when coach logs notes; "before_next" = 24–48h
   *  before the next booked coaching session. */
  kind: "after_session" | "before_next";
  studentId: string;
  /** The program week this follow-up belongs to. */
  week: number;
  /** The coaching session week this follow-up relates to. */
  sessionWeek: number;
  /** "draft" = needs to be sent; "sent" = sent, awaiting reply;
   *  "replied" = student replied within 48h; "no_reply" = no reply (a gap). */
  status: "draft" | "sent" | "replied" | "no_reply";
  /** The Saudi Arabic draft text (filled from a template). */
  draft: string;
  /** When the follow-up was created (ISO). */
  createdAt: string;
  /** When the CSM marked it sent (ISO). */
  sentAt?: string | undefined;
  /** When the reply status was recorded (ISO). */
  repliedAt?: string | undefined;
  /** Optional CSM note when recording the reply status. */
  note?: string | undefined;
}

/** One of the six mandatory CSM calls (Weeks 0, 2, 4, 7, 10, 12).
 *  Definition lives in ./csm-calls and is re-exported here so other modules
 *  can keep importing it from ./types. */
import type { CsmCall as CsmCallType } from "./csm-calls";
export type CsmCall = CsmCallType;

export interface WeekContent {
  week: number;
  title: string;
  goal: string;
  intro?: string;
  lesson?: {
    type: "video" | "text";
    embedUrl?: string;
    body?: string;
  };
  materials?: { label: string; url: string }[];
  homeworkPrompt: string;
  resources: { label: string; type: string }[];
}

/** Coach-only per-week materials: slides, teaching notes, answer key.
 *  Visible to all internal roles (coach / CSM / leadership) — never students. */
export interface CoachWeekContent {
  week: number;
  slidesUrl?: string | undefined;
  teachingNotes?: string | undefined;
  answerKey?: string | undefined;
  coachMaterials?: { label: string; url: string }[] | undefined;
}

export interface Session {
  id: string;
  studentId: string;
  coachId: string;
  week: number;
  type: "coaching" | "csm";
  at: string;
  outcome: CallOutcome | "Upcoming";
  /** Human-readable slot label, e.g. "Tomorrow · 10:00 AM". */
  slot?: string | undefined;
  /** Per-appointment video link. */
  videoLink?: string | undefined;
  /** Staff id for a CSM support call (coaching calls use coachId). */
  csmId?: string | undefined;
}
