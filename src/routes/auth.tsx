import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Compass, ArrowRight, ChevronDown, Lock } from "lucide-react";
import { useAuth, DEMO_PERSONAS } from "@/lib/auth";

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
  const { user, ready, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [showDemo, setShowDemo] = useState(false);

  useEffect(() => {
    if (!ready || !user) return;
    if (user.role === "student") void navigate({ to: "/portal" });
    else void navigate({ to: "/ops" });
  }, [user, ready, navigate]);

  const routeFor = (role: string) => (role === "student" ? "/portal" : "/ops");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const match = DEMO_PERSONAS.find((p) => p.email.toLowerCase() === email.trim().toLowerCase());
    if (!match) {
      setError("We couldn't find an account with that email. Try a demo account below.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }
    login(match);
    void navigate({ to: routeFor(match.role) });
  };

  const handlePick = (persona: (typeof DEMO_PERSONAS)[number]) => {
    login(persona);
    void navigate({ to: routeFor(persona.role) });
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
            12-week coaching portal & operations command center
          </p>
        </div>
      </section>

      {/* Card overlaps the band */}
      <div className="mx-auto -mt-12 w-full max-w-[480px] px-5 pb-16 sm:px-6">
        <div className="card-shadow rounded-[14px] border border-border bg-card p-6 sm:p-8">
          <div className="section-label">Sign in</div>
          <p className="mt-2 text-[15px] text-foreground">
            Welcome back. Pick up where you left off.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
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
                <label htmlFor="password" className="block text-[13px] font-medium text-foreground">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setError("Password reset will be available once Cloud is enabled.")
                  }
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
              <p className="rounded-[6px] border border-border bg-secondary px-3.5 py-2.5 text-[13px] text-foreground">
                {error}
              </p>
            )}

            <button type="submit" className="btn-primary w-full">
              Sign in
              <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
            </button>
          </form>

          <p className="mt-4 flex items-center justify-center gap-1.5 text-[13px] text-muted-foreground">
            <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
            Your progress is private to you and your coach.
          </p>

          {/* Discreet demo access */}
          <div className="mt-6 border-t border-border pt-5">
            <button
              type="button"
              onClick={() => setShowDemo((v) => !v)}
              className="flex w-full items-center justify-between text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
              aria-expanded={showDemo}
            >
              <span>Try a demo account</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform ${showDemo ? "rotate-180" : ""}`}
                strokeWidth={1.75}
              />
            </button>
            {showDemo && (
              <div className="mt-3 space-y-2">
                {DEMO_PERSONAS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => handlePick(p)}
                    className="flex w-full items-center gap-3 rounded-[8px] border border-border bg-card px-4 py-2.5 text-left transition-colors hover:border-foreground"
                  >
                    <span className="flex-1">
                      <span className="block text-[14px] font-semibold text-foreground">
                        {p.name}
                      </span>
                      <span className="block text-[12px] text-muted-foreground">{p.blurb}</span>
                    </span>
                    <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                      {p.role}
                    </span>
                    <ArrowRight
                      className="h-[16px] w-[16px] text-muted-foreground"
                      strokeWidth={1.75}
                    />
                  </button>
                ))}
              </div>
            )}
            <p className="mt-3 text-[12px] text-muted-foreground">
              Prototype — demo accounts are stored in your browser only. Real accounts arrive when
              Cloud is enabled.
            </p>
          </div>
        </div>
        <p className="mt-6 text-center text-[13px] text-muted-foreground">© 2026 Khallek Msaytar</p>
      </div>
    </div>
  );
}
