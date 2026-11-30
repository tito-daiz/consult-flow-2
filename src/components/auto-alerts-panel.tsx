/**
 * Automatic alerts panel (Step 6 of the leadership roles plan).
 *
 * Shown on each head dashboard — surfaces students who meet a configurable
 * automatic-alert condition (Red, stuck, unresponsive, missed call, low
 * evaluation, payment escalation, homework unreviewed). Thresholds are set by
 * Operations via environment variables; the panel is read-only display.
 *
 * Alerts are sorted by priority (Urgent → High → Normal), then by severity,
 * then by student name. Count badges per priority are shown at the top so a
 * head can see at a glance how many things need action today.
 */
import { useNavigate } from "@tanstack/react-router";
import { AlertTriangle, ChevronRight } from "lucide-react";
import {
  computeAutoAlerts,
  ALERT_LABELS,
  PRIORITY_LABELS,
  type AlertKind,
  type AlertPriority,
} from "@/lib/auto-alerts";
import { publicConfig } from "@/lib/config";
import type { Student } from "@/lib/types";

const kindColor: Record<AlertKind, string> = {
  red_health: "var(--danger)",
  stuck_stage: "var(--signal-warn, #E8A317)",
  unresponsive: "var(--signal-warn, #E8A317)",
  missed_call: "var(--danger)",
  low_evaluation: "var(--signal-warn, #E8A317)",
  payment_escalation: "var(--danger)",
  homework_overdue: "var(--signal-warn, #E8A317)",
  wants_to_quit: "var(--danger)",
  serious_complaint: "var(--danger)",
};

const priorityColor: Record<AlertPriority, string> = {
  urgent: "var(--danger)",
  high: "var(--signal-warn, #E8A317)",
  normal: "var(--muted-foreground, #888)",
};

export function AutoAlertsPanel({ students }: { students: Student[] }) {
  const alerts = computeAutoAlerts(students);
  const navigate = useNavigate();
  const t = publicConfig.alertThresholds;

  if (alerts.length === 0) {
    return (
      <div className="rounded-[14px] border border-border bg-card p-6">
        <div className="mb-3 flex items-center gap-2 text-muted-foreground">
          <AlertTriangle className="h-4 w-4" />
          <h3 className="font-display text-[16px] font-bold text-foreground">Automatic alerts</h3>
        </div>
        <p className="py-2 text-center text-[13px] text-muted-foreground">
          No students currently meet an alert threshold.
        </p>
      </div>
    );
  }

  // Group by student so each student gets one card with all their alerts.
  const byStudent = new Map<string, { name: string; alerts: typeof alerts }>();
  for (const a of alerts) {
    const existing = byStudent.get(a.studentId);
    if (existing) {
      existing.alerts.push(a);
    } else {
      byStudent.set(a.studentId, { name: a.studentName, alerts: [a] });
    }
  }

  const studentCount = byStudent.size;

  // Count per priority.
  const priorityCounts: Record<AlertPriority, number> = {
    urgent: 0,
    high: 0,
    normal: 0,
  };
  for (const a of alerts) priorityCounts[a.priority]++;

  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="mb-1 flex items-center gap-2 text-muted-foreground">
        <AlertTriangle className="h-4 w-4" />
        <h3 className="font-display text-[16px] font-bold text-foreground">Automatic alerts</h3>
      </div>
      <p className="mb-4 text-[12px] text-muted-foreground">
        {studentCount} student{studentCount !== 1 ? "s" : ""} flagged · thresholds: stuck{" "}
        {t.stuckStageDays}d, no activity {t.noActivityDays}d, unreviewed {t.homeworkOverdueHours}h,
        low eval ≤{t.lowEvaluationMax}
      </p>

      {/* Priority count badges */}
      <div className="mb-4 flex flex-wrap gap-2">
        {(Object.keys(priorityCounts) as AlertPriority[]).map((p) =>
          priorityCounts[p] > 0 ? (
            <span
              key={p}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold"
              style={{
                backgroundColor: `color-mix(in oklab, ${priorityColor[p]} 12%, transparent)`,
                color: priorityColor[p],
              }}
            >
              {PRIORITY_LABELS[p]}: {priorityCounts[p]}
            </span>
          ) : null,
        )}
      </div>

      <div className="space-y-3">
        {Array.from(byStudent.entries()).map(
          ([studentId, { name, alerts: studentAlerts }]) => {
            // Top priority for this student's card border.
            const topPriority = studentAlerts.reduce(
              (min, a) =>
                (a.priority === "urgent" ? 0 : a.priority === "high" ? 1 : 2) <
                (min === "urgent" ? 0 : min === "high" ? 1 : 2)
                  ? a.priority
                  : min,
              studentAlerts[0]?.priority ?? "normal",
            );
            return (
              <button
                key={studentId}
                onClick={() => navigate({ to: "/ops/student/$id", params: { id: studentId } })}
                className="block w-full rounded-[10px] border bg-background px-4 py-3 text-left transition-colors hover:border-foreground"
                style={{
                  borderColor:
                    topPriority === "urgent"
                      ? `color-mix(in oklab, ${priorityColor.urgent} 40%, transparent)`
                      : "var(--border)",
                }}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[14px] font-semibold text-foreground">{name}</span>
                      {topPriority === "urgent" && (
                        <span
                          className="rounded-full px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                          style={{
                            backgroundColor: `color-mix(in oklab, ${priorityColor.urgent} 15%, transparent)`,
                            color: priorityColor.urgent,
                          }}
                        >
                          Urgent
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {studentAlerts.map((a, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium"
                          style={{
                            backgroundColor: `color-mix(in oklab, ${kindColor[a.kind]} 12%, transparent)`,
                            color: kindColor[a.kind],
                          }}
                        >
                          {ALERT_LABELS[a.kind]}
                        </span>
                      ))}
                    </div>
                    {studentAlerts.length > 0 && (
                      <p className="mt-1.5 text-[12px] text-muted-foreground">
                        {studentAlerts.map((a) => a.reason).join(" · ")}
                      </p>
                    )}
                  </div>
                  <ChevronRight
                    className="h-4 w-4 flex-none text-muted-foreground"
                    strokeWidth={1.75}
                  />
                </div>
              </button>
            );
          },
        )}
      </div>
    </div>
  );
}