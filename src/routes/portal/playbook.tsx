import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { PlaybookPage } from "@/components/playbook-page";

export const Route = createFileRoute("/portal/playbook")({
  head: () => ({
    meta: [
      { title: "Your Playbook — Khallek Msaytar" },
      {
        name: "description",
        content:
          "Your complete playbook: every homework submission and coach feedback in one place.",
      },
      { property: "og:title", content: "Your Playbook — Khallek Msaytar" },
      {
        property: "og:description",
        content:
          "Your complete playbook: every homework submission and coach feedback in one place.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PlaybookRoute,
});

function PlaybookRoute() {
  const { user } = useAuth();
  if (!user || user.role !== "student" || !user.studentId) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-muted-foreground">
        Loading…
      </div>
    );
  }
  return <PlaybookPage studentId={user.studentId} />;
}
