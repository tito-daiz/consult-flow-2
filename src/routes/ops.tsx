import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/ops")({
  component: OpsLayout,
});

/**
 * Layout for all /ops routes. Owns the staff-only auth gate and renders
 * <Outlet /> so nested pages (/ops and /ops/student/$id) can mount.
 */
function OpsLayout() {
  const { user, ready } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!ready) return;
    if (!user) void navigate({ to: "/auth" });
    else if (user.role === "student") void navigate({ to: "/portal" });
  }, [user, ready, navigate]);

  if (!ready || !user || user.role === "student") {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-muted-foreground">
        Loading…
      </div>
    );
  }

  return <Outlet />;
}
