/**
 * Evaluations from Rana's Typeform (Item 3).
 *
 * End-of-month Typeform where students evaluate their coach, CSM, overall
 * program, materials and group coaching calls, with a referral section.
 *
 * For the pilot: CSV import (Rana exports from Typeform and uploads here).
 * A signed-webhook stub is scaffolded for later automation.
 *
 * ACCESS RULES (enforced by RLS on `evaluations`):
 *  - Head Coach: sees coach evaluations for their team only.
 *  - Head of CSMs (Farah + Ahmed): sees CSM evaluations for their team only.
 *  - Operations: sees everything (coach, CSM, program, materials, group calls).
 *  - Coaches, CSMs, and students: see NONE (they never see evaluations of
 *    themselves — the head gives them feedback).
 *
 * Responses are matched to students by email (case-insensitive).
 */

export type EvaluationTarget = "coach" | "csm" | "program" | "materials" | "group_call";

export interface EvaluationResponse {
  id: string;
  /** The student this response belongs to (matched by email). */
  studentId: string | null;
  /** The staff member being evaluated (for coach/csm targets). */
  targetStaffId: string | null;
  /** What was evaluated. */
  target: EvaluationTarget;
  /** 1–5 rating. */
  rating: number;
  /** Free-text comment. */
  comment: string | null;
  /** The student's email (from the Typeform, for matching). */
  studentEmail: string;
  /** The student's name (from the Typeform, for display before matching). */
  studentName: string;
  /** When the Typeform was submitted (ISO). */
  submittedAt: string;
  /** Referral text (if the Typeform collects a referral section). */
  referral: string | null;
}

export const EVALUATION_TARGET_LABELS: Record<EvaluationTarget, string> = {
  coach: "Coach",
  csm: "Customer Success Manager",
  program: "Overall program",
  materials: "Materials",
  group_call: "Group coaching call",
};

/** CSV row shape — what the admin pastes/imports from the Typeform export. */
export interface EvaluationCsvRow {
  email: string;
  name: string;
  coach_rating: string;
  coach_comment: string;
  csm_rating: string;
  csm_comment: string;
  program_rating: string;
  program_comment: string;
  materials_rating: string;
  materials_comment: string;
  group_call_rating: string;
  group_call_comment: string;
  referral: string;
  submitted_at: string;
}

/** Parse a CSV string into typed rows. */
export function parseEvaluationCsv(csv: string): Record<string, string>[] {
  const lines = csv.trim().split(/\r?\n/);
  if (lines.length < 2) return [];
  const headers = (lines[0] ?? "").split(",").map((h) => h.trim());
  const rows: Record<string, string>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = (lines[i] ?? "").split(",");
    const row: Record<string, string> = {};
    for (let j = 0; j < headers.length; j++) {
      row[headers[j] ?? ""] = (cells[j] ?? "").trim();
    }
    rows.push(row);
  }
  return rows;
}

/** Expand one CSV row into per-target EvaluationResponse objects. */
export function expandCsvRow(
  row: Record<string, string>,
  studentId: string | null,
  coachStaffId: string | null,
  csmStaffId: string | null,
): EvaluationResponse[] {
  const out: EvaluationResponse[] = [];
  const submittedAt = row["submitted_at"] || new Date().toISOString();
  const email = (row["email"] || "").trim().toLowerCase();
  const name = row["name"] || "";

  const push = (
    target: EvaluationTarget,
    ratingStr: string | undefined,
    commentStr: string | undefined,
    targetStaffId: string | null,
  ) => {
    const rating = parseInt(ratingStr ?? "", 10);
    if (isNaN(rating) || rating < 1 || rating > 5) return;
    out.push({
      id: `eval-${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${target}`,
      studentId,
      targetStaffId,
      target,
      rating,
      comment: commentStr?.trim() || null,
      studentEmail: email,
      studentName: name,
      submittedAt,
      referral: (row["referral"] || "").trim() || null,
    });
  };

  push("coach", row["coach_rating"], row["coach_comment"], coachStaffId);
  push("csm", row["csm_rating"], row["csm_comment"], csmStaffId);
  push("program", row["program_rating"], row["program_comment"], null);
  push("materials", row["materials_rating"], row["materials_comment"], null);
  push("group_call", row["group_call_rating"], row["group_call_comment"], null);

  return out;
}
