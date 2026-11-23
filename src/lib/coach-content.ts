import type { CoachWeekContent } from "./types";

/**
 * Seed coach materials, one per week. Mirrors program-data.ts 1:1 —
 * in production this ships as the `coach` section of each week's JSON record.
 * The content editor's published overrides take precedence at runtime
 * (see getCoachWeekContent in store consumers).
 */
const RAW: (Omit<CoachWeekContent, "week"> | undefined)[] = [
  undefined,
  undefined,
  undefined,
  undefined,
  undefined,
  undefined,
  undefined,
  undefined,
  undefined,
  undefined,
  undefined,
  undefined,
];

// Fill a few demo weeks so the workspace isn't empty on first look.
RAW[0] = {
  slidesUrl: "https://docs.google.com/presentation/d/demo-vision-slides",
  teachingNotes:
    "Run the vision exercise live on the call. Push students from vague wishes to a specific, measurable outcome. Good answers name a number and a date.",
  answerKey:
    "Exemplar: 'By June 12, I have accepted a senior marketing role at a B2B SaaS company with a salary of at least $95k.' Specific role, industry, number, date.",
  coachMaterials: [{ label: "Vision exercise facilitation guide", url: "#" }],
};
RAW[3] = {
  slidesUrl: "https://docs.google.com/presentation/d/demo-leads-slides",
  teachingNotes:
    "Most students want to pick two channels. Hold the line: one channel, five daily actions. A channel without a daily action is a wish.",
  answerKey:
    "Strong submissions name ONE channel, five concrete daily actions with volume estimates, and a leading indicator they'll track weekly.",
};
RAW[5] = {
  teachingNotes:
    "Midpoint calls run long. Book 45 minutes. Review the audit together; agree on exactly one change for the second half.",
};

export const COACH_WEEK_CONTENT: CoachWeekContent[] = RAW.map((c, i) => ({
  week: i + 1,
  ...(c ?? {}),
}));

/** Seed getter — published overrides are applied by consumers via the store. */
export function getCoachWeekContentSeed(week: number): CoachWeekContent {
  return COACH_WEEK_CONTENT[week - 1] ?? { week };
}

export function hasCoachContent(c: CoachWeekContent | undefined): boolean {
  if (!c) return false;
  return Boolean(
    c.slidesUrl || c.teachingNotes || c.answerKey || (c.coachMaterials && c.coachMaterials.length),
  );
}
