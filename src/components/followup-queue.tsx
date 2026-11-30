import { useMemo, useState } from "react";
import {
  MessageSquare,
  Send,
  CheckCircle2,
  XCircle,
  Clock,
  Copy,
  MessagesSquare,
} from "lucide-react";
import { toast } from "sonner";
import { useStore } from "@/lib/store";
import {
  studentFollowups,
  replyPromptDue,
  replyGapCount,
  type FollowupKind,
} from "@/lib/followups";
import { fillTemplate } from "@/lib/message-templates";
import type { Student, Followup } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Twice-weekly follow-up queue (guidebook section 05).
 *
 * Shows each student's draft follow-ups (ready to send), sent follow-ups
 * awaiting a reply (48-hour prompt), and the reply-gap count.
 */
export function FollowupQueue({ students }: { students: Student[] }) {
  const { sendFollowup, sendFollowupInChat, recordReply, allStaff } = useStore();

  const staffName = (id: string) => allStaff.find((s) => s.id === id)?.name ?? "";

  const withFollowups = useMemo(
    () =>
      students
        .map((s) => ({ student: s, followups: studentFollowups(s) }))
        .filter((x) => x.followups.length > 0),
    [students],
  );

  if (withFollowups.length === 0) {
    return (
      <div className="rounded-[14px] border border-border bg-card p-6">
        <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
          Twice-weekly follow-ups
        </h2>
        <p className="mt-1 text-[13px] text-muted-foreground">
          No follow-ups yet. They appear when a coach logs session notes (after-session) or 48 hours
          before the next booked session (before-next).
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-[28px] font-extrabold leading-tight text-foreground">
          Twice-weekly follow-ups
        </h1>
        <p className="mt-1 text-[15px] text-muted-foreground">
          Send the draft, then check whether the student replied within 48 hours. Reply gaps feed
          the communication health signal.
        </p>
      </div>

      <div className="space-y-4">
        {withFollowups.map(({ student, followups }) => (
          <StudentFollowupCard
            key={student.id}
            student={student}
            followups={followups}
            coachName={staffName(student.coachId)}
            onSend={(fuId) => void sendFollowup(student.id, fuId)}
            onSendInChat={(fuId, draft) => void sendFollowupInChat(student.id, fuId, draft)}
            onRecord={(fuId, replied, note) => void recordReply(student.id, fuId, replied, note)}
          />
        ))}
      </div>
    </div>
  );
}

function StudentFollowupCard({
  student,
  followups,
  coachName,
  onSend,
  onSendInChat,
  onRecord,
}: {
  student: Student;
  followups: Followup[];
  coachName: string;
  onSend: (followupId: string) => void;
  onSendInChat: (followupId: string, draft: string) => void;
  onRecord: (followupId: string, replied: boolean, note?: string) => void;
}) {
  const gaps = replyGapCount(student);

  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-[16px] font-semibold text-foreground">{student.name}</h3>
          <p className="text-[13px] text-muted-foreground">
            Week {student.currentWeek} · Coach {coachName.split(" ")[0]}
          </p>
        </div>
        {gaps > 0 && (
          <span
            className={cn(
              "rounded-[6px] px-2 py-0.5 text-[12px] font-medium",
              gaps >= 2
                ? "bg-[var(--danger)]/10 text-[var(--danger)]"
                : "bg-secondary text-foreground",
            )}
          >
            {gaps} reply gap{gaps !== 1 ? "s" : ""}
          </span>
        )}
      </div>

      <div className="space-y-3">
        {followups.map((fu) => (
          <FollowupRow
            key={fu.id}
            followup={fu}
            student={student}
            coachName={coachName}
            onSend={() => onSend(fu.id)}
            onSendInChat={(draft) => onSendInChat(fu.id, draft)}
            onRecord={(replied, note) => onRecord(fu.id, replied, note)}
          />
        ))}
      </div>
    </div>
  );
}

