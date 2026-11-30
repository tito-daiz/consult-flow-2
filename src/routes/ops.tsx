import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/ops")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: OpsLayout,
});

/**
 * Layout for all /ops routes. The auth gate runs in beforeLoad (client-side,
 * ssr: false) so unauthenticated users are redirected before the page renders.
 */
function OpsLayout() {
  return <Outlet />;
}
