/**
 * Graduation report builder (guidebook section 06, item 19).
 *
 * A before-and-after summary drafted from verified data:
 *   - the student's starting goal and situation
 *   - coach-confirmed milestones (CV, LinkedIn)
 *   - verified outcome counts (applications, interviews, offers, promotions)
 *   - remaining goals
 *
 * The CSM reviews and edits the draft before the Week 12 call. The guidebook
 * warns against exaggerating results — the draft uses only verified data and
 * clearly labels anything unverified as "not yet verified".
 */

import type { Student, Outcome, MilestoneKey, Milestone } from "./types";
import { MILESTONE_LABELS } from "./types";
import { TOTAL_WEEKS } from "./program-data";

/** The six mandatory CSM call weeks (guidebook section 04). */
const CALL_WEEKS = [0, 2, 4, 7, 10, 12];

/** Build the auto-drafted before/after summary from verified student data. */
export function buildGraduationReport(s: Student): string {
  const lines: string[] = [];
  const firstName = s.name.split(" ")[0] ?? s.name;

  lines.push(`Graduation report — ${s.name}`);
  lines.push(`Program: ${s.program} · ${TOTAL_WEEKS} weeks`);
  lines.push("");

  // ---- BEFORE: starting goal and situation ----
  lines.push("BEFORE — starting point");
  if (s.goal?.trim()) {
    lines.push(`Goal: ${s.goal.trim()}`);
  } else {
    lines.push("Goal: (not recorded)");
  }

  const formAnswers = s.onboardingFormAnswers ?? {};
  const situationKeys = Object.keys(formAnswers).filter(
    (k) =>
      k.toLowerCase().includes("situation") ||
      k.toLowerCase().includes("current") ||
      k.toLowerCase().includes("starting"),
  );
  if (situationKeys.length > 0) {
    for (const k of situationKeys) {
      lines.push(`${formatLabel(k)}: ${formAnswers[k]}`);
    }
  } else if (Object.keys(formAnswers).length > 0) {
    for (const [k, v] of Object.entries(formAnswers)) {
      lines.push(`${formatLabel(k)}: ${v}`);
    }
  }
  lines.push("");

  // ---- Milestones: coach-confirmed ----
  lines.push("MILESTONES — coach-confirmed");
  const milestones: Partial<Record<MilestoneKey, Milestone>> = s.milestones ?? {};
  const confirmedKeys = (Object.keys(milestones) as MilestoneKey[]).filter(
    (k) => milestones[k]?.confirmedAt,
  );
  if (confirmedKeys.length > 0) {
    for (const k of confirmedKeys) {
      const m = milestones[k]!;
      const date = new Date(m.confirmedAt).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
      lines.push(
        `  ✓ ${MILESTONE_LABELS[k] ?? k} — confirmed ${date}${m.note ? ` (${m.note})` : ""}`,
      );
    }
  } else {
    lines.push("  (no milestones confirmed yet)");
  }
  lines.push("");

  // ---- AFTER: verified outcomes ----
  lines.push("AFTER — verified outcomes");
  const outcomes = s.outcomes ?? [];
  const verified = outcomes.filter((o) => o.verification === "verified");
  const unverified = outcomes.filter((o) => o.verification !== "verified");

  const byType = (type: Outcome["type"]) => verified.filter((o) => o.type === type);
  const count = (type: Outcome["type"]) => byType(type).length;

  lines.push(`  Job applications (verified): ${count("application")}`);
  lines.push(`  Interviews (verified): ${count("interview")}`);
  lines.push(`  Job offers (verified): ${count("offer")}`);
  lines.push(`  Promotions / salary increases (verified): ${count("promotion")}`);
  lines.push(`  Recruiter responses (verified): ${count("recruiter_response")}`);

  if (verified.length > 0) {
    lines.push("");
    lines.push("  Verified outcomes detail:");
    for (const o of verified) {
      const date = new Date(o.date).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
      lines.push(
        `    • ${typeLabel(o.type)} — ${o.company} · ${o.role} · ${date} · ${o.stage} · ${o.outcome}`,
      );
    }
  }

  if (unverified.length > 0) {
    lines.push("");
    lines.push(`  Note: ${unverified.length} outcome(s) not yet verified — excluded from counts.`);
  }
  lines.push("");

  // ---- Sessions attended ----
  lines.push("ATTENDANCE");
  const notes = s.sessionNotes ?? [];
  const attended = notes.filter((n) => n.outcome === "Showed").length;
  const total = notes.length;
  lines.push(`  Individual coaching sessions attended: ${attended} / ${total}`);
  lines.push("");

  // ---- CSM calls completed ----
  lines.push("CSM CALLS");
  const calls = s.csmCalls ?? {};
  const callsDone = CALL_WEEKS.filter((w) => calls[w]?.status === "done").length;
  lines.push(`  Mandatory CSM calls completed: ${callsDone} / ${CALL_WEEKS.length}`);
  lines.push("");

  // ---- Remaining goals ----
  lines.push("REMAINING GOALS");
  if (s.goal?.trim()) {
    lines.push(`  ${firstName} should continue working toward: ${s.goal.trim()}`);
  } else {
    lines.push("  (discuss remaining goals during the Week 12 call)");
  }

  lines.push("");
  lines.push(
    "— This report was auto-drafted from verified data. Review and edit before the Week 12 call. Do not exaggerate results.",
  );

  return lines.join("\n");
}

function typeLabel(t: Outcome["type"]): string {
  const labels: Record<Outcome["type"], string> = {
    application: "Application",
    recruiter_response: "Recruiter response",
    interview: "Interview",
    offer: "Offer",
    promotion: "Promotion",
  };
  return labels[t] ?? t;
}

function formatLabel(key: string): string {
  return key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

// ---------- Mutation ----------

/** Save the CSM's edited graduation report (before/after summary). The
 *  review flag marks whether the CSM has approved the draft for the Week
 *  12 call. */
export function mutateSaveGraduationReport(s: Student, text: string, reviewed: boolean): Student {
  const existing = s.graduationReport;
  return {
    ...s,
    graduationReport: {
      draft: existing?.draft ?? "",
      savedText: text,
      savedAt: new Date().toISOString(),
      reviewed,
      reviewedAt: reviewed ? new Date().toISOString() : (existing?.reviewedAt ?? null),
    },
    lastActivityDate: new Date().toISOString(),
  };
}
