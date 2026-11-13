import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { OpsDashboard } from "@/components/ops-dashboard";

export const Route = createFileRoute("/ops")({
  head: () => ({
    meta: [
      { title: "Command Center — Ascend Coaching" },
      {
        name: "description",
        content: "Operations command center: student health, coach performance, CSM productivity.",
      },
      { property: "og:title", content: "Command Center — Ascend Coaching" },
      {
        property: "og:description",
        content: "Operations command center: student health, coach performance, CSM productivity.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: OpsRoute,
});

function OpsRoute() {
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

  return <OpsDashboard role={user.role} staffId={user.staffId} />;
}
