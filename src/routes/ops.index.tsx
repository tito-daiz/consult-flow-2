import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { OpsDashboard } from "@/components/ops-dashboard";

export const Route = createFileRoute("/ops/")({
  head: () => ({
    meta: [
      { title: "Command Center — Khallek Msaytar" },
      {
        name: "description",
        content: "Operations command center: student health, coach performance, CSM productivity.",
      },
      { property: "og:title", content: "Command Center — Khallek Msaytar" },
      {
        property: "og:description",
        content: "Operations command center: student health, coach performance, CSM productivity.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: OpsIndex,
});

function OpsIndex() {
  const { user } = useAuth();
  if (!user || user.role === "student") return null;
  return <OpsDashboard role={user.role} staffId={user.staffId} />;
}
