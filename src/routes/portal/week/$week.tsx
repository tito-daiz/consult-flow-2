import { createFileRoute, useParams } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { WeekPage } from "@/components/week-page";

export const Route = createFileRoute("/portal/week/$week")({
  head: () => ({
    meta: [
      { title: "Week — Ascend Coaching" },
      { name: "description", content: "Weekly coaching call and homework." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WeekRoute,
});

function WeekRoute() {
  const { user } = useAuth();
  const { week } = useParams({ from: "/portal/week/$week" });
  const weekNum = Number(week);

  if (!user || user.role !== "student" || !user.studentId) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-muted-foreground">
        Loading…
      </div>
    );
  }

  return <WeekPage studentId={user.studentId} week={weekNum} />;
}
