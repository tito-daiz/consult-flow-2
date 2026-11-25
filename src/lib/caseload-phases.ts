/**
 * Caseload by phase (guidebook item 24) — students grouped by program phase.
 *
 * The Khallek Msaytar program is career development (CV, LinkedIn, job
 * applications, interviews, salary negotiation). Phases map to week ranges:
 *
 *   1. Onboarding       — Week 1, not yet onboarded
 *   2. CV and LinkedIn  — Weeks 2–4
 *   3. Applications     — Weeks 5–8
 *   4. Interviews       — Weeks 9–10
 *   5. Final stretch    — Weeks 11–12
 *
 * Paused and exited students are excluded from phase counts (they have their
 * own status display). Additional-support students are grouped separately.
 */

import type { Student } from "./types";
import { isProgramActive, isProgramPaused, isProgramExited } from "./types";

export type CaseloadPhase =
  | "onboarding"
  | "cv_linkedin"
  | "applications"
  | "interviews"
  | "final_stretch"
  | "additional_support";

export const PHASE_LABELS: Record<CaseloadPhase, string> = {
  onboarding: "Onboarding",
  cv_linkedin: "CV and LinkedIn",
  applications: "Applications",
  interviews: "Interviews",
  final_stretch: "Final stretch",
  additional_support: "Additional support",
};

export const PHASE_ORDER: CaseloadPhase[] = [
  "onboarding",
  "cv_linkedin",
  "applications",
  "interviews",
  "final_stretch",
  "additional_support",
];

export function studentPhase(s: Student): CaseloadPhase | null {
  if (isProgramExited(s)) return null;
  if (s.programStatus === "additional_support") return "additional_support";
  if (isProgramPaused(s)) return null;

  const w = s.currentWeek;
  if (w <= 1 && !s.onboarded) return "onboarding";
  if (w <= 4) return "cv_linkedin";
  if (w <= 8) return "applications";
  if (w <= 10) return "interviews";
  return "final_stretch";
}

export interface PhaseGroup {
  phase: CaseloadPhase;
  label: string;
  students: Student[];
  green: number;
  yellow: number;
  red: number;
}

export function caseloadByPhase(students: Student[]): PhaseGroup[] {
  const groups: Record<CaseloadPhase, Student[]> = {
    onboarding: [],
    cv_linkedin: [],
    applications: [],
    interviews: [],
    final_stretch: [],
    additional_support: [],
  };

  for (const s of students) {
    const phase = studentPhase(s);
    if (phase) groups[phase].push(s);
  }

  return PHASE_ORDER.map((phase) => {
    const list = groups[phase];
    return {
      phase,
      label: PHASE_LABELS[phase],
      students: list,
      green: list.filter((s) => s.healthStatus === "Green").length,
      yellow: list.filter((s) => s.healthStatus === "Yellow").length,
      red: list.filter((s) => s.healthStatus === "Red").length,
    };
  }).filter((g) => g.students.length > 0);
}
