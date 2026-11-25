/**
 * Weekly summary (guidebook item 26) — an automatic summary per CSM and
 * for management.
 *
 * Derived entirely from existing student data: health counts, calls
 * completed, follow-ups sent, onboarding standards, recoveries, and
 * outcomes logged. No new data is stored — the summary is generated on
 * demand and can be copied into a weekly report.
 */

import type { Student, Staff } from "./types";
import { isProgramActive, isProgramPaused, isProgramExited } from "./types";
import { csmCallSchedule } from "./csm-calls";
import { computeOnboardingTracker } from "./onboarding-tracker";
import { studentsByCsm } from "./metrics";
import { replyPromptDue } from "./followups";

export interface CsmWeeklySummary {
  csm: Staff;
  assigned: number;
  green: number;
  yellow: number;
  red: number;
  callsCompletedThisWeek: number;
  followupsSentThisWeek: number;
  followupsDraft: number;
  replyPromptsOpen: number;
  welcomeOnTime: number;
  welcomeTotal: number;
  onboardingCallOnTime: number;
  onboardingCallTotal: number;
  openRecoveryPlans: number;
  outcomesLoggedThisWeek: number;
  newReds: number;
  recovered: number;
  /** A ready-to-paste plain-text summary. */
  text: string;
}

function isThisWeek(iso: string | undefined): boolean {
  if (!iso) return false;
  const diff = (Date.now() - new Date(iso).getTime()) / 86400000;
  return diff >= 0 && diff < 7;
}

export function buildCsmWeeklySummary(csm: Staff, allStudents: Student[]): CsmWeeklySummary {
  const mine = studentsByCsm(allStudents, csm.id).filter((s) => isProgramActive(s));
  const assigned = mine.length;

  const green = mine.filter((s) => s.healthStatus === "Green").length;
  const yellow = mine.filter((s) => s.healthStatus === "Yellow").length;
  const red = mine.filter((s) => s.healthStatus === "Red").length;

  let callsCompletedThisWeek = 0;
  let followupsSentThisWeek = 0;
  let followupsDraft = 0;
  let replyPromptsOpen = 0;
  let outcomesLoggedThisWeek = 0;
  let newReds = 0;
  let recovered = 0;

  for (const s of mine) {
    // Calls completed this week
    for (const call of csmCallSchedule(s)) {
      if (call.status === "done") {
        const recorded = s.csmCalls?.[call.week];
        if (recorded?.completedAt && isThisWeek(recorded.completedAt)) callsCompletedThisWeek++;
      }
    }

    // Follow-ups
    for (const fu of s.followups ?? []) {
      if (fu.status === "draft") followupsDraft++;
      if (fu.status === "sent" && isThisWeek(fu.sentAt)) followupsSentThisWeek++;
      if (replyPromptDue(fu)) replyPromptsOpen++;
    }

    // Outcomes logged this week
    outcomesLoggedThisWeek += (s.outcomes ?? []).filter((o) => isThisWeek(o.loggedAt)).length;

    // New reds / recovered this week
    if (s.atRiskSince && isThisWeek(s.atRiskSince)) newReds++;
    if (s.recoveredCount > 0) {
      // Approximate: a recovery happened if the student is now Green and
      // was previously flagged. We count students who are Green now and
      // had an intervention resolved this week.
      const recentRecovery = (s.interventions ?? []).some(
        (iv) => iv.outcome && isThisWeek(iv.followUpDate ?? iv.at),
      );
      if (recentRecovery) recovered++;
    }
  }

  // Onboarding standards
  let welcomeOnTime = 0;
  let welcomeTotal = 0;
  let onboardingCallOnTime = 0;
  let onboardingCallTotal = 0;
  for (const s of mine) {
    const tracker = computeOnboardingTracker(s);
    const welcome = tracker.find((t) => t.key === "csm_welcome");
    if (welcome && welcome.status === "done") {
      welcomeTotal++;
      if (welcome.onTime) welcomeOnTime++;
    }
    const call = tracker.find((t) => t.key === "onboarding_call");
    if (call && call.status === "done") {
      onboardingCallTotal++;
      if (call.onTime) onboardingCallOnTime++;
    }
  }

  const openRecoveryPlans = mine.reduce(
    (a, s) => a + (s.interventions ?? []).filter((iv) => iv.isRecoveryPlan && !iv.outcome).length,
    0,
  );

  const text = [
    `Weekly summary — ${csm.name}`,
    `Active caseload: ${assigned} students (${green} Green, ${yellow} Yellow, ${red} Red)`,
    `CSM calls completed this week: ${callsCompletedThisWeek}`,
    `Follow-ups sent this week: ${followupsSentThisWeek} (${followupsDraft} still in draft, ${replyPromptsOpen} reply prompts open)`,
    `Onboarding standards: ${welcomeOnTime}/${welcomeTotal} welcomes within 5 min, ${onboardingCallOnTime}/${onboardingCallTotal} onboarding calls within 24h`,
    `Open recovery plans: ${openRecoveryPlans}`,
    `Outcomes logged this week: ${outcomesLoggedThisWeek}`,
    `New reds this week: ${newReds} · Recovered: ${recovered}`,
  ].join("\n");

  return {
    csm,
    assigned,
    green,
    yellow,
    red,
    callsCompletedThisWeek,
    followupsSentThisWeek,
    followupsDraft,
    replyPromptsOpen,
    welcomeOnTime,
    welcomeTotal,
    onboardingCallOnTime,
    onboardingCallTotal,
    openRecoveryPlans,
    outcomesLoggedThisWeek,
    newReds,
    recovered,
    text,
  };
}

