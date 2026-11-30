/** Evaluations server functions (Item 3 — Typeform results).
 *
 *  CSV import for the pilot: Rana exports the Typeform responses and pastes
 *  the CSV into the import panel. Responses are matched to students by email
 *  (case-insensitive). A signed-webhook stub is scaffolded for later.
 *
 *  ACCESS (RLS on the `evaluations` table):
 *  - Head Coach: sees coach evaluations for their team only.
 *  - Head of CSMs: sees CSM evaluations for their team only.
 *  - Operations: sees everything.
 *  - Coaches, CSMs, students: see NONE.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  parseEvaluationCsv,
  expandCsvRow,
  type EvaluationResponse,
  type EvaluationTarget,
} from "./evaluations";
import { fetchAllStudents } from "./data.server";
import { fetchStaff } from "./data.server";
import type { Student } from "./types";

/** Read evaluations scoped to the caller's RLS. The table's RLS policies
 *  enforce what each role can see — we don't filter here. */
export const getEvaluationsFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    // Only head_csm, head_coach, and leadership can read evaluations.
    const roles = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);
    const userRoles = (roles.data ?? []).map((r: { role: string }) => r.role);
    const allowed = userRoles.some((r: string) =>
      ["head_csm", "head_coach", "leadership", "admin"].includes(r),
    );
    if (!allowed) return [] as EvaluationResponse[];

    const { data, error } = await context.supabase
      .from("evaluations")
      .select("*")
      .order("submitted_at", { ascending: false });
    if (error) return [] as EvaluationResponse[];
    return (data ?? []) as unknown as EvaluationResponse[];
  });

/** Import evaluations from a CSV string (pilot — Rana exports from Typeform). */
export const importEvaluationsFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ csv: z.string().min(1) }))
  .handler(async ({ context, data }) => {
    // Only leadership/admin can import.
    const roles = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);
    const userRoles = (roles.data ?? []).map((r: { role: string }) => r.role);
    const isAdmin = userRoles.some((r: string) => ["leadership", "admin"].includes(r));
    if (!isAdmin) throw new Error("Only Operations can import evaluations.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const rows = parseEvaluationCsv(data.csv);
    if (rows.length === 0) return { imported: 0, skipped: 0 };

    // Match emails to students + staff (case-insensitive).
    const students = await fetchAllStudents(supabaseAdmin);
    const staff = await fetchStaff(supabaseAdmin);

    const studentByEmail = new Map<string, Student>();
    for (const s of students) {
      studentByEmail.set(s.email.toLowerCase(), s);
    }
    const coachByStudent = new Map<string, string>();
    const csmByStudent = new Map<string, string>();
    for (const s of students) {
      coachByStudent.set(s.id, s.coachId);
      csmByStudent.set(s.id, s.csmId);
    }

    type EvalInsert = {
      comment?: string | null;
      rating: number;
      referral?: string | null;
      student_email: string;
      student_id?: string | null;
      student_name?: string;
      submitted_at?: string;
      target: string;
      target_staff_id?: string | null;
    };
    const toInsert: EvalInsert[] = [];
    let skipped = 0;

    for (const row of rows) {
      const email = (row["email"] || "").trim().toLowerCase();
      if (!email) {
        skipped++;
        continue;
      }
      const student = studentByEmail.get(email);
      const studentId = student?.id ?? null;
      const coachStaffId = studentId ? (coachByStudent.get(studentId) ?? null) : null;
      const csmStaffId = studentId ? (csmByStudent.get(studentId) ?? null) : null;

      const expanded = expandCsvRow(row, studentId, coachStaffId, csmStaffId);
      for (const e of expanded) {
        toInsert.push({
          student_id: e.studentId,
          target_staff_id: e.targetStaffId,
          target: e.target,
          rating: e.rating,
          comment: e.comment,
          student_email: e.studentEmail,
          student_name: e.studentName,
          submitted_at: e.submittedAt,
          referral: e.referral,
        });
      }
    }

    if (toInsert.length === 0) return { imported: 0, skipped };

    const { error } = await supabaseAdmin.from("evaluations").insert(toInsert);
    if (error) throw new Error(`Import failed: ${error.message}`);

    // If any responses have referral text, feed them into the consent & growth
    // referral panel for matching students.
    const referrals = toInsert.filter((r) => r["referral"]);
    for (const r of referrals) {
      const sid = r["student_id"] as string | null;
      if (sid && r["referral"]) {
        // The referral is already stored on the evaluation; the consent panel
        // reads it from there during reconciliation.
      }
    }

    return { imported: toInsert.length, skipped };
  });

export { EVALUATION_TARGET_LABELS } from "./evaluations";
