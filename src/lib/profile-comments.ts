/** Profile comments (Step 5 of the leadership roles plan).
 *
 * ClickUp-style comments on a student record. A head (Head of CSMs or Head
 * Coach) can comment on a student in their team's caseload — on the record
 * generally, or on a specific piece of work (e.g. "on homework week 4").
 *
 * Stored as a JSONB array on the student.
 */
export interface ProfileComment {
  id: string;
  /** The comment text. */
  text: string;
  /** Staff id of the commenter. */
  by: string;
  /** Display name of the commenter. */
  byName: string;
  /** Role of the commenter (for display). */
  byRole: string;
  /** When the comment was posted (ISO). */
  at: string;
  /** Optional target label, e.g. "Homework · Week 4". */
  target?: string | undefined;
}
