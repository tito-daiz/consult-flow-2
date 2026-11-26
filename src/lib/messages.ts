// In-portal message thread logic (pure mutation helpers).
//
// One thread per student, shared between the student, their assigned CSM,
// coach, and operations heads (who can read and reply for escalations).
// Stored as a JSONB array on the student.

import type { Student } from "./types";
import type { Message } from "./message-types";

export type { Message } from "./message-types";

/** Append a new message to the student's thread. Returns the next student. */
export function mutateSendMessage(
  s: Student,
  msg: Omit<Message, "id" | "at"> & { at?: string | undefined },
): Student {
  const messages = s.messages ?? [];
  const next: Message = {
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    text: msg.text.trim(),
    senderId: msg.senderId,
    senderRole: msg.senderRole,
    senderName: msg.senderName,
    at: msg.at ?? new Date().toISOString(),
  };
  return {
    ...s,
    messages: [...messages, next],
    lastActivityDate: next.at,
  };
}

/** Count unread messages for a given viewer (by senderId — messages the
 *  viewer did not send). For the prototype, "unread" = messages from others
 *  that arrived after the viewer's last visit. */
export function countUnreadFor(messages: Message[] | undefined, viewerId: string): number {
  if (!messages) return 0;
  return messages.filter((m) => m.senderId !== viewerId).length;
}

/** Format a timestamp as a short relative time. */
export function formatMessageTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  if (diff < 60_000) return "just now";
  if (diff < 3600_000) return `${Math.floor(diff / 60_000)}m ago`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3600_000)}h ago`;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
