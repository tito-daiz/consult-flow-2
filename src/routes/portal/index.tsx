import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { PortalDashboard } from "@/components/portal-dashboard";

export const Route = createFileRoute("/portal/")({
  component: PortalIndex,
});

function PortalIndex() {
  const { user } = useAuth();
  const navigate = useNavigate();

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
