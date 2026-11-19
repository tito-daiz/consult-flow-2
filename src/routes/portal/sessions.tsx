import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { SessionsPage } from "@/components/sessions-page";

export const Route = createFileRoute("/portal/sessions")({
  head: () => ({
    meta: [
      { title: "Sessions — Khallek Msaytar" },
      { name: "description", content: "Your upcoming coaching calls and booking." },
      { property: "og:title", content: "Sessions — Khallek Msaytar" },
      { property: "og:description", content: "Your upcoming coaching calls and booking." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SessionsRoute,
});

function SessionsRoute() {
  const { user } = useAuth();
  if (!user || user.role !== "student" || !user.studentId) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-muted-foreground">
        Loading…
      </div>
    );
  }
  return <SessionsPage studentId={user.studentId} />;
}
