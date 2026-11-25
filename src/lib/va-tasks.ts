import type { Student, VaTaskType } from "./types";

/**
 * VA task board mutations (guidebook item 17).
 * Kept in a focused module so student-mutations.ts stays manageable.
 * The store calls these so it stays thin; the logic lives here.
 * Each function takes the current student and returns the next student.
 */

/** Create a VA hand-off task (create group, remove/restore access, close group). */
export function mutateCreateVaTask(
  s: Student,
  type: VaTaskType,
  requestedBy: string,
  note?: string,
): Student {
  const tasks = s.vaTasks ?? [];
  return {
    ...s,
    vaTasks: [
      ...tasks,
      {
        id: `vt-${Date.now()}`,
        type,
        status: "open" as const,
        requestedBy,
        requestedAt: new Date().toISOString(),
        note: note?.trim() || undefined,
      },
    ],
    lastActivityDate: new Date().toISOString(),
  };
}

/** Mark a VA task as done. */
export function mutateCompleteVaTask(s: Student, taskId: string): Student {
  const tasks = s.vaTasks ?? [];
  return {
    ...s,
    vaTasks: tasks.map((t) =>
      t.id === taskId
        ? { ...t, status: "done" as const, completedAt: new Date().toISOString() }
        : t,
    ),
    lastActivityDate: new Date().toISOString(),
  };
}
