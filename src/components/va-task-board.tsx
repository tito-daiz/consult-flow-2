import { useState } from "react";
import { CheckCircle2, Users, UserMinus, UserPlus, XCircle, Clock } from "lucide-react";
import { useStore } from "@/lib/store";
import {
  VA_TASK_LABELS,
  type VaTaskType,
  type VaTask,
  type Student,
  type Staff,
} from "@/lib/types";
import type { AuthRole } from "@/lib/auth";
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

/**
 * VA task board (guidebook item 17).
 * Hand-offs for the VA: create the private WhatsApp group, remove or restore
 * community access, close the group. Each task links to the student, shows
 * who requested it, and records when it was completed.
 *
 * CSMs and leadership create tasks; the VA (or any internal role) marks them
 * done. Tasks are stored as JSONB on the student.
 */
export function VaTaskBoard({
  student,
  staff,
  role,
  currentStaffId,
}: {
  student: Student;
  staff: Staff[];
  role: AuthRole;
  currentStaffId: string;
}) {
  const { createVaTask, completeVaTask } = useStore();
  const tasks: VaTask[] = student.vaTasks ?? [];
  const openTasks = tasks.filter((t) => t.status === "open");
  const doneTasks = tasks.filter((t) => t.status === "done");
  const [creating, setCreating] = useState(false);
  const [note, setNote] = useState("");
  const [selectedType, setSelectedType] = useState<VaTaskType>("create_group");

  const canCreate = role === "csm" || role === "leadership";

  const handleCreate = () => {
    void createVaTask(student.id, selectedType, currentStaffId, note.trim() || undefined);
    setNote("");
    setCreating(false);
  };

  const requesterName = (id: string) => staff.find((s) => s.id === id)?.name ?? "Staff";

  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="section-label mb-1">VA task board</div>
      <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
        WhatsApp & community hand-offs
      </h2>
      <p className="mt-1 text-[13px] text-muted-foreground">
        Tasks for the VA to set up or change the student's private WhatsApp group and community
        access. The VA completes these in WhatsApp — the system tracks them here.
      </p>

      {canCreate && (
        <div className="mt-4">
          {creating ? (
            <div className="space-y-3 rounded-[8px] border border-border bg-secondary/20 p-4">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {VA_TASK_TYPES.map((t) => (
                  <button
                    key={t}
                    onClick={() => setSelectedType(t)}
                    className={cn(
                      "flex items-center gap-2 rounded-[6px] border px-3 py-2 text-left text-[13px] font-medium transition-colors",
                      selectedType === t
                        ? "border-foreground bg-card text-foreground"
                        : "border-border bg-card text-muted-foreground hover:border-foreground",
                    )}
                  >
                    {VA_TASK_ICONS[t]}
                    {VA_TASK_LABELS[t]}
                  </button>
                ))}
              </div>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional note for the VA (e.g. 'Student paid — restore access')"
                rows={2}
                className="block w-full rounded-[6px] border border-border bg-card px-3 py-2 text-[14px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none"
              />
              <div className="flex gap-2">
                <button onClick={handleCreate} className="btn-primary">
                  Create task
                </button>
                <button
                  onClick={() => {
                    setCreating(false);
                    setNote("");
                  }}
                  className="rounded-[6px] border border-border px-3 py-2 text-[13px] font-medium text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setCreating(true)}
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-card px-3 py-2 text-[13px] font-medium text-foreground transition-colors hover:border-foreground"
            >
              <Users className="h-4 w-4" strokeWidth={1.75} />
              Request VA task
            </button>
          )}
        </div>
      )}

      {tasks.length === 0 && !creating && (
        <p className="mt-4 text-[13px] text-muted-foreground">No VA tasks yet.</p>
      )}

      {openTasks.length > 0 && (
        <div className="mt-4 space-y-2">
          <div className="text-[12px] font-medium uppercase tracking-[0.04em] text-muted-foreground">
            Open · {openTasks.length}
          </div>
          {openTasks.map((t) => (
            <div key={t.id} className="rounded-[8px] border border-border p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  {VA_TASK_ICONS[t.type]}
                  <span className="text-[14px] font-semibold text-foreground">
                    {VA_TASK_LABELS[t.type]}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-[4px] bg-secondary px-2 py-0.5 text-[11px] font-medium uppercase tracking-[0.04em] text-muted-foreground">
                  <Clock className="h-3 w-3" strokeWidth={2} />
                  Open
                </span>
              </div>
              <div className="mt-2 text-[12px] text-muted-foreground">
                Requested by {requesterName(t.requestedBy)} · {daysSince(t.requestedAt)}d ago
              </div>
              {t.note && <p className="mt-1 text-[13px] text-foreground">{t.note}</p>}
              <button
                onClick={() => void completeVaTask(student.id, t.id)}
                className="mt-3 inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-card px-3 py-2 text-[13px] font-medium text-foreground transition-colors hover:border-foreground"
              >
                <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                Mark done
              </button>
            </div>
          ))}
        </div>
      )}

      {doneTasks.length > 0 && (
        <div className="mt-4 space-y-2">
          <div className="text-[12px] font-medium uppercase tracking-[0.04em] text-muted-foreground">
            Done · {doneTasks.length}
          </div>
          {doneTasks.map((t) => (
            <div
              key={t.id}
              className="rounded-[8px] border border-border bg-secondary/20 p-4 opacity-80"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  {VA_TASK_ICONS[t.type]}
                  <span className="text-[14px] font-semibold text-foreground">
                    {VA_TASK_LABELS[t.type]}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-[4px] bg-[var(--signal)]/15 px-2 py-0.5 text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--signal)]">
                  <CheckCircle2 className="h-3 w-3" strokeWidth={2} />
                  Done
                </span>
              </div>
              <div className="mt-2 text-[12px] text-muted-foreground">
                Requested by {requesterName(t.requestedBy)} · completed{" "}
                {t.completedAt ? daysSince(t.completedAt) : 0}d ago
              </div>
              {t.note && <p className="mt-1 text-[13px] text-muted-foreground">{t.note}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
