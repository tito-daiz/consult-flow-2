import { useState } from "react";
import { Filter, X } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { SAVED_VIEWS, applySavedView } from "@/lib/saved-views";
import { computeHealth } from "@/lib/health";
import { HealthBadge } from "@/components/status";
import { cn } from "@/lib/utils";
import type { Student } from "@/lib/types";

export function SavedViewsBar({ students }: { students: Student[] }) {
  const [active, setActive] = useState<string | null>(null);
  const navigate = useNavigate();

  const filtered = active ? applySavedView(students, active) : [];
  const view = SAVED_VIEWS.find((v) => v.id === active);

  if (!active) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground">
          <Filter className="h-3.5 w-3.5" strokeWidth={1.75} />
          Saved views:
        </span>
        {SAVED_VIEWS.map((v) => {
          const count = students.filter(v.filter).length;
          return (
            <button
              key={v.id}
              onClick={() => setActive(v.id)}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-[13px] font-medium text-foreground transition-colors hover:border-foreground"
            >
              {v.label}
              {count > 0 && (
                <span className="rounded-full bg-secondary px-1.5 text-[11px] tabular-nums text-muted-foreground">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-[18px] font-bold text-foreground">{view?.label}</h3>
          <p className="text-[13px] text-muted-foreground">{view?.description}</p>
        </div>
        <button
          onClick={() => setActive(null)}
          className="inline-flex items-center gap-1 rounded-[6px] border border-border px-3 py-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" strokeWidth={1.75} />
          Clear
        </button>
      </div>
      {filtered.length === 0 ? (
        <div className="rounded-[12px] border border-border bg-card p-6 text-center text-[14px] text-muted-foreground">
          No students match this view right now.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-[12px] border border-border bg-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted-foreground">
                <th className="py-2.5 px-4 font-medium">Student</th>
                <th className="py-2.5 px-4 font-medium">Week</th>
                <th className="py-2.5 px-4 font-medium">Health</th>
                <th className="py-2.5 px-4 font-medium">Reason</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => {
                const h = computeHealth(s);
                return (
                  <tr
                    key={s.id}
                    onClick={() => void navigate({ to: "/ops/student/$id", params: { id: s.id } })}
                    className="cursor-pointer border-b border-border/60 transition-colors hover:bg-secondary/40"
                  >
                    <td className="py-3 px-4 font-medium text-foreground">{s.name}</td>
                    <td className="py-3 px-4 tabular-nums text-muted-foreground">
                      {s.currentWeek} / 12
                    </td>
                    <td className="py-3 px-4">
                      <HealthBadge status={h.status} size="sm" />
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">{h.reason || "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/** Compact pill row for the leadership dashboard (no expandable table). */
export function SavedViewsPills({ students }: { students: Student[] }) {
  const navigate = useNavigate();
  return (
    <div className="flex flex-wrap gap-2">
      {SAVED_VIEWS.map((v) => {
        const count = students.filter(v.filter).length;
        return (
          <button
            key={v.id}
            onClick={() =>
              void navigate({
                to: "/ops/student/$id",
                params: { id: students.filter(v.filter)[0]?.id ?? "" },
              })
            }
            disabled={count === 0}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors",
              count > 0
                ? "border-border bg-card text-foreground hover:border-foreground"
                : "border-border bg-card text-muted-foreground opacity-60",
            )}
          >
            {v.label}
            <span className="rounded-full bg-secondary px-1.5 text-[11px] tabular-nums text-muted-foreground">
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
