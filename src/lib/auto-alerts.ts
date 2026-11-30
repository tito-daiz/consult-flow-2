/**
 * Automatic alert engine (Step 6 of the leadership roles plan).
 *
 * Surfaces students who meet one of the configurable automatic-alert
 * conditions — the same things a head would want to catch early but without
 * waiting for a manual flag. Thresholds come from publicConfig.alertThresholds
 * so Operations can tune them without a code change.
 *
 * Alerts are read-only signals — they don't create records, they just
 * compute which students currently match each condition. A head sees them
 * on their dashboard; the manual flag (Step 4) is still the way to escalate.
 */
import type { Student } from "./types";
import { isProgramActive, isProgramPaused } from "./types";
import { daysSince } from "./demo-store";
import { publicConfig } from "./config";
import { hasLateCsmCall } from "./csm-calls";
import { computeHealth } from "./health";
import { coachReviewOverdue } from "./metrics";
import { hasStaleNoReply, replyGapCount } from "./followups";

export type AlertKind =
  | "red_health"
  | "stuck_stage"
  | "unresponsive"
  | "missed_call"
  | "low_evaluation"
  | "payment_escalation"
  | "homework_overdue"
  | "wants_to_quit"
  | "serious_complaint";

export type AlertPriority = "urgent" | "high" | "normal";

export interface AutoAlert {
  kind: AlertKind;
  studentId: string;
  studentName: string;
  reason: string;
  /** How many days/hours the condition has been true, for sorting. */
  severity: number;
  /** Priority level (Urgent / High / Normal) — Operations can override. */
  priority: AlertPriority;
}

/** Maps an alert kind to its default priority (Operations can override). */
export const ALERT_KIND_PRIORITY: Record<AlertKind, AlertPriority> = {
  payment_escalation: "urgent",
  wants_to_quit: "urgent",
  serious_complaint: "urgent",
  unresponsive: "urgent",
  red_health: "high",
  missed_call: "high",
  low_evaluation: "high",
  stuck_stage: "normal",
  homework_overdue: "high",
};

export const PRIORITY_ORDER: Record<AlertPriority, number> = {
  urgent: 0,
  high: 1,
  normal: 2,
};

export const PRIORITY_LABELS: Record<AlertPriority, string> = {
  urgent: "Urgent (act today)",
  high: "High (within 48h)",
  normal: "Normal (this week)",
};

const ALERT_LABELS: Record<AlertKind, string> = {
  red_health: "Marked Red",
  stuck_stage: "Stuck in same stage",
  unresponsive: "Not responding",
  missed_call: "Missed mandatory call",
  low_evaluation: "Low evaluation score",
  payment_escalation: "Payment escalation",
  homework_overdue: "Homework unreviewed",
  wants_to_quit: "Wants to quit",
  serious_complaint: "Serious complaint",
};

export { ALERT_LABELS };

/** Compute all automatic alerts for a set of students (already scoped to the
 *  head's team by the caller). Returns alerts sorted by severity (highest
 *  first), then by student name. */
export function computeAutoAlerts(students: Student[]): AutoAlert[] {
  const t = publicConfig.alertThresholds;
  const alerts: AutoAlert[] = [];

  for (const s of students) {
    // Only active, non-paused students generate alerts.
    if (!isProgramActive(s) || isProgramPaused(s)) continue;

    // --- Red health ---
    const health = computeHealth(s);
    if (health.status === "Red") {
      alerts.push({
        kind: "red_health",
        studentId: s.id,
        studentName: s.name,
        reason: health.reason || "At risk",
        severity: 100,
        priority: ALERT_KIND_PRIORITY.red_health,
      });
    }

    // --- Stuck in the same stage for stuckStageDays+ ---
    const stuckDays = daysSince(s.weekStartedDate);
    if (stuckDays >= t.stuckStageDays) {
      alerts.push({
        kind: "stuck_stage",
        studentId: s.id,
        studentName: s.name,
        reason: `Stuck in Week ${s.currentWeek} for ${stuckDays}+ days`,
        severity: stuckDays,
        priority: ALERT_KIND_PRIORITY.stuck_stage,
      });
    }

    // --- Not responding (no activity for noActivityDays+) ---
    const inactiveDays = daysSince(s.lastActivityDate);
    if (inactiveDays >= t.noActivityDays) {
      alerts.push({
        kind: "unresponsive",
        studentId: s.id,
        studentName: s.name,
        reason: `No activity for ${inactiveDays}+ days`,
        severity: inactiveDays,
        priority: ALERT_KIND_PRIORITY.unresponsive,
      });
    }

    // --- Missed mandatory call ---
    if (hasLateCsmCall(s)) {
      alerts.push({
        kind: "missed_call",
        studentId: s.id,
        studentName: s.name,
        reason: "A mandatory CSM call is overdue",
        severity: 50,
        priority: ALERT_KIND_PRIORITY.missed_call,
      });
    }

    // --- Low evaluation score ---
    const lastRating = s.lastSessionRating;
    if (lastRating > 0 && lastRating <= t.lowEvaluationMax) {
      alerts.push({
        kind: "low_evaluation",
        studentId: s.id,
        studentName: s.name,
        reason: `Latest evaluation: ${lastRating}/5`,
        severity: 60 - lastRating * 10,
        priority: ALERT_KIND_PRIORITY.low_evaluation,
      });
    }

    // --- Payment escalation ---
    if (s.paymentEscalation?.status === "pending") {
      alerts.push({
        kind: "payment_escalation",
        studentId: s.id,
        studentName: s.name,
        reason: "Payment escalation awaiting approval",
        severity: 40,
        priority: ALERT_KIND_PRIORITY.payment_escalation,
      });
    }

    // --- Homework unreviewed past homeworkOverdueHours ---
    const overdue = coachReviewOverdue([s], t.homeworkOverdueHours);
    if (overdue.length > 0) {
      const worst = Math.max(...overdue.map((o) => o.hoursLate));
      alerts.push({
        kind: "homework_overdue",
        studentId: s.id,
        studentName: s.name,
        reason: `Homework unreviewed for ${Math.round(worst / 24)}+ days`,
        severity: worst,
        priority: ALERT_KIND_PRIORITY.homework_overdue,
      });
    }
  }

  // Sort by priority (urgent first), then by severity (highest), then by name.
  return alerts.sort((a, b) => {
    const pDiff = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
    if (pDiff !== 0) return pDiff;
    if (b.severity !== a.severity) return b.severity - a.severity;
    return a.studentName.localeCompare(b.studentName);
  });
}

/** Count of students with at least one alert (for the dashboard summary). */
export function countAlertedStudents(students: Student[]): number {
  const ids = new Set<string>();
  for (const a of computeAutoAlerts(students)) ids.add(a.studentId);
  return ids.size;
}
