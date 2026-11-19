import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { SupportPage } from "@/components/support-page";

export const Route = createFileRoute("/portal/support")({
  head: () => ({
    meta: [
      { title: "Support — Khallek Msaytar" },
      { name: "description", content: "Your coach, CSM, WhatsApp group, and resources." },
      { property: "og:title", content: "Support — Khallek Msaytar" },
      { property: "og:description", content: "Your coach, CSM, WhatsApp group, and resources." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SupportRoute,
});

function SupportRoute() {
  const { user } = useAuth();
  if (!user || user.role !== "student" || !user.studentId) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-muted-foreground">
        Loading…
      </div>
    );
  }
  return <SupportPage studentId={user.studentId} />;
}
