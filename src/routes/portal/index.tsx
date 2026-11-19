import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { PortalDashboard } from "@/components/portal-dashboard";

export const Route = createFileRoute("/portal/")({
  component: PortalIndex,
});

function PortalIndex() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { stampLogin } = useStore();

  useEffect(() => {
    if (user?.studentId) stampLogin(user.studentId);
  }, [user?.studentId, stampLogin]);

  if (!user) {
    void navigate({ to: "/auth" });
    return null;
  }

  if (user.role !== "student" || !user.studentId) {
    void navigate({ to: "/ops" });
    return null;
  }

  return <PortalDashboard studentId={user.studentId} />;
}
