/**
 * CSM scorecard (audit item A17) and incentive tracking (audit item A18).
 *
 * The scorecard computes a score out of 100 across nine dimensions from the
 * guidebook's CSM responsibilities:
 *   1. Responsiveness — 48-hour follow-up reply tracking
 *   2. Proactivity — recovery plans created for Yellow/Red students
 *   3. Follow-up — twice-weekly follow-ups completed
 *   4. Retention — students still active vs. churned
 *   5. Risk prevention — Red students with interventions
 *   6. Documentation accuracy — session notes completed after calls
 *   7. Onboarding — 5-minute welcome and 24-hour onboarding standards
 *   8. Session coordination — mandatory CSM calls on time
 *   9. Student certification — graduation rate
 *
 * Incentive tracking (A18) counts video testimonials, upsells, and
 * continuations logged by the CSM via the consent & growth panel.
 *
 * All derived from existing student data — no new storage.
 */

import type { Student, Staff } from "./types";
import { isProgramActive, isProgramExited, isProgramPaused } from "./types";
import { studentsByCsm } from "./metrics";
import { computeOnboardingTracker } from "./onboarding-tracker";
import { csmCallSchedule } from "./csm-calls";
import { TOTAL_WEEKS } from "./program-data";
import { daysSince } from "./demo-store";

export interface ScorecardDimension {
  key: string;
  label: string;
  score: number; // 0–100
  weight: number; // sum of weights = 100
  detail: string;
}

export interface CsmScorecard {
  csm: Staff;
  total: number; // 0–100
  dimensions: ScorecardDimension[];
}

const DIMENSION_WEIGHTS = {
  responsiveness: 15,
  proactivity: 12,
  followup: 13,
  retention: 12,
  riskPrevention: 12,
  documentation: 10,
  onboarding: 10,
  sessionCoordination: 9,
  certification: 7,
} as const;

