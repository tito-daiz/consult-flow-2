import type { Student, FeedbackEntry } from "./types";
import { publicConfig } from "./config";

/**
 * Level 3: results-tracking helpers.
 * Replaces the milestones tracker with one or two numbers captured inside
 * the weekly check-in. Trends are shown to the student on Home and to the
 * coach/CSM on the student profile page.
 */

export interface ResultsTrend {
  week: number;
  metric1: number | null;
  metric2: number | null;
}

/** Extract the results-metric trend from a student's weekly check-in ratings. */
export function resultsTrend(s: Student): ResultsTrend[] {
  return s.feedbackRatings
    .filter((f) => f.source === "weekly_checkin" && f.week != null)
    .sort((a, b) => (a.week ?? 0) - (b.week ?? 0))
    .map((f: FeedbackEntry) => ({
      week: f.week ?? 0,
      metric1: f.metric1 ?? null,
      metric2: f.metric2 ?? null,
    }));
}

/** Latest results values (for the Home summary line). */
export function latestResults(s: Student): ResultsTrend | null {
  const trend = resultsTrend(s);
  return trend.length > 0 ? (trend[trend.length - 1] ?? null) : null;
}

/** Build a compact "2 → 5 → 8" trend string for metric 1. */
export function metric1TrendString(s: Student): string | null {
  const trend = resultsTrend(s).filter((t) => t.metric1 != null);
  if (trend.length < 2) return null;
  return trend.map((t) => String(t.metric1)).join(" → ");
}

export const resultsMetric1Label = () => publicConfig.resultsMetric1Label;
export const resultsMetric2Label = () => publicConfig.resultsMetric2Label;
