import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/ops")({
  head: () => ({
    meta: [
      { title: "Operations — Khallek Msaytar" },
      {
        name: "description",
        content: "Operations command center for the Khallek Msaytar coaching program.",
      },
      { property: "og:title", content: "Operations — Khallek Msaytar" },
      {
        property: "og:description",
        content: "Operations command center for the Khallek Msaytar coaching program.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: OpsLayout,
});

/** Layout for all /ops routes. The client-side redirect sends
 *  unauthenticated users to /auth before the page renders. The real
 *  authorization — which data the caller can read and mutate — is enforced
 *  server-side in every server function (data.functions.ts / data-write.functions.ts),
 *  not in this route guard. */
function OpsLayout() {
  return <Outlet />;
}
