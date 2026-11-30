/**
 * Onboarding tracker — the guidebook's operational onboarding standards
 * (section 03).
 *
 * Six steps with strict time windows:
 *   1. Private WhatsApp group created
 *   2. CSM welcome sent (within 5 minutes)
 *   3. Onboarding form completed
 *   4. Onboarding call (within 24 hours of payment)
 *   5. Recap sent (within 1 hour of the call)
 *   6. First coaching session booked
 *
 * Each step shows done / due / late / waiting. "Late" steps surface as
 * CSM Today items so nothing slips through.
 */

import type { Student, OnboardingStepKey } from "./types";

export interface OnboardingStepDef {
  key: OnboardingStepKey;
  label: string;
  /** The standard window in minutes; the step is "late" past this. */
  windowMinutes: number;
  /** Which step's completion is the anchor for this step's window.
   *  "start" = the student's program start date (≈ payment). */
  anchor: OnboardingStepKey | "start";
  /** If true, this step is "waiting" until the anchor step is done. */
  dependsOnAnchor: boolean;
}

export const ONBOARDING_STEPS: OnboardingStepDef[] = [
  {
    key: "account_created",
    label: "Student account created",
    windowMinutes: 60,
    anchor: "start",
    dependsOnAnchor: false,
  },
  {
    key: "csm_welcome",
    label: "CSM welcome in portal chat (within 5 min of account)",
    windowMinutes: 5,
    anchor: "account_created",
    dependsOnAnchor: true,
  },
  {
    key: "form_completed",
    label: "Onboarding form completed",
    windowMinutes: 1440,
    anchor: "account_created",
    dependsOnAnchor: false,
  },
  {
    key: "onboarding_call",
    label: "Onboarding call (within 24h of payment)",
    windowMinutes: 1440,
    anchor: "start",
    dependsOnAnchor: false,
  },
  {
    key: "recap_sent",
    label: "Recap sent (within 1h of call)",
    windowMinutes: 60,
    anchor: "onboarding_call",
    dependsOnAnchor: true,
  },
  {
    key: "first_session_booked",
    label: "First coaching session booked",
    windowMinutes: 1440,
    anchor: "onboarding_call",
    dependsOnAnchor: false,
  },
];

export type OnboardingStepStatus = "done" | "due" | "late" | "waiting";

export interface OnboardingStepState {
  key: OnboardingStepKey;
  label: string;
  status: OnboardingStepStatus;
  doneAt?: string;
  onTime?: boolean;
  /** Minutes until late (for "due" steps). */
  minutesUntilLate?: number;
  /** Minutes past the window (for "late" steps). */
  minutesLate?: number;
}

/**
 * Compute the status of every onboarding step for a student.
 * Pure function — derived from `onboardingSteps` timestamps + `startDate`.
 */
export function computeOnboardingTracker(s: Student): OnboardingStepState[] {
  const steps = s.onboardingSteps ?? {};
  const now = Date.now();
  const startMs = new Date(s.startDate).getTime();

  return ONBOARDING_STEPS.map((def) => {
    const doneAt = steps[def.key];

    // --- Done ---
    if (doneAt) {
      const anchorMs =
        def.anchor === "start"
          ? startMs
          : steps[def.anchor]
            ? new Date(steps[def.anchor] as string).getTime()
            : startMs;
      const elapsedMin = (new Date(doneAt).getTime() - anchorMs) / 60000;
      return {
        key: def.key,
        label: def.label,
        status: "done" as const,
        doneAt,
        onTime: elapsedMin <= def.windowMinutes,
      };
    }

    // --- Waiting on a prior step ---
    if (def.dependsOnAnchor && def.anchor !== "start") {
      const anchorDone = steps[def.anchor as OnboardingStepKey];
      if (!anchorDone) {
        return { key: def.key, label: def.label, status: "waiting" as const };
      }
    }

    // --- Due or late ---
    const anchorMs =
      def.anchor === "start"
        ? startMs
        : steps[def.anchor]
          ? new Date(steps[def.anchor] as string).getTime()
          : null;

    if (anchorMs === null) {
      return { key: def.key, label: def.label, status: "waiting" as const };
    }

    const elapsedMin = (now - anchorMs) / 60000;
    if (elapsedMin > def.windowMinutes) {
      return {
        key: def.key,
        label: def.label,
        status: "late" as const,
        minutesLate: Math.round(elapsedMin - def.windowMinutes),
      };
    }
    return {
      key: def.key,
      label: def.label,
      status: "due" as const,
      minutesUntilLate: Math.round(def.windowMinutes - elapsedMin),
    };
  });
}

/** Whether any onboarding step is late (for the Today queue). */
export function hasLateOnboardingStep(s: Student): boolean {
  return computeOnboardingTracker(s).some((step) => step.status === "late");
}
