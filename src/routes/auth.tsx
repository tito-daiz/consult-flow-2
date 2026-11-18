import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Compass, GraduationCap, Headphones, BarChart3, ArrowRight } from "lucide-react";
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

const ROLE_ICON = {
  student: <GraduationCap className="h-5 w-5" strokeWidth={1.75} />,
  coach: <Headphones className="h-5 w-5" strokeWidth={1.75} />,
  csm: <Headphones className="h-5 w-5" strokeWidth={1.75} />,
  leadership: <BarChart3 className="h-5 w-5" strokeWidth={1.75} />,
};

function AuthPage() {
  const { user, ready, login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!ready || !user) return;
    if (user.role === "student") void navigate({ to: "/portal" });
    else void navigate({ to: "/ops" });
  }, [user, ready, navigate]);

  const handlePick = (persona: (typeof DEMO_PERSONAS)[number]) => {
    login(persona);
    if (persona.role === "student") void navigate({ to: "/portal" });
    else void navigate({ to: "/ops" });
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
          <div className="section-label">Choose a demo account</div>
          <p className="mt-2 text-[13px] text-muted-foreground">
            Prototype — accounts are demo-only and stored in your browser. Real accounts and saved
            data arrive when Cloud is enabled.
          </p>
          <div className="mt-5 space-y-2.5">
            {DEMO_PERSONAS.map((p) => (
              <button
                key={p.id}
                onClick={() => handlePick(p)}
                className="flex w-full items-center gap-3 rounded-[8px] border border-border bg-card px-4 py-3 text-left transition-colors hover:border-foreground"
              >
                <span className="text-muted-foreground" aria-hidden>
                  {ROLE_ICON[p.role]}
                </span>
                <span className="flex-1">
                  <span className="block text-[15px] font-semibold text-foreground">{p.name}</span>
                  <span className="block text-[13px] text-muted-foreground">{p.blurb}</span>
                </span>
                <span className="hidden text-[12px] font-medium uppercase tracking-[0.08em] text-muted-foreground sm:inline">
                  {p.role}
                </span>
                <ArrowRight
                  className="h-[18px] w-[18px] text-muted-foreground"
                  strokeWidth={1.75}
                />
              </button>
            ))}
          </div>
        </div>
        <p className="mt-6 text-center text-[13px] text-muted-foreground">© 2026 Khallek Msaytar</p>
      </div>
    </div>
  );
}
