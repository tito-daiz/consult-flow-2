/**
 * Coach evaluations (audit item A15).
 *
 * Students evaluate their coach after each coaching session (the existing
 * `feedbackRatings` on the student, source "session"). This module aggregates
 * those evaluations per coach for the operations/leadership view — visible to
 * operations only, never to the coach themselves.
 *
 * No new storage: evaluations are the existing session feedback ratings,
 * aggregated here by coach.
 */

import type { Student, Staff } from "./types";
import { isProgramActive } from "./types";
import { studentsByCoach } from "./metrics";

export interface CoachEvaluation {
  coach: Staff;
  /** Total number of session ratings received. */
  totalRatings: number;
  /** Average rating (1–5), rounded to 1 decimal. */
  averageRating: number;
  /** Distribution of ratings (1–5). */
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
  /** Most recent rating (ISO), null if none. */
  lastRatingAt: string | null;
  /** Number of "Needs Support" / "Off Track" progress notes (coach struggle signal). */
  lowProgressCount: number;
}

/** Aggregate student evaluations of a coach. Visible to ops/leadership only. */
export function computeCoachEvaluation(coach: Staff, all: Student[]): CoachEvaluation {
  const mine = studentsByCoach(all, coach.id);
  const ratings = mine.flatMap((s) =>
    s.feedbackRatings.filter((f) => f.source === "session"),
  );
  const totalRatings = ratings.length;
  const averageRating = totalRatings
    ? Math.round((ratings.reduce((a, r) => a + r.rating, 0) / totalRatings) * 10) / 10
    : 0;

  const distribution: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const r of ratings) {
    const bucket = Math.min(5, Math.max(1, Math.round(r.rating))) as 1 | 2 | 3 | 4 | 5;
    distribution[bucket]++;
  }

  const sorted = [...ratings].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
  const lastRatingAt = sorted[0]?.at ?? null;

  const lowProgressCount = mine.flatMap((s) => s.sessionNotes).filter(
    (n) => n.progress === "Needs Support" || n.progress === "Off Track",
  ).length;

  return {
    coach,
    totalRatings,
    averageRating,
    distribution,
    lastRatingAt,
    lowProgressCount,
  };
}

/** Compute evaluations for all coaches. */
export function computeAllCoachEvaluations(
  coaches: Staff[],
  all: Student[],
): CoachEvaluation[] {
  return coaches
    .filter((c) => c.role === "coach")
    .map((c) => computeCoachEvaluation(c, all))
    .sort((a, b) => b.averageRating - a.averageRating);
}
