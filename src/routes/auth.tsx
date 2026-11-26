import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Compass, ArrowRight, ChevronDown, Lock, CheckCircle2, KeyRound } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useServerFn } from "@tanstack/react-start";
import { bootstrapDemoAccounts, checkSeedStatus } from "@/lib/seed.functions";
import { seedHeadRolesFn } from "@/lib/seed-heads.functions";
import { publicConfig } from "@/lib/config";

/** Detect whether the current URL is a Cloud recovery callback (the user
 *  clicked their "set your password" link). Cloud appends a token to the
 *  URL hash or query string. */
function isRecoveryMode(): boolean {
  if (typeof window === "undefined") return false;
  const hash = window.location.hash;
  const search = window.location.search;
  return (
    hash.includes("type=recovery") ||
    search.includes("type=recovery") ||
    hash.includes("access_token") ||
    hash.includes("refresh_token")
  );
}

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — Khallek Msaytar" },
      {
        name: "description",
        content: "Sign in to the Khallek Msaytar student portal or operations command center.",
      },
      { property: "og:title", content: "Sign in — Khallek Msaytar" },
      {
        property: "og:description",
        content: "Sign in to the Khallek Msaytar student portal or operations command center.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { user, ready, login, signup, resetPassword, updatePassword } = useAuth();
  const navigate = useNavigate();

  const [recovery, setRecovery] = useState(false);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showSeed, setShowSeed] = useState(false);
  const [seeded, setSeeded] = useState<boolean | null>(null);
  const [headResult, setHeadResult] = useState<string | null>(null);

  const runSeed = useServerFn(bootstrapDemoAccounts);
  const runStatus = useServerFn(checkSeedStatus);
  const runHeadSeed = useServerFn(seedHeadRolesFn);

  useEffect(() => {
    setRecovery(isRecoveryMode());
  }, []);

  useEffect(() => {
    void runStatus({ data: undefined }).then((s) => setSeeded(s.seeded));
  }, [runStatus]);

  useEffect(() => {
    if (!ready || !user) return;
    if (recovery) return; // don't redirect while setting a password
    if (user.role === "student") void navigate({ to: "/portal" });
    else void navigate({ to: "/ops" });
  }, [user, ready, navigate, recovery]);

  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords don't match.");
      return;
    }
    setBusy(true);
    const res = await updatePassword(password);
    setBusy(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    setInfo("Your password is set. Signing you in…");
    // The recovery session is now authenticated — the onAuthStateChange
    // listener will fire and drive the redirect.
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    if (mode === "signin") {
      const res = await login(email, password);
      setBusy(false);
      if (res.error) {
        setError(res.error);
        return;
      }
      // onAuthStateChange drives the redirect
    } else {
      const res = await signup(name, email, password);
      setBusy(false);
      if (res.error) {
        setError(res.error);
        return;
      }
      if (res.needsConfirm) {
        setInfo("Check your email for a confirmation link, then sign in.");
      }
      // else: auto-signed in, redirect follows
    }
  };

  const handleReset = async () => {
    if (!email) {
      setError("Enter your email above first, then tap 'Forgot password?'.");
      return;
    }
    const res = await resetPassword(email);
    if (res.error) setError(res.error);
    else setInfo("Password reset link sent. Check your email.");
  };

  const handleSeed = async () => {
    setError(null);
    setBusy(true);
    const res = await runSeed({ data: undefined });
    setBusy(false);
    if ("error" in res && res.error) {
      setError(res.error);
      return;
    }
    if ("alreadySeeded" in res && res.alreadySeeded) {
      setInfo("Demo accounts already exist. Sign in with any of them.");
      setSeeded(true);
      return;
    }
    if ("seeded" in res && res.seeded) {
      setInfo(`Demo accounts created. Sign in with any demo email and password DemoAcc2026.`);
      setSeeded(true);
    }
  };

  const handleSeedHeads = async () => {
    setError(null);
    setHeadResult(null);
    setBusy(true);
    try {
      const res = await runHeadSeed({ data: { confirm: "yes" } });
      setBusy(false);
      if (!res.ok) {
        setError(res.error || "Unknown error creating head accounts.");
        return;
      }
      const parts: string[] = [];
      if (res.created.length > 0) {
        parts.push(`Created: ${res.created.map((c) => c.name).join(", ")}`);
      }
      if (res.skipped.length > 0) {
        parts.push(`Already existed: ${res.skipped.map((s) => s.name).join(", ")}`);
      }
      setHeadResult(parts.join(" · ") || "No changes — all head accounts already exist.");
    } catch (e) {
      setBusy(false);
      setError(e instanceof Error ? e.message : "Something went wrong creating head accounts.");
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Lime band — campaign-poster header */}
      <section className="lime-band">
        <div className="mx-auto flex w-full max-w-[560px] flex-col items-center px-5 pb-16 pt-16 text-center sm:px-6">
          <Compass className="h-9 w-9" strokeWidth={1.75} style={{ color: "var(--ink)" }} />
          <h1
            className="mt-4 font-display text-[40px] font-extrabold leading-[1.05]"
            style={{ color: "var(--ink)" }}
          >
            Khallek Msaytar
          </h1>
          <p className="mt-2 text-[15px]" style={{ color: "var(--ink-muted)" }}>
            Your 12-week journey to mastery starts here
          </p>
        </div>
      </section>

      {/* Card overlaps the band */}
      <div className="mx-auto -mt-12 w-full max-w-[480px] px-5 pb-16 sm:px-6">
        {recovery ? (
          <SetPasswordCard
            password={password}
            setPassword={setPassword}
            confirmPassword={confirmPassword}
            setConfirmPassword={setConfirmPassword}
            error={error}
            info={info}
            busy={busy}
            onSubmit={handleSetPassword}
          />
        ) : (
          <div className="card-shadow rounded-[14px] border border-border bg-card p-6 sm:p-8">
            <div className="section-label">{mode === "signin" ? "Sign in" : "Create account"}</div>
            <p className="mt-2 text-[15px] text-foreground">
              {mode === "signin"
                ? "Welcome back. Pick up where you left off."
                : "Join the program. Your coach will be in touch."}
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              {mode === "signup" && (
                <div>
                  <label
                    htmlFor="name"
                    className="mb-1.5 block text-[13px] font-medium text-foreground"
                  >
                    Full name
                  </label>
                  <input
                    id="name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="block w-full rounded-[6px] border border-border bg-card px-3.5 py-3 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2"
                  />
                </div>
              )}
              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 block text-[13px] font-medium text-foreground"
                >
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="block w-full rounded-[6px] border border-border bg-card px-3.5 py-3 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2"
                />
              </div>
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="password"
                    className="block text-[13px] font-medium text-foreground"
                  >
                    Password
                  </label>
                  {mode === "signin" && (
                    <button
                      type="button"
                      onClick={handleReset}
                      className="text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  id="password"
                  type="password"
                  autoComplete={mode === "signin" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="block w-full rounded-[6px] border border-border bg-card px-3.5 py-3 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2"
                />
              </div>

              {error && (
                <p className="rounded-[6px] border border-border bg-secondary px-3.5 py-2.5 text-[13px] text-foreground">
                  {error}
                </p>
              )}
              {info && (
                <p className="flex items-start gap-1.5 rounded-[6px] border border-border bg-secondary px-3.5 py-2.5 text-[13px] text-foreground">
                  <CheckCircle2
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                    strokeWidth={1.75}
                    style={{ color: "var(--signal)" }}
                  />
                  <span>{info}</span>
                </p>
              )}

              <button type="submit" disabled={busy} className="btn-primary w-full">
                {mode === "signin" ? "Sign in" : "Create account"}
                <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
              </button>
            </form>

            <button
              type="button"
              onClick={() => {
                setMode(mode === "signin" ? "signup" : "signin");
                setError(null);
                setInfo(null);
              }}
              className="mt-4 w-full text-center text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {mode === "signin"
                ? "New to the program? Create an account"
                : "Already have an account? Sign in"}
            </button>

            <p className="mt-4 flex items-center justify-center gap-1.5 text-[13px] text-muted-foreground">
              <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
              Your progress is private to you and your coach.
            </p>

            {/* One-time demo seeding (pilot/staging only — hidden in production) */}
            {publicConfig.isStaging && (
              <div className="mt-6 border-t border-border pt-5">
                <button
                  type="button"
                  onClick={() => setShowSeed((v) => !v)}
                  className="flex w-full items-center justify-between text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
                  aria-expanded={showSeed}
                >
                  <span>Pilot demo accounts</span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${showSeed ? "rotate-180" : ""}`}
                    strokeWidth={1.75}
                  />
                </button>
                {showSeed && (
                  <>
                    <div className="mt-3 space-y-3">
                      <p className="text-[12px] text-muted-foreground">
                        One-time setup: creates the pilot demo accounts (Alex, Taylor, Casey, Maya,
                        Priya, Ops Lead) in the real database so you can sign in and test. Password
                        for all demo accounts is{" "}
                        <span className="font-semibold text-foreground">DemoAcc2026</span>.
                      </p>
                      {seeded === false ? (
                        <button
                          type="button"
                          onClick={handleSeed}
                          disabled={busy}
                          className="btn-secondary w-full"
                        >
                          Create demo accounts
                        </button>
                      ) : seeded === true ? (
                        <p className="text-[12px] text-foreground">
                          Demo accounts are ready. Sign in with any demo email and password
                          DemoAcc2026.
                        </p>
                      ) : (
                        <p className="text-[12px] text-muted-foreground">Checking…</p>
                      )}
                    </div>
                    <div className="border-t border-border pt-3">
                      <p className="text-[12px] text-muted-foreground">
                        Add the Head Coach and Head of CSMs demo accounts (Hammad, Farah, Ahmed) —
                        safe to run more than once.
                      </p>
                      <button
                        type="button"
                        onClick={handleSeedHeads}
                        disabled={busy}
                        className="btn-secondary mt-2 w-full"
                      >
                        Add head roles
                      </button>
                      {headResult && (
                        <p className="mt-2 text-[12px] text-foreground">{headResult}</p>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}
        <p className="mt-6 text-center text-[13px] text-muted-foreground">© 2026 Khallek Msaytar</p>
      </div>
    </div>
  );
}

function SetPasswordCard({
  password,
  setPassword,
  confirmPassword,
  setConfirmPassword,
  error,
  info,
  busy,
  onSubmit,
}: {
  password: string;
  setPassword: (v: string) => void;
  confirmPassword: string;
  setConfirmPassword: (v: string) => void;
  error: string | null;
  info: string | null;
  busy: boolean;
  onSubmit: (e: React.FormEvent) => void;
}) {
  return (
    <div className="card-shadow rounded-[14px] border border-border bg-card p-6 sm:p-8">
      <div className="section-label">Set your password</div>
      <p className="mt-2 text-[15px] text-foreground">
        Welcome to Khallek Msaytar. Choose a password to activate your account.
      </p>

      <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
        <div>
          <label
            htmlFor="new-password"
            className="mb-1.5 block text-[13px] font-medium text-foreground"
          >
            New password
          </label>
          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
            className="block w-full rounded-[6px] border border-border bg-card px-3.5 py-3 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2"
          />
        </div>
        <div>
          <label
            htmlFor="confirm-password"
            className="mb-1.5 block text-[13px] font-medium text-foreground"
          >
            Confirm password
          </label>
          <input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter your password"
            className="block w-full rounded-[6px] border border-border bg-card px-3.5 py-3 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2"
          />
        </div>

        {error && (
          <p className="rounded-[6px] border border-border bg-secondary px-3.5 py-2.5 text-[13px] text-foreground">
            {error}
          </p>
        )}
        {info && (
          <p className="flex items-start gap-1.5 rounded-[6px] border border-border bg-secondary px-3.5 py-2.5 text-[13px] text-foreground">
            <CheckCircle2
              className="mt-0.5 h-3.5 w-3.5 shrink-0"
              strokeWidth={1.75}
              style={{ color: "var(--signal)" }}
            />
            <span>{info}</span>
          </p>
        )}

        <button type="submit" disabled={busy} className="btn-primary w-full">
          <KeyRound className="h-[18px] w-[18px]" strokeWidth={1.75} />
          Set password & sign in
        </button>
      </form>

      <p className="mt-4 flex items-center justify-center gap-1.5 text-[13px] text-muted-foreground">
        <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
        Your password is never shared with our team.
      </p>
    </div>
  );
}
