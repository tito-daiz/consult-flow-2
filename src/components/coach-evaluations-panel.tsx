/**
 * Coach evaluations panel (audit item A15) — Operations & Head Coach view.
 *
 * Shows student evaluations of coaches (session feedback ratings), visible
 * to Operations and the Head Coach only — never to the coach themselves or
 * to CSMs. Uses the existing feedbackRatings data; no new storage.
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
