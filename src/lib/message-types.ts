/** A single message in the in-portal thread (shared between student, CSM,
 *  coach, and operations heads). Stored as a JSONB array on the student. */
export interface Message {
  id: string;
  /** The message body (plain text). */
  text: string;
  /** Who sent it: the student id or a staff id. */
  senderId: string;
  /** Whether the sender is the student or a staff member. */
  senderRole: "student" | "staff";
  /** Cached sender display name (so we don't need a join to render). */
  senderName: string;
  /** When the message was sent (ISO). */
  at: string;
}
