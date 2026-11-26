import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Users,
  UserMinus,
  UserPlus,
  XCircle,
  CheckCircle2,
  Clock,
  ClipboardList,
} from "lucide-react";
import { useStore } from "@/lib/store";
import {
  VA_TASK_LABELS,
  type VaTaskType,
  type VaTask,
  type Student,
  type Staff,
} from "@/lib/types";
import { publicConfig } from "@/lib/config";
import { daysSince } from "@/lib/demo-store";
import { cn } from "@/lib/utils";

const VA_TASK_TYPES: VaTaskType[] = [
  "create_group",
  "remove_community_access",
  "restore_community_access",
  "close_group",
];

const VA_TASK_ICONS: Record<VaTaskType, React.ReactNode> = {
  create_group: <Users className="h-4 w-4" strokeWidth={1.75} />,
  remove_community_access: <UserMinus className="h-4 w-4" strokeWidth={1.75} />,
  restore_community_access: <UserPlus className="h-4 w-4" strokeWidth={1.75} />,
  close_group: <XCircle className="h-4 w-4" strokeWidth={1.75} />,
};

type TaskRow = {
  task: VaTask;
  student: Student;
};

/**
 * VA workspace (guidebook item 17).
 * A focused landing view for the VA role: every open VA hand-off task across
 * all students, grouped by task type, with a one-tap "done" button. The VA can
 * open a student profile for context but the landing is the task board, not the
 * full command center.
 */
export function VaWorkspace({ staffId }: { staffId?: string | undefined }) {
  const { state, completeVaTask } = useStore();
  const navigate = useNavigate();
  const [showDone, setShowDone] = useState(false);

  const rows = useMemo<TaskRow[]>(() => {
    const all = publicConfig.isStaging ? state.students : state.students.filter((s) => !s.isTest);
    const collected: TaskRow[] = [];
    for (const s of all) {
      for (const t of s.vaTasks ?? []) {
        if (showDone || t.status === "open") collected.push({ task: t, student: s });
      }
    }
    // Open tasks first, then by requested date (oldest first).
    collected.sort((a, b) => {
      if (a.task.status !== b.task.status) return a.task.status === "open" ? -1 : 1;
      return a.task.requestedAt.localeCompare(b.task.requestedAt);
    });
    return collected;
  }, [state.students, showDone]);

  const openCount = rows.filter((r) => r.task.status === "open").length;
  const doneCount = rows.filter((r) => r.task.status === "done").length;

  const requesterName = (id: string) => state.staff.find((s) => s.id === id)?.name ?? "Staff";

  const grouped = useMemo(() => {
    const map = new Map<VaTaskType, TaskRow[]>();
    for (const r of rows) {
      if (r.task.status !== "open") continue;
      const arr = map.get(r.task.type) ?? [];
      arr.push(r);
      map.set(r.task.type, arr);
    }
    return map;
  }, [rows]);

  const doneRows = useMemo(() => rows.filter((r) => r.task.status === "done"), [rows]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-[24px] font-extrabold leading-[1.25] text-foreground">
            My Tasks
          </h1>
          <p className="mt-1.5 text-[15px] text-muted-foreground">
            WhatsApp &amp; community hand-offs across all students. Complete each task in WhatsApp,
            then mark it done here.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-card px-3 py-2 text-[13px] font-medium text-foreground">
            <Clock className="h-4 w-4" strokeWidth={1.75} />
            {openCount} open
          </span>
          <button
            onClick={() => setShowDone((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-card px-3 py-2 text-[13px] font-medium text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
          >
            <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
            {showDone ? "Hide done" : `Show done (${doneCount})`}
          </button>
        </div>
      </div>

      {openCount === 0 && !showDone && (
        <div className="rounded-[14px] border border-border bg-card p-10 text-center">
          <ClipboardList className="mx-auto h-8 w-8 text-muted-foreground" strokeWidth={1.5} />
          <p className="mt-3 text-[15px] font-medium text-foreground">All caught up</p>
          <p className="mt-1 text-[13px] text-muted-foreground">
            No open VA tasks right now. New hand-offs from CSMs will appear here.
          </p>
        </div>
      )}

      {/* Open tasks grouped by type */}
      {openCount > 0 && (
        <div className="space-y-6">
          {VA_TASK_TYPES.map((type) => {
            const items = grouped.get(type);
            if (!items || items.length === 0) return null;
            return (
              <div key={type}>
                <div className="mb-2 flex items-center gap-2">
                  {VA_TASK_ICONS[type]}
                  <h2 className="text-[14px] font-semibold uppercase tracking-[0.04em] text-foreground">
                    {VA_TASK_LABELS[type]}
                  </h2>
                  <span className="text-[12px] font-medium text-muted-foreground">
                    · {items.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {items.map(({ task, student }) => (
                    <div key={task.id} className="rounded-[10px] border border-border bg-card p-4">
                      <div className="flex items-start justify-between gap-3">
                        <button
                          onClick={() =>
                            void navigate({ to: "/ops/student/$id", params: { id: student.id } })
                          }
                          className="text-left"
                        >
                          <span className="block text-[15px] font-semibold text-foreground hover:underline">
                            {student.name}
                          </span>
                          <span className="mt-0.5 block text-[12px] text-muted-foreground">
                            Requested by {requesterName(task.requestedBy)} ·{" "}
                            {daysSince(task.requestedAt)}d ago
                          </span>
                        </button>
                        <button
                          onClick={() => void completeVaTask(student.id, task.id)}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-[6px] border border-border bg-card px-3 py-2 text-[13px] font-medium text-foreground transition-colors hover:border-foreground"
                        >
                          <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                          Mark done
                        </button>
                      </div>
                      {task.note && (
                        <p className="mt-2 rounded-[6px] bg-secondary/40 px-3 py-2 text-[13px] text-foreground">
                          {task.note}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Done tasks (toggle) */}
      {showDone && doneRows.length > 0 && (
        <div>
          <div className="mb-2 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
            <h2 className="text-[14px] font-semibold uppercase tracking-[0.04em] text-foreground">
              Completed
            </h2>
            <span className="text-[12px] font-medium text-muted-foreground">
              · {doneRows.length}
            </span>
          </div>
          <div className="space-y-2">
            {doneRows.map(({ task, student }) => (
              <div
                key={task.id}
                className="rounded-[10px] border border-border bg-secondary/20 p-4 opacity-80"
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    onClick={() =>
                      void navigate({ to: "/ops/student/$id", params: { id: student.id } })
                    }
                    className="text-left"
                  >
                    <span className="block text-[14px] font-semibold text-foreground hover:underline">
                      {student.name}
                    </span>
                    <span className="mt-0.5 block text-[12px] text-muted-foreground">
                      {VA_TASK_LABELS[task.type]} · requested by {requesterName(task.requestedBy)} ·
                      completed {task.completedAt ? daysSince(task.completedAt) : 0}d ago
                    </span>
                  </button>
                  <span className="inline-flex items-center gap-1.5 rounded-[4px] bg-[var(--signal)]/15 px-2 py-0.5 text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--signal)]">
                    <CheckCircle2 className="h-3 w-3" strokeWidth={2} />
                    Done
                  </span>
                </div>
                {task.note && <p className="mt-2 text-[13px] text-muted-foreground">{task.note}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
