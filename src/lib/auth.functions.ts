// Server function for resolving the signed-in user's role + record ids.
// The demo persona lookup happens here (server-only) so the demo emails and
// ids never ship to the browser bundle.

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { DEMO_PERSONAS, DEMO_EMAILS } from "./demo-personas.server";
import { publicConfig } from "./config";
import type { AuthRole } from "./auth";

export interface ResolvedAuthUser {
  id: string;
  name: string;
  role: AuthRole;
  email: string;
  studentId?: string | undefined;
  staffId?: string | undefined;
  roles?: AuthRole[] | undefined;
}

function mapRole(r: string): AuthRole {
  if (r === "admin") return "leadership";
  if (r === "head_csm" || r === "head_coach" || r === "va") return r as AuthRole;
  return r as AuthRole;
}

export const resolveAuthUserFn = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.string(),
      email: z.string().optional(),
      user_metadata: z.record(z.string(), z.unknown()).optional(),
    }),
  )
  .handler(async ({ data: u }) => {
    const email = u.email ?? "";
    const persona = DEMO_PERSONAS.find((p) => p.email.toLowerCase() === email.toLowerCase());
    let role: AuthRole = persona?.role ?? "student";
    // Authoritative roles from Cloud (RLS lets a user read their own roles).
    // A user may hold multiple roles (e.g. Ahmed is both head_csm and head_coach).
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
    };
    let allRoles: AuthRole[] = persona?.role ? [persona.role] : [];
    try {
      const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", u.id);
      if (roles && roles.length > 0) {
        const mappedRoles = roles
          .map((r) => mapRole(r.role as string))
          .filter((r, i, arr) => arr.indexOf(r) === i); // dedupe
        const best = mappedRoles
          .slice()
          .sort((a, b) => (rolePriority[a] ?? 99) - (rolePriority[b] ?? 99))[0];
        if (best) {
          role = best;
          allRoles = mappedRoles;
        }
      }
    } catch {
      // fall back to persona role
    }

    // Resolve the student/staff record id from the database by user_id.
    let studentId: string | undefined;
    let staffId: string | undefined;
    try {
      const { data: studentRow } = await supabase
        .from("students")
        .select("id")
        .eq("user_id", u.id)
        .maybeSingle();
      if (studentRow) studentId = studentRow.id as string;
    } catch {
      // not a student
    }
    try {
      const { data: staffRow } = await supabase
        .from("staff")
        .select("id")
        .eq("user_id", u.id)
        .maybeSingle();
      if (staffRow) staffId = staffRow.id as string;
    } catch {
      // not staff
    }

    const metaName = u.user_metadata ? (u.user_metadata["name"] as string | undefined) : undefined;
    const fallbackName = email.split("@")[0] ?? "Student";
    return {
      id: u.id,
      name: persona?.name ?? metaName ?? fallbackName,
      email,
      role,
      roles: allRoles.length > 1 ? allRoles : undefined,
      studentId,
      staffId,
    } satisfies ResolvedAuthUser;
  });

/** Block demo/test accounts from signing in when VITE_ENV=production.
 *  Returns an error message if the login should be blocked, or null. */
export const checkLoginAllowedFn = createServerFn({ method: "POST" })
  .validator(z.object({ email: z.string() }))
  .handler(async ({ data }) => {
    if (publicConfig.isStaging) return { blocked: false as const };
    // Production mode — block demo persona emails.
    if (DEMO_EMAILS.has(data.email.trim().toLowerCase())) {
      return {
        blocked: true as const,
        error: "Demo accounts are disabled in production.",
      };
    }
    // Also block any student/staff row flagged is_test.
    try {
      const { data: studentRow } = await supabase
        .from("students")
        .select("is_test")
        .eq("email", data.email.trim().toLowerCase())
        .maybeSingle();
      if (studentRow?.is_test) {
        return {
          blocked: true as const,
          error: "Test accounts are disabled in production.",
        };
      }
    } catch {
      // ignore — table may not be readable; allow the login attempt
    }
    return { blocked: false as const };
  });
