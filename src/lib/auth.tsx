import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";

export type AuthRole =
  "student" | "coach" | "head_coach" | "csm" | "head_csm" | "va" | "leadership";

export interface AuthUser {
  id: string;
  name: string;
  role: AuthRole;
  email: string;
  studentId?: string | undefined;
  staffId?: string | undefined;
  /** All roles the user holds (for dual-role users who can switch dashboards). */
  roles?: AuthRole[] | undefined;
}

// Kept as the bridge between a real Cloud login and the demo-data screens:
// the Cloud session is the real auth gate; the email → persona map supplies
// the demo record ids the existing screens read. Removed once screens read
// from Cloud directly.
export const DEMO_PERSONAS: {
  id: string;
  name: string;
  email: string;
  role: AuthRole;
  studentId?: string | undefined;
  staffId?: string | undefined;
  blurb: string;
}[] = [
  {
    id: "stu-1",
    name: "Alex Rivera",
    email: "alex@student.com",
    role: "student",
    studentId: "stu-1",
    blurb: "Student portal — Week 4, on track",
  },
  {
    id: "stu-4",
    name: "Taylor Kim",
    email: "taylor@student.com",
    role: "student",
    studentId: "stu-4",
    blurb: "Student portal — Week 2, at-risk (Red)",
  },
  {
    id: "stu-6",
    name: "Casey Nguyen",
    email: "casey@student.com",
    role: "student",
    studentId: "stu-6",
    blurb: "Student portal — Week 9, on track (Green)",
  },
  {
    id: "coach-1",
    name: "Maya Chen",
    email: "maya@northouse.co",
    role: "coach",
    staffId: "coach-1",
    blurb: "Coach — sees only assigned students",
  },
  {
    id: "csm-1",
    name: "Priya Patel",
    email: "priya@northouse.co",
    role: "csm",
    staffId: "csm-1",
    blurb: "CSM — monitors at-risk students",
  },
  {
    id: "head-csm-1",
    name: "Farah",
    email: "farah@northouse.co",
    role: "head_csm",
    staffId: "head-csm-1",
    blurb: "Head of CSMs — oversees the CSM team",
  },
  {
    id: "head-csm-2",
    name: "Ahmed",
    email: "ahmed@northouse.co",
    role: "head_csm",
    staffId: "head-csm-2",
    blurb: "Head of CSMs (systems & structure)",
  },
  {
    id: "head-coach-1",
    name: "Ahmed",
    email: "ahmed@northouse.co",
    role: "head_coach",
    staffId: "head-coach-1",
    blurb: "Head Coach — oversees the coaching team",
  },
  {
    id: "leadership",
    name: "Rana",
    email: "ops@northouse.co",
    role: "leadership",
    blurb: "Operations — full Command Center",
  },
];

interface AuthCtx {
  user: AuthUser | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<{ error?: string }>;
  signup: (
    name: string,
    email: string,
    password: string,
  ) => Promise<{ error?: string; needsConfirm?: boolean }>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error?: string }>;
  /** Set a new password after a recovery link is clicked. The recovery
   *  session is established by the URL hash/params Cloud appends on click. */
  updatePassword: (password: string) => Promise<{ error?: string }>;
  /** Switch the active role for a dual-role user (e.g. Ahmed: head_csm ↔ head_coach).
   *  Only switches to a role the user actually holds. */
  switchRole: (role: AuthRole) => void;
}

const Ctx = createContext<AuthCtx | null>(null);

function mapRole(r: string): AuthRole {
  if (r === "admin") return "leadership";
  if (r === "head_csm" || r === "head_coach" || r === "va") return r as AuthRole;
  return r as AuthRole;
}

async function resolveUser(u: {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
}): Promise<AuthUser> {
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
  // This replaces the hardcoded persona ids — newly onboarded users
  // (who aren't in DEMO_PERSONAS) get their real DB uuid here.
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
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      if (data.session?.user) {
        void resolveUser(data.session.user).then((u) => {
          if (mounted) {
            setUser(u);
            setReady(true);
          }
        });
      } else {
        setReady(true);
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session) {
        setUser(null);
        return;
      }
      if (event === "SIGNED_IN" || event === "USER_UPDATED" || event === "INITIAL_SESSION") {
        void resolveUser(session.user).then((u) => setUser(u));
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const login: AuthCtx["login"] = async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) return { error: error.message };
    return {};
  };

  const signup: AuthCtx["signup"] = async (name, email, password) => {
    const opts: { emailRedirectTo?: string; data?: object } = { data: { name } };
    if (typeof window !== "undefined") opts.emailRedirectTo = window.location.origin;
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: opts,
    });
    if (error) return { error: error.message };
    // Auto-confirm on: a session is returned and the user is signed in.
    if (!data.session) return { needsConfirm: true };
    return {};
  };

  const logout: AuthCtx["logout"] = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  const resetPassword: AuthCtx["resetPassword"] = async (email) => {
    const opts: { redirectTo?: string } = {};
    if (typeof window !== "undefined") opts.redirectTo = `${window.location.origin}/auth`;
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), opts);
    if (error) return { error: error.message };
    return {};
  };

  const updatePassword: AuthCtx["updatePassword"] = async (password) => {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return { error: error.message };
    return {};
  };

  const switchRole: AuthCtx["switchRole"] = (newRole) => {
    setUser((prev) => {
      if (!prev) return prev;
      // Only allow switching to a role the user actually holds.
      if (!prev.roles?.includes(newRole)) return prev;
      return { ...prev, role: newRole };
    });
  };

  return (
    <Ctx.Provider
      value={{ user, ready, login, signup, logout, resetPassword, updatePassword, switchRole }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
