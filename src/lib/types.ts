export type Role = "student" | "coach" | "csm" | "leadership" | "admin";

export type WeekStatus =
  "Ready to Book" | "Call Booked" | "Homework Open" | "Homework Submitted" | "Complete";

export type HealthStatus = "Green" | "Yellow" | "Red" | "Paused";
export type CallOutcome = "Showed" | "No-Show" | "Rescheduled";
export type ProgressRating = "On Track" | "Needs Support" | "Off Track";

export interface Staff {
  id: string;
  name: string;
  email: string;
  role: "coach" | "csm";
  color: string;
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
}

/** Program lifecycle status, shared by the portal and the CSM dashboard. */
export type ProgramStatus = "active" | "paused" | "complete";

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
}

export interface SessionNote {
  id: string;
  week: number;
  outcome: CallOutcome;
  progress: ProgressRating;
  notes: string;
  coachId: string;
  at: string;
}

/** A coach's handoff flag to the CSM (open until resolved). */
export interface CoachFlag {
  note: string;
  flaggedAt: string;
  flaggedBy: string;
  resolvedAt?: string | undefined;
}

export interface Intervention {
  id: string;
  reason: string;
  action: string;
  outcome: string;
  followUpDate?: string | undefined;
  csmId: string;
  at: string;
}

export interface Student {
  id: string;
  name: string;
  email: string;
  phone: string;
  program: string;
  startDate: string;
  goal?: string | undefined;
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
  whatsappLink: string;
  bookedCall: { week: number; slot: string; videoLink: string } | null;
  pipelineStage: string;
  homework: Record<number, HomeworkSubmission>;
  sessionNotes: SessionNote[];
  interventions: Intervention[];
  feedbackRatings: FeedbackEntry[];
  /** Program lifecycle (Level 1: active / paused / complete). */
  programStatus: ProgramStatus;
  pausedUntil?: string | undefined;
  timeRequest?: TimeRequest | null;
  manualUnlock?: ManualUnlock | null;
  /** Open coach handoff flag for the CSM (null once resolved). */
  coachFlag?: CoachFlag | null;
}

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
