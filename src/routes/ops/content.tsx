import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { ContentEditor } from "@/components/content-editor";

export const Route = createFileRoute("/ops/content")({
  head: () => ({
    meta: [
      { title: "Content editor — Khallek Msaytar" },
      {
        name: "description",
        content: "Edit student and coach materials for each program week.",
      },
      { property: "og:title", content: "Content editor — Khallek Msaytar" },
      {
        property: "og:description",
        content: "Edit student and coach materials for each program week.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ContentRoute,
});

function ContentRoute() {
  const { user, ready } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!ready) return;
    if (!user) void navigate({ to: "/auth" });
    else if (user.role !== "leadership") void navigate({ to: "/ops" });
  }, [user, ready, navigate]);

  if (!ready || !user || user.role !== "leadership") {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-muted-foreground">
        Loading…
      </div>
    );
  }

  return <ContentEditor />;
}
