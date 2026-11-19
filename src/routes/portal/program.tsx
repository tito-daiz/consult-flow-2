import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { ProgramPage } from "@/components/program-page";

export const Route = createFileRoute("/portal/program")({
  head: () => ({
    meta: [
      { title: "Program — Khallek Msaytar" },
      { name: "description", content: "Your 12-week roadmap and weekly lessons." },
      { property: "og:title", content: "Program — Khallek Msaytar" },
      { property: "og:description", content: "Your 12-week roadmap and weekly lessons." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProgramRoute,
});

function ProgramRoute() {
  const { user } = useAuth();
  if (!user || user.role !== "student" || !user.studentId) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-muted-foreground">
        Loading…
      </div>
    );
  }
  return <ProgramPage studentId={user.studentId} />;
}
