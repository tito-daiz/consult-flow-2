import type { Student, Win } from "./types";

/**
 * Pure mutation helpers for Level 3 (playbook, wins log).
 * The store calls these so it stays thin; the logic lives here.
 */

/**
 * Append a win to the student's wins log (full history — never overwrites).
 * Wins feed the CSM-side wins log for testimonials.
 */
export function applyAddWin(s: Student, week: number, text: string): Student {
  const win: Win = {
    id: `win-${Date.now()}`,
    week,
    text: text.trim(),
    at: new Date().toISOString(),
  };
  return {
    ...s,
    wins: [...(s.wins ?? []), win],
    lastActivityDate: new Date().toISOString(),
  };
}
