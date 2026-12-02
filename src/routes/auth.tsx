import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Compass, ArrowRight, Lock, CheckCircle2, KeyRound } from "lucide-react";
import { useAuth } from "@/lib/auth";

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
  const { user, ready, login, signup, resetPassword, updatePassword, recoveryMode, clearRecovery } =
    useAuth();
  const navigate = useNavigate();

  const [recovery, setRecovery] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [signupOpen, setSignupOpen] = useState(false);

  useEffect(() => {
    setRecovery(isRecoveryMode());
  }, []);

  // recoveryMode (from the PASSWORD_RECOVERY auth event) is the reliable
  // signal; the local `recovery` (URL hash) is a fallback for the first
  // render before the event fires.
  const isRecovery = recoveryMode || recovery;

  useEffect(() => {
    if (!ready || !user) return;
    if (isRecovery) return; // don't redirect while setting a password
    // Blocked accounts (e.g. test students in production) go to the portal,
    // which shows the friendly "account pending" message instead of data.
    if (user.blocked) void navigate({ to: "/portal" });
    else if (user.role === "student" || user.role === "pending") void navigate({ to: "/portal" });
    else void navigate({ to: "/ops" });
  }, [user, ready, navigate, isRecovery]);

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!name.trim()) {
      setError("Please enter your name.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords don't match.");
      return;
    }
    setBusy(true);
    const res = await signup(name.trim(), email, password);
    setBusy(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    if (res.needsConfirm) {
      setInfo("Check your email for a confirmation link to activate your account.");
      return;
    }
    setInfo(
      "Account created. If your access isn't set up yet, you'll see a pending screen — contact your program team.",
    );
  };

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
    // Clear both recovery signals so the redirect effect can proceed.
    clearRecovery();
    setRecovery(false);
    if (typeof window !== "undefined" && window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    const res = await login(email, password);
    setBusy(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    // onAuthStateChange drives the redirect
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!email) {
      setError("Enter your email above first.");
      return;
    }
    setBusy(true);
    const res = await resetPassword(email);
    setBusy(false);
    // Show the same message whether or not the email exists, so this
    // form never reveals whether an email is registered.
    setInfo(
      "If an account exists for that email, a password reset link is on its way. Check your inbox (and spam folder).",
    );
    setForgotOpen(false);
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
        {isRecovery ? (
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
        ) : forgotOpen ? (
          <div className="card-shadow rounded-[14px] border border-border bg-card p-6 sm:p-8">
            <div className="section-label">Reset your password</div>
            <p className="mt-2 text-[15px] text-foreground">
              Enter your email and we'll send you a link to set a new password.
            </p>
            <form onSubmit={handleReset} className="mt-6 space-y-4" noValidate>
              <div>
                <label
                  htmlFor="reset-email"
                  className="mb-1.5 block text-[13px] font-medium text-foreground"
                >
                  Email
                </label>
                <input
                  id="reset-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="block w-full rounded-[6px] border border-border bg-card px-3.5 py-3 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2"
                />
              </div>
              {error && (
                <p
                  role="alert"
                  className="rounded-[6px] border border-border bg-secondary px-3.5 py-2.5 text-[13px] text-foreground"
                >
                  {error}
                </p>
              )}
              {info && (
                <p
                  role="alert"
                  className="flex items-start gap-1.5 rounded-[6px] border border-border bg-secondary px-3.5 py-2.5 text-[13px] text-foreground"
                >
                  <CheckCircle2
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                    strokeWidth={1.75}
                    style={{ color: "var(--signal)" }}
                  />
                  <span>{info}</span>
                </p>
              )}
              <button type="submit" disabled={busy} className="btn-primary w-full">
                Send reset link
                <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setForgotOpen(false);
                  setError(null);
                  setInfo(null);
                }}
                className="w-full text-center text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Back to sign in
              </button>
            </form>
          </div>
        ) : signupOpen ? (
          <div className="card-shadow rounded-[14px] border border-border bg-card p-6 sm:p-8">
            <div className="section-label">Create your account</div>
            <p className="mt-2 text-[15px] text-foreground">
              New here? Create an account to get started.
            </p>
            <form onSubmit={handleSignUp} className="mt-6 space-y-4" noValidate>
              <div>
                <label
                  htmlFor="signup-name"
                  className="mb-1.5 block text-[13px] font-medium text-foreground"
                >
                  Full name
                </label>
                <input
                  id="signup-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="block w-full rounded-[6px] border border-border bg-card px-3.5 py-3 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2"
                />
              </div>
              <div>
                <label
                  htmlFor="signup-email"
                  className="mb-1.5 block text-[13px] font-medium text-foreground"
                >
                  Email
                </label>
                <input
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="block w-full rounded-[6px] border border-border bg-card px-3.5 py-3 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2"
                />
              </div>
              <div>
                <label
                  htmlFor="signup-password"
                  className="mb-1.5 block text-[13px] font-medium text-foreground"
                >
                  Password
                </label>
                <input
                  id="signup-password"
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
                  htmlFor="signup-confirm"
                  className="mb-1.5 block text-[13px] font-medium text-foreground"
                >
                  Confirm password
                </label>
                <input
                  id="signup-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="block w-full rounded-[6px] border border-border bg-card px-3.5 py-3 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2"
                />
              </div>
              {error && (
                <p
                  role="alert"
                  className="rounded-[6px] border border-border bg-secondary px-3.5 py-2.5 text-[13px] text-foreground"
                >
                  {error}
                </p>
              )}
              {info && (
                <p
                  role="alert"
                  className="flex items-start gap-1.5 rounded-[6px] border border-border bg-secondary px-3.5 py-2.5 text-[13px] text-foreground"
                >
                  <CheckCircle2
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                    strokeWidth={1.75}
                    style={{ color: "var(--signal)" }}
                  />
                  <span>{info}</span>
                </p>
              )}
              <button type="submit" disabled={busy} className="btn-primary w-full">
                {busy ? "Creating…" : "Create account"}
                <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setSignupOpen(false);
                  setError(null);
                  setInfo(null);
                }}
                className="w-full text-center text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Back to sign in
              </button>
            </form>
          </div>
        ) : (
          <div className="card-shadow rounded-[14px] border border-border bg-card p-6 sm:p-8">
            <div className="section-label">Sign in</div>
            <p className="mt-2 text-[15px] text-foreground">
              Welcome back. Pick up where you left off.
            </p>

            <form onSubmit={handleSignIn} className="mt-6 space-y-4" noValidate>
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
                  <button
                    type="button"
                    onClick={() => {
                      setForgotOpen(true);
                      setError(null);
                      setInfo(null);
                    }}
                    className="text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="block w-full rounded-[6px] border border-border bg-card px-3.5 py-3 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2"
                />
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-[6px] border border-border bg-secondary px-3.5 py-2.5 text-[13px] text-foreground"
                >
                  {error}
                </p>
              )}
              {info && (
                <p
                  role="alert"
                  className="flex items-start gap-1.5 rounded-[6px] border border-border bg-secondary px-3.5 py-2.5 text-[13px] text-foreground"
                >
                  <CheckCircle2
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                    strokeWidth={1.75}
                    style={{ color: "var(--signal)" }}
                  />
                  <span>{info}</span>
                </p>
              )}

              <button type="submit" disabled={busy} className="btn-primary w-full">
                {busy ? "Signing in…" : "Sign in"}
                <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
              </button>
            </form>

            <p className="mt-4 flex items-center justify-center gap-1.5 text-[13px] text-muted-foreground">
              <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
              Your progress is visible to your coach, your Customer Success Manager, and the
              operations team.
            </p>
          </div>
        )}
        <div className="mt-6 flex items-center justify-center gap-3 text-center text-[13px] text-muted-foreground">
          <Link to="/legal/privacy" className="transition-colors hover:text-foreground">
            Privacy Policy
          </Link>
          <span>·</span>
          <Link to="/legal/terms" className="transition-colors hover:text-foreground">
            Terms of Service
          </Link>
        </div>
        <p className="mt-4 text-center text-[13px] text-muted-foreground">© 2026 Khallek Msaytar</p>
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
          <p
            role="alert"
            className="rounded-[6px] border border-border bg-secondary px-3.5 py-2.5 text-[13px] text-foreground"
          >
            {error}
          </p>
        )}
        {info && (
          <p
            role="alert"
            className="flex items-start gap-1.5 rounded-[6px] border border-border bg-secondary px-3.5 py-2.5 text-[13px] text-foreground"
          >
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
