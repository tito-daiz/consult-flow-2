import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Compass, ShieldCheck, GraduationCap, Headphones, BarChart3 } from "lucide-react";
import { useAuth, DEMO_PERSONAS } from "@/lib/auth";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — Ascend Coaching" },
      {
        name: "description",
        content: "Sign in to the Ascend student portal or operations command center.",
      },
      { property: "og:title", content: "Sign in — Ascend Coaching" },
      {
        property: "og:description",
        content: "Sign in to the Ascend student portal or operations command center.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

const ROLE_ICON = {
  student: <GraduationCap className="h-5 w-5" />,
  coach: <Headphones className="h-5 w-5" />,
  csm: <Headphones className="h-5 w-5" />,
  leadership: <BarChart3 className="h-5 w-5" />,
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
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <Compass className="h-7 w-7" />
          </div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground">
            Ascend Coaching
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            12-week student portal & operations command center
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2 text-sm font-medium text-foreground">
            <ShieldCheck className="h-4 w-4 text-primary" />
            Choose a demo account to sign in
          </div>
          <p className="mb-4 text-xs text-muted-foreground">
            This is a prototype. Accounts are demo-only and data is stored locally in your browser.
            Real accounts and saved data arrive when Cloud is enabled.
          </p>
          <div className="space-y-2">
            {DEMO_PERSONAS.map((p) => (
              <button
                key={p.id}
                onClick={() => handlePick(p)}
                className="flex w-full items-center gap-3 rounded-xl border border-border bg-background p-3 text-left transition-colors hover:border-primary/40 hover:bg-secondary/50"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                  {ROLE_ICON[p.role]}
                </div>
                <div className="flex-1">
                  <div className="text-sm font-semibold text-foreground">{p.name}</div>
                  <div className="text-xs text-muted-foreground">{p.blurb}</div>
                </div>
                <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  {p.role}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
