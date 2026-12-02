import { useState, useRef, useEffect, useMemo } from "react";
import { Send, MessageSquare, Loader2 } from "lucide-react";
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
    .filter(Boolean)
    .slice(0, 2)
    .join("");

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x.getTime();
}

function dayLabel(iso: string): string {
  const d = new Date(iso);
  const today = startOfDay(new Date());
  const diffDays = Math.round((today - startOfDay(d)) / 86_400_000);
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return d.toLocaleDateString(undefined, { weekday: "long" });
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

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
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages.length]);

  const isStaffView = variant === "staff";

  // Group messages into day buckets for date separators.
  const grouped = useMemo(() => {
    const out: { day: string; items: Message[] }[] = [];
    for (const msg of messages) {
      const label = dayLabel(msg.at);
      const last = out[out.length - 1];
      if (last && last.day === label) last.items.push(msg);
      else out.push({ day: label, items: [msg] });
    }
    return out;
  }, [messages]);

  if (!student) return null;

  const handleSend = async () => {
    const text = draft.trim();
    if (!text || !user || sending) return;
    setSending(true);
    try {
      const senderId = isStaffView
        ? (user.staffId ?? user.id ?? "")
        : (user.studentId ?? studentId);
      const senderRole: "student" | "staff" = isStaffView ? "staff" : "student";
      await sendMessage(studentId, text, senderId, senderRole, user.name);
      setDraft("");
    } finally {
      setSending(false);
    }
  };

  const headerTitle = isStaffView ? student.name : t("support.team", "Your coach & CSM team");
  const headerSub = isStaffView ? t("support.studentLabel", "Student") : t("support.responseTime");

  return (
    <div className="overflow-hidden rounded-[18px] border border-border bg-card shadow-sm">
      {/* Sticky conversation header */}
      <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-border bg-secondary/60 px-5 py-3.5 backdrop-blur-sm">
        <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink text-[14px] font-semibold text-[var(--lime)]">
          {isStaffView ? (
            initials(student.name)
          ) : (
            <MessageSquare className="h-4 w-4" strokeWidth={1.75} />
          )}
          <span className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-card bg-[var(--success)]" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[15px] font-semibold text-foreground">{headerTitle}</div>
          <div className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
            {isStaffView && (
              <span className="rounded-[4px] bg-accent px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-accent-foreground">
                {headerSub}
              </span>
            )}
            <span className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--success)]" />
              {t("support.activeNow", "Active now")}
            </span>
          </div>
        </div>
      </div>

      {/* Messages list */}
      <div
        ref={scrollRef}
        role="log"
        aria-live="polite"
        className="max-h-[420px] space-y-1.5 overflow-y-auto bg-background px-4 py-5"
      >
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-secondary">
              <MessageSquare className="h-6 w-6 text-muted-foreground" strokeWidth={1.5} />
            </div>
            <p className="text-[14px] font-medium text-foreground">
              {t("support.startConversation", "Start the conversation")}
            </p>
            <p className="mt-1 max-w-[260px] text-[13px] text-muted-foreground">
              {t("support.noMessages")}
            </p>
          </div>
        ) : (
          grouped.map((group) => (
            <div key={group.day} className="space-y-1.5">
              {/* Date separator */}
              <div className="flex items-center justify-center py-2.5">
                <span className="rounded-full bg-secondary px-3 py-1 text-[11px] font-medium text-muted-foreground">
                  {group.day}
                </span>
              </div>
              {group.items.map((msg) => (
                <MessageBubble
                  key={msg.id}
                  msg={msg}
                  isStaffView={isStaffView}
                  currentUserId={user?.id ?? ""}
                />
              ))}
            </div>
          ))
        )}
      </div>

      {/* Compose bar pinned to bottom */}
      <div className="border-t border-border bg-card px-4 py-3.5">
        <div
          className="flex items-end gap-2 rounded-[14px] border border-border bg-background p-1.5 transition-colors focus-within:border-foreground focus-within:ring-1 focus-within:ring-foreground/20"
          dir={isRTL ? "rtl" : "ltr"}
        >
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={t("support.placeholder")}
            rows={1}
            aria-label={t("support.placeholder")}
            className="max-h-[120px] flex-1 resize-none bg-transparent px-3 py-2.5 text-[14px] leading-relaxed text-foreground outline-none placeholder:text-muted-foreground"
            style={{ minHeight: "42px" }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void handleSend();
              }
            }}
          />
          <button
            type="button"
            onClick={() => void handleSend()}
            disabled={!draft.trim() || sending}
            aria-label={t("support.send")}
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all",
              draft.trim() && !sending
                ? "bg-ink text-[var(--lime)] shadow-sm hover:bg-[var(--ink-hover)] active:scale-90"
                : "bg-secondary text-muted-foreground",
            )}
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} />
            ) : (
              <Send className="h-[18px] w-[18px]" strokeWidth={2} />
            )}
          </button>
        </div>
        <div className="mt-2 flex items-center justify-between px-1">
          <p className="text-[11px] text-muted-foreground">{t("support.privacyNotice")}</p>
          <p className="text-[11px] text-muted-foreground">
            <kbd className="rounded border border-border bg-secondary px-1 text-[10px]">Enter</kbd>{" "}
            {t("support.toSend", "to send")}
          </p>
        </div>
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
  // In staff view, flag whether this message is from the student (not staff).
  const fromStudent = msg.senderRole === "student";

  return (
    <div className={cn("flex gap-2", isOwn ? "justify-end" : "justify-start")}>
      {/* Avatar only on the OTHER person's messages — own messages sit flush with no avatar (Messenger style) */}
      {!isOwn && (
        <div
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center self-end rounded-full text-[11px] font-semibold",
            fromStudent && isStaffView
              ? "bg-accent text-accent-foreground"
              : "bg-secondary text-foreground",
          )}
        >
          {initials(msg.senderName)}
        </div>
      )}
      <div className={cn("flex max-w-[78%] flex-col", isOwn ? "items-end" : "items-start")}>
        <div className="flex items-baseline gap-2 px-1">
          <span className="text-[12px] font-semibold text-foreground">
            {isOwn ? t("support.you") : msg.senderName}
          </span>
          {isStaffView && !isOwn && fromStudent && (
            <span className="rounded-[3px] bg-accent px-1 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-accent-foreground">
              {t("support.studentLabel", "Student")}
            </span>
          )}
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {formatMessageTime(msg.at)}
          </span>
        </div>
        {/* Bubble with a tail pointing toward the sender */}
        <div className="relative mt-1">
          {/* Tail */}
          {isOwn ? (
            <span
              className="absolute -right-[5px] bottom-0 h-0 w-0"
              style={{
                borderBottom: "8px solid var(--ink)",
                borderRight: "8px solid transparent",
              }}
            />
          ) : (
            <span
              className={cn(
                "absolute -left-[5px] bottom-0 h-0 w-0",
                fromStudent && isStaffView ? "" : "",
              )}
              style={{
                borderBottom: "8px solid",
                borderBottomColor:
                  fromStudent && isStaffView ? "var(--accent)" : "var(--secondary)",
                borderLeft: "8px solid transparent",
              }}
            />
          )}
          <p
            className={cn(
              "relative rounded-[16px] px-3.5 py-2.5 text-[14px] leading-relaxed",
              isOwn
                ? "rounded-br-[4px] bg-ink text-[var(--lime)]"
                : fromStudent && isStaffView
                  ? "rounded-bl-[4px] border border-accent/40 bg-accent/15 text-foreground"
                  : "rounded-bl-[4px] bg-secondary text-foreground",
            )}
          >
            {msg.text}
          </p>
        </div>
      </div>
    </div>
  );
}
