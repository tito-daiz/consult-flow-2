import { useNavigate } from "@tanstack/react-router";
import { caseloadByPhase } from "@/lib/caseload-phases";
import { HealthBadge } from "@/components/status";
import type { Student } from "@/lib/types";

export function CaseloadByPhase({ students }: { students: Student[] }) {
  const navigate = useNavigate();
  const groups = caseloadByPhase(students);

  if (groups.length === 0) {
    return (
      <div className="rounded-[14px] border border-border bg-card p-6 text-center text-[14px] text-muted-foreground">
        No active students to group by phase yet.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-[28px] font-extrabold leading-tight text-foreground">
          Caseload by phase
        </h1>
        <p className="mt-1 text-[15px] text-muted-foreground">
          Students grouped by where they are in the career-development journey.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {groups.map((g) => (
          <div key={g.phase} className="rounded-[14px] border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-[16px] font-bold text-foreground">{g.label}</h3>
              <span className="text-[13px] font-medium tabular-nums text-muted-foreground">
                {g.students.length}
              </span>
            </div>
            <div className="mt-2 flex items-center gap-3 text-[12px]">
              <span className="flex items-center gap-1 text-muted-foreground">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: "var(--signal)" }}
                />
                {g.green}
              </span>
              <span className="flex items-center gap-1 text-muted-foreground">
                <span
                  className="h-2 w-2 rounded-full border"
                  style={{ borderColor: "var(--muted-foreground)" }}
                />
                {g.yellow}
              </span>
              <span className="flex items-center gap-1 text-muted-foreground">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: "var(--danger)" }}
                />
                {g.red}
              </span>
            </div>
            <div className="mt-3 space-y-1.5">
              {g.students.map((s) => (
                <button
                  key={s.id}
                  onClick={() => void navigate({ to: "/ops/student/$id", params: { id: s.id } })}
                  className="flex w-full items-center justify-between rounded-[8px] px-2.5 py-2 text-left transition-colors hover:bg-secondary/40"
                >
                  <span className="text-[14px] font-medium text-foreground">{s.name}</span>
                  <HealthBadge status={s.healthStatus} size="sm" />
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
