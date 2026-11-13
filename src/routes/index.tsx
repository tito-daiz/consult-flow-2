import { createFileRoute, redirect } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { useEffect } from "react";

export const Route = createFileRoute("/")({
  component: Index,
});

function Index() {
  const { user, ready } = useAuth();
  useEffect(() => {
    if (!ready) return;
    if (!user) {
      void redirect({ to: "/auth", throw: true });
    } else if (user.role === "student") {
      void redirect({ to: "/portal", throw: true });
    } else {
      void redirect({ to: "/ops", throw: true });
    }
  }, [user, ready]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center text-muted-foreground">
      Loading…
    </div>
  );
}