/** Compute the CSM scorecard out of 100. */
export function computeCsmScorecard(csm: Staff, all: Student[]): CsmScorecard {
  const mine = studentsByCsm(all, csm.id);
  const active = mine.filter((s) => isProgramActive(s));
  const count = active.length || 1; // avoid divide-by-zero

  // 1. Responsiveness — % of follow-ups with a reply within 48h
  const allFollowups = mine.flatMap((s) => s.followups ?? []);
  const replied = allFollowups.filter((f) => f.status === "replied").length;
  const sentFollowups = allFollowups.filter((f) => f.status !== "draft").length;
  const responsiveness = sentFollowups ? Math.round((replied / sentFollowups) * 100) : 100;

  // 2. Proactivity — % of Yellow/Red students with a recovery plan
  const atRisk = active.filter((s) => s.healthStatus === "Yellow" || s.healthStatus === "Red");
  const withPlan = atRisk.filter((s) => s.interventions.some((i) => i.cause && i.ownerId));
  const proactivity = atRisk.length ? Math.round((withPlan.length / atRisk.length) * 100) : 100;

  // 3. Follow-up — % of due follow-ups marked sent
  const draftFollowups = allFollowups.filter((f) => f.status === "draft").length;
  const followup = allFollowups.length
    ? Math.round((1 - draftFollowups / allFollowups.length) * 100)
    : 100;

  // 4. Retention — active vs. cancelled/refunded
  const churned = mine.filter((s) => s.programStatus === "cancelled_refunded").length;
  const retention = mine.length ? Math.round(((mine.length - churned) / mine.length) * 100) : 100;

  // 5. Risk prevention — Red students with at least one intervention
  const redStudents = active.filter((s) => s.healthStatus === "Red");
  const redWithIntervention = redStudents.filter((s) => s.interventions.length > 0).length;
  const riskPrevention = redStudents.length
    ? Math.round((redWithIntervention / redStudents.length) * 100)
    : 100;

  // 6. Documentation — % of completed CSM calls with notes
  const calls = mine.flatMap((s) => csmCallSchedule(s));
  const doneCalls = calls.filter((c) => c.status === "done");
  const callsWithNotes = mine.flatMap((s) =>
    Object.values(s.csmCalls ?? {}).filter((c) => c.status === "done" && c.notes),
  );
  const documentation = doneCalls.length
    ? Math.round((callsWithNotes.length / doneCalls.length) * 100)
    : 100;

  // 7. Onboarding — 5-min welcome and 24-hour onboarding call standards
  const onboardingTrackers = mine.map((s) => computeOnboardingTracker(s));
  const onboardingSteps = onboardingTrackers.flat();
  const onboardingDone = onboardingSteps.filter((s) => s.status === "done").length;
  const onboarding = onboardingSteps.length
    ? Math.round((onboardingDone / onboardingSteps.length) * 100)
    : 100;

  // 8. Session coordination — mandatory CSM calls on time
  const lateCalls = calls.filter((c) => c.status === "late").length;
  const sessionCoordination = calls.length ? Math.round((1 - lateCalls / calls.length) * 100) : 100;

  // 9. Certification — graduation rate
  const graduated = mine.filter((s) => s.programStatus === "graduated").length;
  const certification = mine.length ? Math.round((graduated / mine.length) * 100) : 0;

  const dimensions: ScorecardDimension[] = [
    {
      key: "responsiveness",
      label: "Responsiveness",
      score: responsiveness,
      weight: DIMENSION_WEIGHTS.responsiveness,
      detail: `${replied}/${sentFollowups} follow-ups replied`,
    },
    {
      key: "proactivity",
      label: "Proactivity",
      score: proactivity,
      weight: DIMENSION_WEIGHTS.proactivity,
      detail: `${withPlan.length}/${atRisk.length} at-risk with recovery plan`,
    },
    {
      key: "followup",
      label: "Follow-up",
      score: followup,
      weight: DIMENSION_WEIGHTS.followup,
      detail: `${draftFollowups} follow-ups still in draft`,
    },
    {
      key: "retention",
      label: "Retention",
      score: retention,
      weight: DIMENSION_WEIGHTS.retention,
      detail: `${churned} cancelled/refunded`,
    },
    {
      key: "riskPrevention",
      label: "Risk prevention",
      score: riskPrevention,
      weight: DIMENSION_WEIGHTS.riskPrevention,
      detail: `${redWithIntervention}/${redStudents.length} Red with intervention`,
    },
    {
      key: "documentation",
      label: "Documentation accuracy",
      score: documentation,
      weight: DIMENSION_WEIGHTS.documentation,
      detail: `${callsWithNotes.length}/${doneCalls.length} calls with notes`,
    },
    {
      key: "onboarding",
      label: "Onboarding",
      score: onboarding,
      weight: DIMENSION_WEIGHTS.onboarding,
      detail: `${onboardingDone}/${onboardingSteps.length} steps done`,
    },
    {
      key: "sessionCoordination",
      label: "Session coordination",
      score: sessionCoordination,
      weight: DIMENSION_WEIGHTS.sessionCoordination,
      detail: `${lateCalls} late calls`,
    },
    {
      key: "certification",
      label: "Student certification",
      score: certification,
      weight: DIMENSION_WEIGHTS.certification,
      detail: `${graduated} graduated`,
    },
  ];

  const total = Math.round(dimensions.reduce((sum, d) => sum + (d.score * d.weight) / 100, 0));

  return { csm, total, dimensions };
}

/** Incentive tracking per CSM (audit item A18).
 *  Counts video testimonials, upsells, and continuations logged via the
 *  consent & growth panel. */
export interface CsmIncentives {
  csm: Staff;
  testimonials: number;
  upsells: number;
  continuations: number;
  total: number;
}

export function computeCsmIncentives(csm: Staff, all: Student[]): CsmIncentives {
  const mine = studentsByCsm(all, csm.id);
  let testimonials = 0;
  let upsells = 0;
  let continuations = 0;

  for (const s of mine) {
    const cg = s.consentGrowth;
    if (!cg) continue;
    testimonials += cg.consents.filter(
      (c) => c.type === "testimonial" && c.status === "granted",
    ).length;
    upsells += cg.growthSignals.filter((g) => g.type === "upsell" && !g.blocked).length;
    continuations += cg.growthSignals.filter((g) => g.type === "continuation" && !g.blocked).length;
  }

  return {
    csm,
    testimonials,
    upsells,
    continuations,
    total: testimonials + upsells + continuations,
  };
}
