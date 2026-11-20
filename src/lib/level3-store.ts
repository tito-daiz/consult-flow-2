import type { Student, Milestone } from "./types";

/**
 * Pure mutation helpers for Level 3 (playbook, milestones, weekly reflection).
 * The store calls these so it stays thin; the logic lives here.
 */

export function applyAddMilestone(s: Student, label: string): Student {
  const ms: Milestone = {
    id: `ms-${Date.now()}`,
    label: label.trim(),
    done: false,
    createdAt: new Date().toISOString(),
  };
  return {
    ...s,
    milestones: [...(s.milestones ?? []), ms],
    lastActivityDate: new Date().toISOString(),
  };
}

export function applyToggleMilestone(s: Student, milestoneId: string): Student {
  const milestones = (s.milestones ?? []).map((m) =>
    m.id === milestoneId
      ? {
          ...m,
          done: !m.done,
          completedAt: !m.done ? new Date().toISOString() : undefined,
        }
      : m,
  );
  return { ...s, milestones, lastActivityDate: new Date().toISOString() };
}

export function applyRemoveMilestone(s: Student, milestoneId: string): Student {
  return {
    ...s,
    milestones: (s.milestones ?? []).filter((m) => m.id !== milestoneId),
    lastActivityDate: new Date().toISOString(),
  };
}

export function applySaveWeeklyReflection(
  s: Student,
  week: number,
  reflection: string,
): Student {
  const hw = s.homework[week];
  if (!hw) return s;
  return {
    ...s,
    homework: {
      ...s.homework,
      [week]: { ...hw, weeklyReflection: reflection.trim() },
    },
    lastActivityDate: new Date().toISOString(),
  };
}