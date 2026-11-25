/**
 * Head of CSMs dashboard (guidebook item 25) — team-wide oversight metrics.
 *
 * Across the whole CSM team, tracks the guidebook's operational standards:
 *   - Mandatory calls on time (the six CSM calls)
 *   - Follow-ups completed per week
 *   - The 5-minute welcome and 24-hour onboarding standards
 *   - Open recovery plans
 *   - Pending approvals and escalations
 *
 * All derived from existing student data — no new tables.
 */

import type { Student, Staff } from "./types";
import { isProgramActive, isProgramPaused } from "./types";
import { csmCallSchedule } from "./csm-calls";
import { computeOnboardingTracker } from "./onboarding-tracker";
import { studentsByCsm } from "./metrics";
import { replyPromptDue } from "./followups";

export interface CsmTeamRow {
  csm: Staff;
  assigned: number;
  /** Six CSM calls completed on time (out of those that were due). */
  callsOnTime: number;
  callsDue: number;
  /** Follow-ups sent this week (draft → sent). */
  followupsSentThisWeek: number;
  /** Follow-ups still in draft (not yet sent). */
  followupsDraft: number;
  /** Unanswered 48-hour reply prompts. */
  replyPromptsOpen: number;
  /** Students whose CSM welcome was sent within 5 minutes. */
  welcomeOnTime: number;
  welcomeTotal: number;
  /** Students whose onboarding call happened within 24h of payment. */
  onboardingCallOnTime: number;
  onboardingCallTotal: number;
  /** Open recovery plans (isRecoveryPlan, no outcome). */
  openRecoveryPlans: number;
  /** Pending management approvals. */
  pendingApprovals: number;
  /** Pending payment escalations. */
  pendingEscalations: number;
}

function isThisWeek(iso: string | undefined): boolean {
  if (!iso) return false;
  const diff = (Date.now() - new Date(iso).getTime()) / 86400000;
  return diff >= 0 && diff < 7;
}

export function buildCsmTeamRows(allStudents: Student[], staff: Staff[]): CsmTeamRow[] {
  const csms = staff.filter((s) => s.role === "csm");
  return csms.map((csm) => {
    const mine = studentsByCsm(allStudents, csm.id).filter((s) => isProgramActive(s));
    const assigned = mine.length;

    // Six CSM calls — on time vs due
    let callsOnTime = 0;
    let callsDue = 0;
    for (const s of mine) {
      for (const call of csmCallSchedule(s)) {
        if (call.status === "done") {
          callsDue++;
          const recorded = s.csmCalls?.[call.week];
          if (recorded?.onTime) callsOnTime++;
        } else if (call.status === "due" || call.status === "late" || call.status === "booked") {
          callsDue++;
        }
      }
    }

    // Follow-ups
    let followupsSentThisWeek = 0;
    let followupsDraft = 0;
    let replyPromptsOpen = 0;
    for (const s of mine) {
      for (const fu of s.followups ?? []) {
        if (fu.status === "draft") followupsDraft++;
        if (fu.status === "sent" && isThisWeek(fu.sentAt)) followupsSentThisWeek++;
        if (replyPromptDue(fu)) replyPromptsOpen++;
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

    // Recovery plans
    const openRecoveryPlans = mine.reduce(
      (a, s) => a + (s.interventions ?? []).filter((iv) => iv.isRecoveryPlan && !iv.outcome).length,
      0,
    );

    // Pending approvals & escalations
    const pendingApprovals = mine.reduce(
      (a, s) => a + (s.approvals ?? []).filter((ap) => ap.status === "pending").length,
      0,
    );
    const pendingEscalations = mine.filter((s) => s.paymentEscalation?.status === "pending").length;

    return {
      csm,
      assigned,
      callsOnTime,
      callsDue,
      followupsSentThisWeek,
      followupsDraft,
      replyPromptsOpen,
      welcomeOnTime,
      welcomeTotal,
      onboardingCallOnTime,
      onboardingCallTotal,
      openRecoveryPlans,
      pendingApprovals,
      pendingEscalations,
    };
  });
}

/** Team-wide totals for the dashboard header. */
export interface CsmTeamTotals {
  totalActive: number;
  callsOnTimePct: number;
  followupsSentThisWeek: number;
  replyPromptsOpen: number;
  welcomeOnTimePct: number;
  onboardingCallOnTimePct: number;
  openRecoveryPlans: number;
  pendingApprovals: number;
  pendingEscalations: number;
}

export function csmTeamTotals(rows: CsmTeamRow[]): CsmTeamTotals {
  const callsDue = rows.reduce((a, r) => a + r.callsDue, 0);
  const callsOnTime = rows.reduce((a, r) => a + r.callsOnTime, 0);
  const welcomeTotal = rows.reduce((a, r) => a + r.welcomeTotal, 0);
  const welcomeOnTime = rows.reduce((a, r) => a + r.welcomeOnTime, 0);
  const callTotal = rows.reduce((a, r) => a + r.onboardingCallTotal, 0);
  const callOnTime = rows.reduce((a, r) => a + r.onboardingCallOnTime, 0);

  return {
    totalActive: rows.reduce((a, r) => a + r.assigned, 0),
    callsOnTimePct: callsDue ? Math.round((callsOnTime / callsDue) * 100) : 0,
    followupsSentThisWeek: rows.reduce((a, r) => a + r.followupsSentThisWeek, 0),
    replyPromptsOpen: rows.reduce((a, r) => a + r.replyPromptsOpen, 0),
    welcomeOnTimePct: welcomeTotal ? Math.round((welcomeOnTime / welcomeTotal) * 100) : 0,
    onboardingCallOnTimePct: callTotal ? Math.round((callOnTime / callTotal) * 100) : 0,
    openRecoveryPlans: rows.reduce((a, r) => a + r.openRecoveryPlans, 0),
    pendingApprovals: rows.reduce((a, r) => a + r.pendingApprovals, 0),
    pendingEscalations: rows.reduce((a, r) => a + r.pendingEscalations, 0),
  };
}
