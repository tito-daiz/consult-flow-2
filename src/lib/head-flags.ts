/** Manual head flags (Step 4 of the leadership roles plan).
 *
 * A CSM flags a student to the Head of CSMs; a coach flags a student to the
 * Head Coach. Each flag has a reason and a short note. Open until the head
 * resolves it. Stored as a JSONB array on the student.
 */
export interface HeadFlag {
  id: string;
  /** Who the flag is routed to: "head_csm" or "head_coach". */
  to: "head_csm" | "head_coach";
  /** Short reason label, e.g. "At-risk", "Unresponsive", "Materials issue". */
  reason: string;
  /** The short note from the flagger explaining the concern. */
  note: string;
  /** Staff id of the flagger (the CSM or coach who raised it). */
  flaggedBy: string;
  /** When the flag was raised (ISO). */
  flaggedAt: string;
  /** "open" = awaiting the head; "resolved" = the head closed it. */
  status: "open" | "resolved";
  /** Staff id of the head who resolved it. */
  resolvedBy?: string | undefined;
  /** When it was resolved (ISO). */
  resolvedAt?: string | undefined;
  /** The head's resolution note. */
  resolutionNote?: string | undefined;
}

export type AlertPriority = "urgent" | "high" | "normal";

export const HEAD_FLAG_REASONS = [
  "At-risk",
  "Unresponsive",
  "Missed mandatory call",
  "Materials or content issue",
  "Low evaluation score",
  "Payment concern",
  "Homework overdue",
  "Wants to quit",
  "Serious complaint",
  "Other",
] as const;

/** Maps a flag reason to its default alert priority (Operations can override). */
export const REASON_PRIORITY: Record<string, AlertPriority> = {
  "Wants to quit": "urgent",
  "Serious complaint": "urgent",
  "Payment concern": "urgent",
  Unresponsive: "high",
  "Missed mandatory call": "high",
  "Low evaluation score": "high",
  "At-risk": "high",
  "Homework overdue": "normal",
  "Materials or content issue": "normal",
  Other: "normal",
};

export const PRIORITY_LABELS: Record<AlertPriority, string> = {
  urgent: "Urgent (act today)",
  high: "High (within 48h)",
  normal: "Normal (this week)",
};
