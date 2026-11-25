import { createFileRoute, useNavigate, useParams } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { StudentProfilePage } from "@/components/student-profile-page";

export const Route = createFileRoute("/ops/student/$id")({
  head: () => ({
    meta: [
      { title: "Student — Khallek Msaytar" },
      {
        name: "description",
        content: "Student profile: goal, call prep, homework, session notes, and interventions.",
      },
      { property: "og:title", content: "Student — Khallek Msaytar" },
      {
        property: "og:description",
        content: "Student profile: goal, call prep, homework, session notes, and interventions.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StudentRoute,
});

function StudentRoute() {
  const { user, ready } = useAuth();
  const { state } = useStore();
  const navigate = useNavigate();
  const { id } = useParams({ from: "/ops/student/$id" });

  useEffect(() => {
    if (!ready) return;
    if (!user) void navigate({ to: "/auth" });
    else if (user.role === "student") void navigate({ to: "/portal" });
  }, [user, ready, navigate]);

  if (!ready || !user || user.role === "student") {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-muted-foreground">
        Loading…
      </div>
    );
  }

  const student = state.students.find((s) => s.id === id);
  if (!student) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-muted-foreground">
        <p>Student not found.</p>
        <button
          onClick={() => void navigate({ to: "/ops" })}
          className="rounded-[6px] border border-border px-4 py-2 text-[14px] font-medium text-foreground transition-colors hover:border-foreground"
        >
          Back to dashboard
        </button>
      </div>
    );
  }

  // Permission: coach sees only their students; CSM sees only theirs; leadership/admin sees all.
  const isCoach = user.role === "coach";
  const isCsm = user.role === "csm";
  if (isCoach && student.coachId !== user.staffId) {
    return <NoAccess onBack={() => void navigate({ to: "/ops" })} />;
  }
  if (isCsm && student.csmId !== user.staffId) {
    return <NoAccess onBack={() => void navigate({ to: "/ops" })} />;
  }

  return (
    <StudentProfilePage
      student={student}
      staff={state.staff}
      role={user.role}
      currentStaffId={user.staffId ?? ""}
      onBack={() => void navigate({ to: "/ops" })}
    />
  );
}

function NoAccess({ onBack }: { onBack: () => void }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-muted-foreground">
      <p>You don't have access to this student.</p>
      <button
        onClick={onBack}
        className="rounded-[6px] border border-border px-4 py-2 text-[14px] font-medium text-foreground transition-colors hover:border-foreground"
      >
        Back to dashboard
      </button>
    </div>
  );
}
