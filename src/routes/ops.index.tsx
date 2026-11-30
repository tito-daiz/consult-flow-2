import { createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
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
  // Server-side route protection: redirect to /auth before the page renders
  // if there is no session. The client-side check in the component is a
  // fallback (Stage 2-D).
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw redirect({ to: "/auth" });
  },
  component: OpsIndex,
});

function OpsIndex() {
  const { user } = useAuth();
  if (!user || user.role === "student") return null;
  return <OpsDashboard role={user.role} staffId={user.staffId} />;
}
