/**
 * Offboarding checklist (guidebook item 21).
 *
 * The graduation checklist inside the profile, ending with a final status
 * (graduated / graduated with additional support / unresolved and
 * escalated), the next owner, and a final follow-up date.
 *
 * CSMs and leadership tick off the steps. All facts derive from existing
 * student fields — the checklist is stored as a JSONB column.
 */

import type { Student } from "./types";

/** The final outcome once the offboarding checklist is complete. */
export type OffboardingFinalStatus =
  "graduated" | "graduated_with_support" | "unresolved_escalated";

export const OFFBOARDING_FINAL_STATUS_LABELS: Record<OffboardingFinalStatus, string> = {
  graduated: "Graduated",
  graduated_with_support: "Graduated with additional support",
  unresolved_escalated: "Unresolved and escalated",
};

export type OffboardingStepKey =
  | "graduation_call_completed"
  | "graduation_report_finalized"
  | "testimonial_requested"
  | "linkedin_feature_requested"
  | "graduates_form_sent"
  | "referrals_requested"
  | "community_access_confirmed"
  | "private_group_closed"
  | "final_followup_scheduled";

export const OFFBOARDING_STEP_LABELS: Record<OffboardingStepKey, string> = {
  graduation_call_completed: "Week 12 graduation call completed",
  graduation_report_finalized: "Graduation report finalized",
  testimonial_requested: "Testimonial requested",
  linkedin_feature_requested: "LinkedIn feature requested",
  graduates_form_sent: "Graduates form sent",
  referrals_requested: "Referrals requested",
  community_access_confirmed: "Community access confirmed",
  private_group_closed: "Private WhatsApp group closed",
  final_followup_scheduled: "Final follow-up scheduled",
};

export const OFFBOARDING_STEP_ORDER: OffboardingStepKey[] = [
  "graduation_call_completed",
  "graduation_report_finalized",
  "testimonial_requested",
  "linkedin_feature_requested",
  "graduates_form_sent",
  "referrals_requested",
  "community_access_confirmed",
  "private_group_closed",
  "final_followup_scheduled",
];

export interface OffboardingChecklist {
  /** Steps completed, keyed by step, value = ISO when completed. */
  steps: Partial<Record<OffboardingStepKey, string>>;
  /** The final outcome status once the checklist is complete. */
  finalStatus?: OffboardingFinalStatus | undefined;
  /** The staff id of the next owner (who handles post-graduation). */
  nextOwner?: string | undefined;
  /** The date of the final follow-up (ISO). */
  finalFollowupDate?: string | undefined;
  /** When the checklist was started (ISO). */
  startedAt?: string | undefined;
  /** When the checklist was completed (ISO), if all steps done. */
  completedAt?: string | undefined;
}

// ---------- Mutations ----------

/** Start the offboarding checklist for a student (Week 12+ or after exit). */
export function mutateStartOffboarding(s: Student): Student {
  if (s.offboardingChecklist) return s;
  return {
    ...s,
    offboardingChecklist: {
      steps: {},
      startedAt: new Date().toISOString(),
    },
    lastActivityDate: new Date().toISOString(),
  };
}

/** Toggle a single offboarding step (mark done / undo). */
export function mutateToggleOffboardingStep(s: Student, step: OffboardingStepKey): Student {
  const cl = s.offboardingChecklist;
  if (!cl) return s;
  const now = new Date().toISOString();
  const steps = { ...cl.steps };
  if (steps[step]) {
    delete steps[step];
  } else {
    steps[step] = now;
  }
  const allDone = OFFBOARDING_STEP_ORDER.every((k) => steps[k]) && !!cl.finalStatus;
  return {
    ...s,
    offboardingChecklist: {
      ...cl,
      steps,
      completedAt: allDone ? now : cl.completedAt,
    },
    lastActivityDate: now,
  };
}

/** Set the final status (graduated / with support / unresolved). */
export function mutateSetOffboardingFinalStatus(
  s: Student,
  finalStatus: OffboardingFinalStatus,
): Student {
  const cl = s.offboardingChecklist;
  if (!cl) return s;
  const now = new Date().toISOString();
  const allDone = OFFBOARDING_STEP_ORDER.every((k) => cl.steps[k]);
  return {
    ...s,
    offboardingChecklist: {
      ...cl,
      finalStatus,
      completedAt: allDone ? now : cl.completedAt,
    },
    lastActivityDate: now,
  };
}

/** Set the next owner and final follow-up date. */
export function mutateSetOffboardingMeta(
  s: Student,
  nextOwner: string,
  finalFollowupDate: string,
): Student {
  const cl = s.offboardingChecklist;
  if (!cl) return s;
  return {
    ...s,
    offboardingChecklist: {
      ...cl,
      nextOwner,
      finalFollowupDate,
    },
    lastActivityDate: new Date().toISOString(),
  };
}
