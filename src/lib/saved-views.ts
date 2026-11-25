/**
 * Saved views (guidebook item 23) — one-click filters for the CSM roster.
 *
 * Each view is a pure predicate over a Student, so they compose with the
 * existing roster without new data. The four guidebook views:
 *   1. "Week 7 calls this week"  — Week 7 CSM call due / late / booked
 *   2. "Yellow without a recovery plan" — Yellow health, no recovery-plan intervention
 *   3. "Payments overdue"        — at least one overdue / failed instalment
 *   4. "No reply in 48 hours"    — a sent follow-up past the 48-hour window
 */

import type { Student } from "./types";
import { csmCallSchedule } from "./csm-calls";
import { replyPromptDue } from "./followups";

export interface SavedView {
  id: string;
  label: string;
  description: string;
  filter: (s: Student) => boolean;
}

export const SAVED_VIEWS: SavedView[] = [
  {
    id: "week7-calls",
    label: "Week 7 calls this week",
    description: "Students whose Week 7 review call is due, late, or booked.",
    filter: (s) => {
      const schedule = csmCallSchedule(s);
      const w7 = schedule.find((c) => c.week === 7);
      return !!w7 && (w7.status === "due" || w7.status === "late" || w7.status === "booked");
    },
  },
  {
    id: "yellow-no-recovery",
    label: "Yellow without a recovery plan",
    description: "Yellow-health students with no structured recovery plan open.",
    filter: (s) =>
      s.healthStatus === "Yellow" &&
      !(s.interventions ?? []).some((iv) => iv.isRecoveryPlan && !iv.outcome),
  },
  {
    id: "payments-overdue",
    label: "Payments overdue",
    description: "Students with at least one overdue or failed instalment.",
    filter: (s) =>
      (s.instalments ?? []).some((i) => i.status === "overdue" || i.status === "failed"),
  },
  {
    id: "no-reply-48h",
    label: "No reply in 48 hours",
    description: "Sent follow-ups past the 48-hour reply window, still unanswered.",
    filter: (s) => (s.followups ?? []).some((f) => replyPromptDue(f)),
  },
];

export function applySavedView(students: Student[], viewId: string): Student[] {
  const view = SAVED_VIEWS.find((v) => v.id === viewId);
  if (!view) return students;
  return students.filter(view.filter);
}
