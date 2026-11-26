/**
 * Head Coach dashboard — team-wide oversight metrics for the coaching team.
 *
 * Mirrors the Head of CSMs dashboard (head-csm-dashboard.ts) but aggregates
 * coach-team standards:
 *   - Coaching calls show rate (showed vs booked)
 *   - Homework feedback turnaround (48h promise)
 *   - Homework review rate (submitted → feedback given)
 *   - Student health distribution (Green / Yellow / Red)
 *   - Average session rating
 *
 * All derived from existing student data — no new tables.
 */

import type { Student, Staff } from "./types";
import { isProgramActive } from "./types";
import { studentsByCoach, healthCounts, FEEDBACK_TURNAROUND_HOURS } from "./metrics";

export interface CoachTeamRow {
  coach: Staff;
  assigned: number;
  /** Coaching calls that showed (vs booked). */
  callsShowed: number;
  callsBooked: number;
  /** Show rate %. */
  showRatePct: number;
  /** Homework submissions still awaiting feedback past 48h. */
  feedbackOverdue: number;
  /** Homework submissions awaiting feedback (not yet reviewed). */
  feedbackPending: number;
  /** Feedback turnaround: % of reviews done within 48h. */
  feedbackOnTimePct: number;
  /** Homework review rate: % of submissions that got feedback. */
  reviewRatePct: number;
  /** Green count for this coach's active students. */
  green: number;
  yellow: number;
  red: number;
  /** Average session rating. */
  avgRating: number;
}

export function buildCoachTeamRows(allStudents: Student[], staff: Staff[]): CoachTeamRow[] {
  const coaches = staff.filter((s) => s.role === "coach" || s.role === "head_coach");
  return coaches.map((coach) => {
    const mine = studentsByCoach(allStudents, coach.id).filter((s) => isProgramActive(s));
    const assigned = mine.length;
    const hc = healthCounts(mine);

    // Calls showed vs booked
    const notes = mine.flatMap((s) => s.sessionNotes);
    const booked = notes.length;
    const showed = notes.filter((n) => n.outcome === "Showed").length;
    const showRatePct = booked ? Math.round((showed / booked) * 100) : 0;

    // Feedback turnaround + review rate
    let feedbackOverdue = 0;
    let feedbackPending = 0;
    let feedbackOnTime = 0;
    let feedbackTotal = 0;
    let reviewedCount = 0;
    let submissionCount = 0;

    const now = Date.now();
    for (const s of mine) {
      for (const hw of Object.values(s.homework)) {
        submissionCount++;
        if (!hw.coachFeedback) {
          feedbackPending++;
          const hours = (now - new Date(hw.submittedAt).getTime()) / 3600000;
          if (hours >= FEEDBACK_TURNAROUND_HOURS) feedbackOverdue++;
        } else {
          reviewedCount++;
          feedbackTotal++;
          const hours =
            (new Date(hw.feedbackAt ?? hw.submittedAt).getTime() -
              new Date(hw.submittedAt).getTime()) /
            3600000;
          if (hours <= FEEDBACK_TURNAROUND_HOURS) feedbackOnTime++;
        }
      }
    }
    const feedbackOnTimePct = feedbackTotal
      ? Math.round((feedbackOnTime / feedbackTotal) * 100)
      : 100;
    const reviewRatePct = submissionCount ? Math.round((reviewedCount / submissionCount) * 100) : 0;

    // Average session rating
    const ratings = mine
      .filter((s) => s.feedbackRatings.length)
      .flatMap((s) => s.feedbackRatings.map((f) => f.rating));
    const avgRating = ratings.length
      ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10
      : 0;

    return {
      coach,
      assigned,
      callsShowed: showed,
      callsBooked: booked,
      showRatePct,
      feedbackOverdue,
      feedbackPending,
      feedbackOnTimePct,
      reviewRatePct,
      green: hc.green,
      yellow: hc.yellow,
      red: hc.red,
      avgRating,
    };
  });
}

export interface CoachTeamTotals {
  totalActive: number;
  showRatePct: number;
  feedbackOverdue: number;
  feedbackPending: number;
  feedbackOnTimePct: number;
  reviewRatePct: number;
  green: number;
  yellow: number;
  red: number;
  avgRating: number;
}

export function coachTeamTotalsFromRows(rows: CoachTeamRow[]): CoachTeamTotals {
  const totalActive = rows.reduce((a, r) => a + r.assigned, 0);
  const callsBooked = rows.reduce((a, r) => a + r.callsBooked, 0);
  const callsShowed = rows.reduce((a, r) => a + r.callsShowed, 0);
  const feedbackOverdue = rows.reduce((a, r) => a + r.feedbackOverdue, 0);
  const feedbackPending = rows.reduce((a, r) => a + r.feedbackPending, 0);

  // Re-derive total submissions and reviewed from per-row rates
  let totalSubs = 0;
  let totalReviewed = 0;
  for (const r of rows) {
    const subs =
      r.feedbackPending +
      (r.assigned > 0 ? Math.round((r.reviewRatePct / 100) * r.assigned) : 0) +
      r.feedbackPending;
    totalSubs += r.feedbackPending + Math.max(0, r.assigned - r.feedbackPending);
    totalReviewed += r.assigned > 0 ? Math.round((r.reviewRatePct / 100) * r.assigned) : 0;
  }

  const green = rows.reduce((a, r) => a + r.green, 0);
  const yellow = rows.reduce((a, r) => a + r.yellow, 0);
  const red = rows.reduce((a, r) => a + r.red, 0);

  const allRatings = rows.map((r) => r.avgRating).filter((r) => r > 0);
  const avgRating = allRatings.length
    ? Math.round((allRatings.reduce((a, b) => a + b, 0) / allRatings.length) * 10) / 10
    : 0;

  // feedbackOnTimePct: weighted average
  let totalFeedbackOnTime = 0;
  let totalFeedbackTotal = 0;
  for (const r of rows) {
    const reviewed = r.assigned > 0 ? Math.round((r.reviewRatePct / 100) * r.assigned) : 0;
    totalFeedbackTotal += reviewed;
    totalFeedbackOnTime += Math.round((r.feedbackOnTimePct / 100) * reviewed);
  }

  return {
    totalActive,
    showRatePct: callsBooked ? Math.round((callsShowed / callsBooked) * 100) : 0,
    feedbackOverdue,
    feedbackPending,
    feedbackOnTimePct: totalFeedbackTotal
      ? Math.round((totalFeedbackOnTime / totalFeedbackTotal) * 100)
      : 100,
    reviewRatePct: totalActive ? Math.round((totalReviewed / totalActive) * 100) : 0,
    green,
    yellow,
    red,
    avgRating,
  };
}
