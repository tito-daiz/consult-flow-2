// Server function for resolving the signed-in user's role + record ids.
// SECURITY: takes NO input from the client. The verified Supabase session
// (requireSupabaseAuth middleware) supplies the user id; the role, student
// id, and staff id are all loaded from the database — never trusted from
// the request body.

import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { AuthRole } from "./auth";

export interface ResolvedAuthUser {
  id: string;
  name: string;
  role: AuthRole;
  email: string;
  studentId?: string | undefined;
  staffId?: string | undefined;
  /** All roles the user holds (for dual-role users who can switch dashboards). */
  roles?: AuthRole[] | undefined;
  /** Set when the account is blocked from accessing the app (e.g. a test
   *  student in production). The portal shows this message instead of data. */
  blocked?: string | undefined;
}

function mapRole(r: string): AuthRole {
  if (r === "admin") return "leadership";
  if (
    r === "head_csm" ||
    r === "head_coach" ||
    r === "va" ||
    r === "csm" ||
    r === "coach" ||
    r === "student" ||
    r === "leadership"
  )
    return r as AuthRole;
  // Unknown / no row in user_roles: never default to student. Returns a
  // sentinel that the auth redirect treats as "pending" → account-pending
  // screen. Only onboarding/invite creates students.
  return "pending" as AuthRole;
}

// Priority: leadership > head_csm > head_coach > csm > coach > va > student.
const rolePriority: Record<string, number> = {
  admin: 0,
  leadership: 1,
  head_csm: 2,
  head_coach: 3,
  csm: 4,
  coach: 5,
  va: 6,
  student: 7,
  pending: 8,
};

/** Resolve the signed-in user's role + record ids from the verified session.
 *  Takes NO input — the user id comes from the Supabase JWT via
 *  requireSupabaseAuth. The client must never supply id, email, or role. */
export const resolveAuthUserFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const userId = context.userId;
    // Use the session-scoped client (RLS-enforced as the caller) — NOT the
    // browser client, which has no auth context on the server and would be
    // blocked by RLS from reading user_roles/staff/students.
    const db = context.supabase;

    // Load all roles for this user from user_roles (RLS lets a user read their
    // own roles).
    // No row in user_roles → pending (never default to student). Students
    // are created only by onboarding/invite, which inserts user_roles.
    let role: AuthRole = "pending";
    let allRoles: AuthRole[] = [];
    try {
      const { data: roles } = await db.from("user_roles").select("role").eq("user_id", userId);
      if (roles && roles.length > 0) {
        const mapped = roles
          .map((r) => mapRole(r.role as string))
          .filter((r, i, arr) => arr.indexOf(r) === i); // dedupe
        const best = mapped
          .slice()
          .sort((a, b) => (rolePriority[a] ?? 99) - (rolePriority[b] ?? 99))[0];
        if (best) {
          role = best;
          allRoles = mapped;
        }
      }
    } catch {
      // fall back to pending
    }

    // Resolve the student record id from the database by user_id.
    let studentId: string | undefined;
    let studentEmail = "";
    let studentName = "Student";
    let studentIsTest = false;
    try {
      const { data: studentRow } = await db
        .from("students")
        .select("id, email, name, is_test")
        .eq("user_id", userId)
        .maybeSingle();
      if (studentRow) {
        studentId = studentRow.id as string;
        studentEmail = (studentRow.email as string) ?? "";
        studentName = (studentRow.name as string) ?? "Student";
        studentIsTest = Boolean(studentRow.is_test);
      }
    } catch {
      // not a student
    }

    // Resolve the staff record id from the database by user_id.
    let staffId: string | undefined;
    let staffName = "";
    let staffEmail = "";
    try {
      const { data: staffRow } = await db
        .from("staff")
        .select("id, email, name")
        .eq("user_id", userId)
        .maybeSingle();
      if (staffRow) {
        staffId = staffRow.id as string;
        staffEmail = (staffRow.email as string) ?? "";
        staffName = (staffRow.name as string) ?? "";
      }
    } catch {
      // not staff
    }

    const email = (staffEmail || studentEmail || context.claims?.email) ?? "";
    const name = staffName || studentName || email.split("@")[0] || "User";

    // PRODUCTION GUARD: when the app is in production mode, block any account
    // linked to an is_test student. Staging is unaffected. The block is
    // enforced server-side here (the verified session), not in the browser.
    const isProduction =
      (import.meta.env as Record<string, string | undefined>)["VITE_ENV"] === "production";
    if (isProduction && studentIsTest) {
      return {
        id: userId,
        name,
        email,
        role: "pending" as AuthRole,
        studentId,
        staffId,
        blocked:
          "This is a test account and cannot be used in the live program. " +
          "If you believe this is a mistake, contact your program team.",
      } satisfies ResolvedAuthUser;
    }

    return {
      id: userId,
      name,
      email,
      role,
      roles: allRoles.length > 1 ? allRoles : undefined,
      studentId,
      staffId,
    } satisfies ResolvedAuthUser;
  });
