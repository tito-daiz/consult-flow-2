import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { resolveAuthUserFn } from "./auth.functions";

export type AuthRole =
  "student" | "coach" | "head_coach" | "csm" | "head_csm" | "va" | "leadership" | "pending";

export interface AuthUser {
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

interface AuthCtx {
  user: AuthUser | null;
  ready: boolean;
  /** True when the user arrived via a password-recovery link and hasn't set
   *  a new password yet. Set by the PASSWORD_RECOVERY auth event (reliable
   *  even after Cloud clears the URL hash). The auth page uses this to keep
   *  the user on the set-password card instead of redirecting to the portal. */
  recoveryMode: boolean;
  /** Clear recovery mode after the user has set a new password, so the
   *  post-login redirect can proceed. */
  clearRecovery: () => void;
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

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const resolveAuthUser = useServerFn(resolveAuthUserFn);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      if (data.session?.user) {
        void resolveAuthUser({ data: undefined }).then((u) => {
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
      // PASSWORD_RECOVERY fires when the user clicks their set-password link.
      // Cloud clears the URL hash after processing, so we can't rely on the
      // hash alone — capture the event here to gate the redirect.
      if (event === "PASSWORD_RECOVERY") {
        setRecoveryMode(true);
      }
      if (event === "SIGNED_OUT") {
        setUser(null);
        setRecoveryMode(false);
        return;
      }
      if (!session) {
        setUser(null);
        return;
      }
      if (
        event === "SIGNED_IN" ||
        event === "USER_UPDATED" ||
        event === "INITIAL_SESSION" ||
        event === "PASSWORD_RECOVERY"
      ) {
        void resolveAuthUser({ data: undefined }).then((u) => setUser(u));
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [resolveAuthUser]);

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

  const clearRecovery: AuthCtx["clearRecovery"] = () => setRecoveryMode(false);

  return (
    <Ctx.Provider
      value={{
        user,
        ready,
        recoveryMode,
        clearRecovery,
        login,
        signup,
        logout,
        resetPassword,
        updatePassword,
        switchRole,
      }}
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
