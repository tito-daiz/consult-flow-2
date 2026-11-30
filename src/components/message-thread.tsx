import { useState, useRef, useEffect } from "react";
import { Send, MessageSquare } from "lucide-react";
import { useStore } from "@/lib/store";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { formatMessageTime } from "@/lib/messages";
import type { Message } from "@/lib/message-types";
import { cn } from "@/lib/utils";

const initials = (name: string) =>
  name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");

export function MessageThread({
  studentId,
  variant = "student",
}: {
  studentId: string;
  /** "student" = student view (right-aligned for self); "staff" = staff view */
  variant?: "student" | "staff";
}) {
  const { getStudent, sendMessage } = useStore();
  const { user } = useAuth();
  const { t, isRTL } = useI18n();
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const student = getStudent(studentId);
  const messages = student?.messages ?? [];

  // Auto-scroll to bottom when new messages arrive.
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length]);

  if (!student) return null;

  const handleSend = async () => {
    const text = draft.trim();
    if (!text || !user) return;
    setSending(true);
    try {
      const senderId =
        variant === "student" ? (user.studentId ?? studentId) : (user.staffId ?? user.id ?? "");
      const senderRole: "student" | "staff" = variant === "student" ? "student" : "staff";
      await sendMessage(studentId, text, senderId, senderRole, user.name);
      setDraft("");
    } finally {
      setSending(false);
    }
  };

  const isStaffView = variant === "staff";

  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="mb-4 flex items-center gap-2">
        <MessageSquare className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
        <div className="section-label">{t("support.inbox")}</div>
      </div>

      {/* Messages list */}
      <div
        ref={scrollRef}
        className="mb-4 max-h-[320px] space-y-3 overflow-y-auto rounded-[10px] border border-border bg-background p-4"
      >
        {messages.length === 0 ? (
          <p className="py-8 text-center text-[14px] text-muted-foreground">
            {t("support.noMessages")}
          </p>
        ) : (
          messages.map((msg) => (
            <MessageBubble
              key={msg.id}
              msg={msg}
              isStaffView={isStaffView}
              currentUserId={user?.id ?? ""}
            />
          ))
        )}
      </div>

      {/* Privacy notice */}
      <p className="mb-3 rounded-[8px] border border-border bg-secondary/40 px-3.5 py-2 text-[11px] text-muted-foreground">
        {t("support.privacyNotice")}
      </p>

      {/* Compose */}
      <p className="mb-2 text-[12px] text-muted-foreground">{t("support.responseTime")}</p>
      <div className="flex items-end gap-2">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={t("support.placeholder")}
          rows={2}
          className="flex-1 resize-none rounded-[10px] border border-border bg-background px-3.5 py-2.5 text-[14px] text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-foreground"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void handleSend();
            }
          }}
          dir={isRTL ? "rtl" : "ltr"}
        />
        <button
          onClick={() => void handleSend()}
          disabled={!draft.trim() || sending}
          className="btn-primary flex items-center gap-1.5 px-4 py-2.5 disabled:opacity-40"
        >
          <Send className="h-4 w-4" strokeWidth={1.75} />
          {t("support.send")}
        </button>
      </div>
    </div>
  );
}

function MessageBubble({
  msg,
  isStaffView,
  currentUserId,
}: {
  msg: Message;
  isStaffView: boolean;
  currentUserId: string;
}) {
  const { t } = useI18n();

  // In student view, the student's own messages are right-aligned.
  // In staff view, the staff member's own messages are right-aligned.
  const isOwn = isStaffView ? msg.senderId === currentUserId : msg.senderRole === "student";

  return (
    <div className={cn("flex gap-2.5", isOwn ? "flex-row-reverse" : "flex-row")}>
      <div
        className={cn(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
          isOwn ? "bg-accent text-foreground" : "bg-secondary text-foreground",
        )}
      >
        {initials(msg.senderName)}
      </div>
      <div className={cn("max-w-[75%]", isOwn ? "items-end" : "items-start")}>
        <div className="flex items-baseline gap-2">
          <span className="text-[12px] font-semibold text-foreground">
            {isOwn ? t("support.you") : msg.senderName}
          </span>
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {formatMessageTime(msg.at)}
          </span>
        </div>
        <p
          className={cn(
            "mt-1 rounded-[10px] px-3.5 py-2 text-[14px] leading-relaxed",
            isOwn ? "bg-accent text-foreground" : "bg-secondary text-foreground",
          )}
        >
          {msg.text}
        </p>
      </div>
    </div>
  );
}
