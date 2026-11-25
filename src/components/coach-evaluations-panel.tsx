/**
 * Coach evaluations panel (audit item A15) — leadership view.
 *
 * Shows student evaluations of coaches (session feedback ratings), visible
 * to leadership and CSMs only — never to the coach themselves. Uses the
 * existing feedbackRatings data; no new storage.
 */

import { CoachEvaluationsTable, buildCoachEvaluations } from "@/lib/coach-evaluations";
import type { Student, Staff } from "@/lib/types";

export function CoachEvaluationsPanel({
  students,
  staff,
}: {
  students: Student[];
  staff: Staff[];
}) {
  const evaluations = buildCoachEvaluations(students, staff);

  return (
    <div className="space-y-5">
      <CoachEvaluationsTable evaluations={evaluations} />
    </div>
  );
}
