// Server-only roster fetchers with the is_test (demo) filter applied.
//
// In production (publicConfig.isStaging === false) test/demo students
// (is_test = true) are excluded from every roster and the all-students
// view, so demo accounts seeded during the pilot never pollute real
// production data. In staging/preview they remain visible for testing.
//
// This is a focused companion to data.server.ts: it owns the roster
// queries + the isTest mapping, leaving data.server.ts to own single-
// student assembly and writes.

import { publicConfig } from "./config";
import type { Student } from "./types";
import { fetchStudent } from "./data.server";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SupaClient = any;

interface IdRow {
  id: string;
  is_test: boolean | null;
}

/** Fetch the full roster for a coach, excluding demo students in production. */
export async function fetchRosterForCoach(
  supa: SupaClient,
  coachStaffId: string,
): Promise<Student[]> {
  let q = supa.from("students").select("id,is_test").eq("coach_id", coachStaffId);
  if (!publicConfig.isStaging) q = q.neq("is_test", true);
  const { data, error } = await q;
  if (error || !data) return [];
  return assembleRoster(supa, data as IdRow[]);
}

/** Fetch the full roster for a CSM, excluding demo students in production. */
export async function fetchRosterForCsm(supa: SupaClient, csmStaffId: string): Promise<Student[]> {
  let q = supa.from("students").select("id,is_test").eq("csm_id", csmStaffId);
  if (!publicConfig.isStaging) q = q.neq("is_test", true);
  const { data, error } = await q;
  if (error || !data) return [];
  return assembleRoster(supa, data as IdRow[]);
}

/** Fetch every student (admin/leadership), excluding demo students in production. */
export async function fetchAllRosterStudents(supa: SupaClient): Promise<Student[]> {
  let q = supa.from("students").select("id,is_test");
  if (!publicConfig.isStaging) q = q.neq("is_test", true);
  const { data, error } = await q;
  if (error || !data) return [];
  return assembleRoster(supa, data as IdRow[]);
}

/** Assemble full Student records for a list of id/is_test rows, attaching
 *  the isTest flag so the UI can show a demo badge when needed. */
async function assembleRoster(supa: SupaClient, rows: IdRow[]): Promise<Student[]> {
  const students = await Promise.all(rows.map((r) => fetchStudent(supa, r.id)));
  return students.filter(Boolean).map((s, i) => {
    const student = s as Student;
    const flag = rows[i]?.is_test ?? false;
    return flag ? { ...student, isTest: true } : student;
  });
}
