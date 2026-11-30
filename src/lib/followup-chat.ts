import type { Student } from "./types";

/** Send a follow-up as an in-portal chat message AND mark it sent in one
 *  atomic operation — so the message and the status can never get out of
 *  sync. The caller persists the message via the student_messages table
 *  (same as sendMessage) and persists the student diff. */
export function mutateSendFollowupInChat(
  s: Student,
  followupId: string,
  draftText: string,
): {
  student: Student;
  message: { text: string; senderId: string; senderRole: "staff"; senderName: string };
} {
  const followups = s.followups ?? [];
  const fu = followups.find((f) => f.id === followupId);
  if (!fu) {
    return { student: s, message: { text: "", senderId: "", senderRole: "staff", senderName: "" } };
  }
  const nowIso = new Date().toISOString();
  const updated: Student = {
    ...s,
    followups: followups.map((f) =>
      f.id === followupId ? { ...f, status: "sent", sentAt: nowIso } : f,
    ),
    lastActivityDate: nowIso,
  };
  return {
    student: updated,
    message: {
      text: draftText,
      senderRole: "staff",
      senderId: "",
      senderName: "",
    },
  };
}
