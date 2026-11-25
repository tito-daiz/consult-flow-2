/**
 * Group session mutation (guidebook item 19).
 * Pure helper — takes a student, returns the next student.
 */
import type { Student } from "./types";
import type { GroupSession } from "./group-sessions";

export function mutateLogGroupSession(
  s: Student,
  session: {
    week: number;
    date: string;
    title?: string | undefined;
    attendees: string[];
    loggedBy: string;
  },
): Student {
  const gs: GroupSession = {
    id: `gs-${Date.now()}-${session.week}`,
    week: session.week,
    date: session.date,
    title: session.title?.trim() || undefined,
    attendees: session.attendees,
    loggedBy: session.loggedBy,
    loggedAt: new Date().toISOString(),
  };
  const existing = s.groupSessions ?? [];
  // Replace any session for the same week (one group session per week).
  const filtered = existing.filter((g) => g.week !== session.week);
  return {
    ...s,
    groupSessions: [...filtered, gs].sort((a, b) => a.week - b.week),
    lastActivityDate: new Date().toISOString(),
  };
}
