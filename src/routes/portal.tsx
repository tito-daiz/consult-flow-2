import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/portal")({
  head: () => ({
    meta: [
      { title: "My Portal — Khallek Msaytar" },
      {
        name: "description",
        content: "Your 12-week coaching roadmap, bookings, and homework.",
      },
      { property: "og:title", content: "My Portal — Khallek Msaytar" },
      {
        property: "og:description",
        content: "Your 12-week coaching roadmap, bookings, and homework.",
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
  component: PortalLayout,
});

function PortalLayout() {
  return <Outlet />;
}