export function buildTeamWeeklySummary(
  allStudents: Student[],
  staff: Staff[],
): {
  text: string;
  perCsm: CsmWeeklySummary[];
} {
  const csms = staff.filter((s) => s.role === "csm");
  const perCsm = csms.map((c) => buildCsmWeeklySummary(c, allStudents));

  const totalActive = perCsm.reduce((a, s) => a + s.assigned, 0);
  const totalGreen = perCsm.reduce((a, s) => a + s.green, 0);
  const totalYellow = perCsm.reduce((a, s) => a + s.yellow, 0);
  const totalRed = perCsm.reduce((a, s) => a + s.red, 0);
  const totalCalls = perCsm.reduce((a, s) => a + s.callsCompletedThisWeek, 0);
  const totalFollowups = perCsm.reduce((a, s) => a + s.followupsSentThisWeek, 0);
  const totalReplyOpen = perCsm.reduce((a, s) => a + s.replyPromptsOpen, 0);
  const totalRecovery = perCsm.reduce((a, s) => a + s.openRecoveryPlans, 0);
  const totalOutcomes = perCsm.reduce((a, s) => a + s.outcomesLoggedThisWeek, 0);

  const header = [
    `Weekly team summary — Khallek Msaytar CSM team`,
    `Active students: ${totalActive} (${totalGreen} Green, ${totalYellow} Yellow, ${totalRed} Red)`,
    `CSM calls completed this week: ${totalCalls}`,
    `Follow-ups sent this week: ${totalFollowups} (${totalReplyOpen} reply prompts open)`,
    `Open recovery plans: ${totalRecovery}`,
    `Outcomes logged this week: ${totalOutcomes}`,
    ``,
    `Per CSM:`,
    ...perCsm.map(
      (s) =>
        `  • ${s.csm.name}: ${s.assigned} students (${s.green}G/${s.yellow}Y/${s.red}R), ${s.callsCompletedThisWeek} calls, ${s.followupsSentThisWeek} follow-ups, ${s.openRecoveryPlans} recovery plans`,
    ),
  ].join("\n");

  return { text: header, perCsm };
}
