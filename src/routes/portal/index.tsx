import { createFileRoute, useNavigate, redirect } from "@tanstack/react-router";
import { useEffect } from "react";
import { Compass } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { PortalDashboard } from "@/components/portal-dashboard";

export const Route = createFileRoute("/portal/")({
  head: () => ({
    meta: [
      { title: "My Portal — Khallek Msaytar" },
      {
        name: "description",
        content: "Your 12-week coaching roadmap, bookings, and homework.",
      },
      { property: "og:title", content: "My Portal — Khallek Msaytar" },
      {
        property: "og:description",
        content: "Your 12-week coaching roadmap, bookings, and homework.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  // Server-side route protection: redirect to /auth before the page renders
  // if there is no session. The client-side check in the component is a
  // fallback (Stage 2-D).
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw redirect({ to: "/auth" });
  },
  component: PortalIndex,
});

function PortalIndex() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { stampLogin, myStudent, loading } = useStore();

  useEffect(() => {
    if (user?.studentId) stampLogin(user.studentId);
  }, [user?.studentId, stampLogin]);

  if (!user) {
    void navigate({ to: "/auth" });
    return null;
  }

  // Blocked account (e.g. a test student in production) — show a friendly
  // message, never the data. Enforced server-side in resolveAuthUserFn.
  if (user.blocked) {
    return <BlockedAccount message={user.blocked} onSignOut={() => navigate({ to: "/auth" })} />;
  }

  // Staff signed in here by mistake → send to ops.
  if (user.role !== "student" && user.role !== "pending") {
    void navigate({ to: "/ops" });
    return null;
  }

  // A student with a known record id (demo personas) → straight in.
  if (user.studentId) {
    return <PortalDashboard studentId={user.studentId} />;
  }

  // A real student whose record is linked by user_id (post-migration path).
  if (myStudent) {
    return <PortalDashboard studentId={myStudent.id} />;
  }

  // Brand-new self-signup with no student record yet. Showing a calm
  // "pending onboarding" screen instead of bouncing to /ops (which would
  // bounce straight back here and freeze the page).
  return <PendingOnboarding loading={loading} onSignOut={() => navigate({ to: "/auth" })} />;
}

function PendingOnboarding({ loading, onSignOut }: { loading: boolean; onSignOut: () => void }) {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-[460px] flex-col items-center justify-center px-5 text-center sm:px-6">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-accent">
        <Compass className="h-7 w-7 text-foreground" strokeWidth={1.75} />
      </div>
      <h1 className="mt-6 font-display text-[28px] font-extrabold leading-tight text-foreground">
        Welcome aboard
      </h1>
      <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
        {loading
          ? "Setting up your portal…"
          : "Your account is created. Your coach will finish setting you up and you'll get access to your 12-week program shortly."}
      </p>
      <p className="mt-2 text-[13px] text-muted-foreground">
        If you believe this is a mistake, contact your coach or support team.
      </p>
      <button onClick={onSignOut} className="btn-secondary mt-8">
        Sign out
      </button>
    </div>
  );
}

function BlockedAccount({ message, onSignOut }: { message: string; onSignOut: () => void }) {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-[460px] flex-col items-center justify-center px-5 text-center sm:px-6">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-accent">
        <Compass className="h-7 w-7 text-foreground" strokeWidth={1.75} />
      </div>
      <h1 className="mt-6 font-display text-[28px] font-extrabold leading-tight text-foreground">
        Your account is pending
      </h1>
      <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{message}</p>
      <button onClick={onSignOut} className="btn-secondary mt-8">
        Sign out
      </button>
    </div>
  );
}
