/**
 * Automatic alerts panel (Step 6 of the leadership roles plan).
 *
 * Shown on each head dashboard — surfaces students who meet a configurable
 * automatic-alert condition (Red, stuck, unresponsive, missed call, low
 * evaluation, payment escalation, homework unreviewed). Thresholds are set by
 * Operations via environment variables; the panel is read-only display.
 */
import { useNavigate } from "@tanstack/react-router";
import { AlertTriangle, ChevronRight } from "lucide-react";
import { computeAutoAlerts, ALERT_LABELS, type AlertKind } from "@/lib/auto-alerts";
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
      <div className="space-y-3">
        {Array.from(byStudent.entries()).map(([studentId, { name, alerts: studentAlerts }]) => (
          <button
            key={studentId}
            onClick={() => navigate({ to: "/ops/student/$id", params: { id: studentId } })}
            className="block w-full rounded-[10px] border border-border bg-background px-4 py-3 text-left transition-colors hover:border-foreground"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="text-[14px] font-semibold text-foreground">{name}</div>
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
        ))}
      </div>
    </div>
  );
}