function FollowupRow({
  followup,
  student,
  coachName,
  onSend,
  onSendInChat,
  onRecord,
}: {
  followup: Followup;
  student: Student;
  coachName: string;
  onSend: () => void;
  onSendInChat: (draft: string) => void;
  onRecord: (replied: boolean, note?: string) => void;
}) {
  const [showReply, setShowReply] = useState(false);
  const [note, setNote] = useState("");

  const kindLabel = followup.kind === "after_session" ? "After session" : "Before next session";

  // Build the Saudi Arabic draft from the template
  const draftText = useMemo(() => {
    const fields: Record<string, string | number> = {
      studentName: student.name.split(" ")[0] ?? "",
      coachName: coachName.split(" ")[0] ?? "",
      csmName: "CSM",
      weekNumber: student.currentWeek,
      nextSessionDate: followup.kind === "before_next" ? "قريباً" : "",
      task: "راجع مهامك الأسبوعية",
    };
    const templateId =
      followup.kind === "after_session" ? "tpl-twice-weekly-after" : "tpl-twice-weekly-before";
    // Use the seed template text directly
    return fillTemplate(getTemplateBody(templateId), fields);
  }, [followup.kind, student.name, coachName, student.currentWeek]);

  const statusMeta = STATUS_META[followup.status];
  const replyDue = replyPromptDue(followup);

  return (
    <div
      className={cn(
        "rounded-[10px] border p-4",
        followup.status === "no_reply"
          ? "border-[var(--danger)]/30 bg-[var(--danger)]/5"
          : followup.status === "replied"
            ? "border-border bg-secondary/20"
            : "border-border bg-card",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className={cn(
              "mt-0.5 flex h-7 w-7 flex-none items-center justify-center rounded-[6px] border",
              statusMeta.iconClass,
            )}
            aria-hidden
          >
            <statusMeta.icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-[15px] font-semibold text-foreground">{kindLabel}</span>
              <span className="text-[12px] font-medium uppercase tracking-[0.04em] text-muted-foreground">
                Week {followup.sessionWeek}
              </span>
            </div>
            {followup.sentAt && (
              <p className="mt-0.5 text-[13px] text-muted-foreground">
                Sent{" "}
                {new Date(followup.sentAt).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                })}
                {followup.status === "no_reply" && " · no reply"}
                {followup.status === "replied" && " · replied"}
              </p>
            )}
          </div>
        </div>
        <span
          className={cn(
            "flex-none rounded-[6px] px-2 py-0.5 text-[12px] font-medium uppercase tracking-[0.04em]",
            statusMeta.badgeClass,
          )}
        >
          {statusMeta.label}
        </span>
      </div>

      {/* Draft text — shown for draft and sent */}
      {(followup.status === "draft" || followup.status === "sent") && (
        <div className="mt-3 rounded-[8px] border border-border bg-secondary/30 p-3">
          <p className="mb-2 text-[12px] font-medium uppercase tracking-[0.04em] text-muted-foreground">
            Saudi Arabic draft
          </p>
          <p
            dir="rtl"
            className="whitespace-pre-wrap text-[14px] leading-relaxed text-foreground"
            style={{ fontFamily: "var(--font-arabic, inherit)" }}
          >
            {draftText}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {followup.status === "draft" && (
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(draftText).catch(() => {});
                  toast.success("Draft copied to clipboard");
                }}
                className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-card px-3 py-2 text-[13px] font-medium text-foreground transition-colors hover:border-foreground"
              >
                <Copy className="h-4 w-4" strokeWidth={1.75} />
                Copy
              </button>
            )}
            {followup.status === "draft" && (
              <button
                onClick={() => {
                  onSend();
                  toast.success("Marked as sent");
                }}
                className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-card px-3 py-2 text-[13px] font-medium text-foreground transition-colors hover:border-foreground"
              >
                <Send className="h-4 w-4" strokeWidth={1.75} />
                Mark as sent
              </button>
            )}
            {followup.status === "draft" && (
              <button
                onClick={() => {
                  onSendInChat(draftText);
                  toast.success("Sent in chat");
                }}
                className="inline-flex items-center gap-1.5 rounded-[6px] border border-foreground bg-foreground px-3 py-2 text-[13px] font-medium text-background transition-colors hover:bg-foreground/90"
              >
                <MessagesSquare className="h-4 w-4" strokeWidth={1.75} />
                Send in chat
              </button>
            )}
          </div>
        </div>
      )}

      {/* 48-hour reply prompt */}
      {replyDue && (
        <div className="mt-3 border-t border-border pt-3">
          {!showReply ? (
            <button
              onClick={() => setShowReply(true)}
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-card px-3 py-2 text-[13px] font-medium text-foreground transition-colors hover:border-foreground"
            >
              <Clock className="h-4 w-4" strokeWidth={1.75} />
              Did they reply within 48 hours?
            </button>
          ) : (
            <div className="space-y-2">
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional note…"
                className="block w-full rounded-[6px] border border-border bg-card px-3 py-2 text-[14px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none"
              />
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    onRecord(true, note || undefined);
                    setShowReply(false);
                    setNote("");
                    toast.success("Marked as replied");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--signal)]/40 bg-[var(--signal)]/10 px-3 py-2 text-[13px] font-medium text-foreground transition-colors hover:bg-[var(--signal)]/20"
                >
                  <CheckCircle2
                    className="h-4 w-4"
                    strokeWidth={1.75}
                    style={{ color: "var(--signal)" }}
                  />
                  Yes, replied
                </button>
                <button
                  onClick={() => {
                    onRecord(false, note || undefined);
                    setShowReply(false);
                    setNote("");
                    toast.success("Marked as no reply");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--danger)]/40 bg-[var(--danger)]/8 px-3 py-2 text-[13px] font-medium text-[var(--danger)] transition-colors hover:bg-[var(--danger)]/15"
                >
                  <XCircle className="h-4 w-4" strokeWidth={1.75} />
                  No reply
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const STATUS_META: Record<
  Followup["status"],
  { icon: typeof Clock; label: string; iconClass: string; badgeClass: string }
> = {
  draft: {
    icon: MessageSquare,
    label: "Draft",
    iconClass: "border-border text-muted-foreground",
    badgeClass: "bg-secondary text-foreground",
  },
  sent: {
    icon: Send,
    label: "Sent",
    iconClass: "border-border text-foreground",
    badgeClass: "bg-secondary text-foreground",
  },
  replied: {
    icon: CheckCircle2,
    label: "Replied",
    iconClass: "border-[var(--signal)]/40 text-[var(--signal)]",
    badgeClass: "bg-[var(--signal)]/15 text-[var(--signal)]",
  },
  no_reply: {
    icon: XCircle,
    label: "No reply",
    iconClass: "border-[var(--danger)]/40 text-[var(--danger)]",
    badgeClass: "bg-[var(--danger)]/10 text-[var(--danger)]",
  },
};

// Pull the Arabic body from the seed templates by id.
function getTemplateBody(id: string): string {
  // Lazy import to avoid circular deps at module scope
  const { SEED_TEMPLATES } = require("./message-templates");
  const tpl = (SEED_TEMPLATES as { id: string; arabicText: string }[]).find((t) => t.id === id);
  return tpl?.arabicText ?? "";
}
