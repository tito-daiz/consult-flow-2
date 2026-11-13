import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/portal")({
  head: () => ({
    meta: [
      { title: "My Portal — Ascend Coaching" },
      {
        name: "description",
        content: "Your 12-week coaching roadmap, bookings, and homework.",
      },
      { property: "og:title", content: "My Portal — Ascend Coaching" },
      {
        property: "og:description",
        content: "Your 12-week coaching roadmap, bookings, and homework.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PortalLayout,
});

function PortalLayout() {
  const { user, ready } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!ready) return;
    if (!user) void navigate({ to: "/auth" });
    else if (user.role !== "student") void navigate({ to: "/ops" });
  }, [user, ready, navigate]);

  if (!ready || !user || user.role !== "student") {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-muted-foreground">
        Loading…
      </div>
    );
  }

  return <Outlet />;
}
