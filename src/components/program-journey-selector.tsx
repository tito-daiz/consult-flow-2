import { useState } from "react";
import {
  CheckCircle2,
  Users,
  MessageCircle,
  Lock,
  ShieldAlert,
  Award,
  GraduationCap,
  XCircle,
  Pause,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { Student, ProgramStatus } from "@/lib/types";
import { PROGRAM_STATUS_LABELS, PROGRAM_STATUS_EFFECTS } from "@/lib/types";
import type { AuthRole } from "@/lib/auth";

/**
 * Program journey selector — the guidebook's distinct journeys.
 *
 * CSMs and leadership can change the status. The selector shows what each
 * status means for the private WhatsApp group, community access, and portal
 * access. It blocks the graduation/cancellation closure flow for anyone who
 * isn't in the right state.
 */
export function ProgramJourneySelector({ student, role }: { student: Student; role: AuthRole }) {
  const { setProgramStatus } = useStore();
  const [saving, setSaving] = useState<string | null>(null);

  const canEdit = role === "csm" || role === "leadership";
  const effect = PROGRAM_STATUS_EFFECTS[student.programStatus];

  const statuses: ProgramStatus[] = [
    "active",
    "paused",
    "paused_payment",
    "graduated",
    "additional_support",
    "cancelled_refunded",
  ];

  const handleChange = async (status: ProgramStatus) => {
    if (status === student.programStatus) return;
    setSaving(status);
    try {
      // Paused statuses carry forward the existing pausedUntil if set.
      const until =
        status === "paused" || status === "paused_payment"
          ? (student.pausedUntil ?? undefined)
          : undefined;
      await setProgramStatus(student.id, status, until);
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="mb-4">
        <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
          Program journey
        </h2>
        <p className="text-[13px] text-muted-foreground">
          Where {student.name.split(" ")[0]} is in the program lifecycle.
        </p>
      </div>

      {/* Current status badge */}
      <div className="mb-4 flex items-center gap-2">
        <StatusIcon status={student.programStatus} />
        <span className="text-[15px] font-semibold text-foreground">
          {PROGRAM_STATUS_LABELS[student.programStatus]}
        </span>
        <span className="text-[13px] text-muted-foreground">{effect.description}</span>
      </div>

      {/* Access effects */}
      <div className="mb-4 grid grid-cols-3 gap-2 text-[13px]">
        <AccessChip
          icon={<MessageCircle className="h-3.5 w-3.5" strokeWidth={1.75} />}
          label="Private group"
          open={effect.groupOpen}
        />
        <AccessChip
          icon={<Users className="h-3.5 w-3.5" strokeWidth={1.75} />}
          label="Community"
          open={effect.communityAccess}
        />
        <AccessChip
          icon={<Lock className="h-3.5 w-3.5" strokeWidth={1.75} />}
          label="Portal"
          open={effect.portalAccess}
        />
      </div>

      {/* Selector */}
      {canEdit && (
        <div className="flex flex-wrap gap-1.5">
          {statuses.map((status) => {
            const isCurrent = status === student.programStatus;
            const isSaving = saving === status;
            return (
              <button
                key={status}
                onClick={() => void handleChange(status)}
                disabled={isSaving}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-[6px] border px-3 py-1.5 text-[13px] font-medium transition-colors",
                  isCurrent
                    ? "border-foreground bg-secondary text-foreground"
                    : "border-border text-muted-foreground hover:border-foreground hover:text-foreground",
                  isSaving && "opacity-50",
                )}
              >
                {isCurrent && <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />}
                {PROGRAM_STATUS_LABELS[status]}
              </button>
            );
          })}
        </div>
      )}

      {/* Guard warning for graduation / closure when not eligible */}
      {student.programStatus !== "graduated" &&
        student.programStatus !== "cancelled_refunded" &&
        student.programStatus !== "complete" && (
          <div className="mt-4 flex items-start gap-2 rounded-[8px] border border-border bg-secondary/40 p-3 text-[12px] text-muted-foreground">
            <ShieldAlert className="mt-0.5 h-4 w-4 flex-none" strokeWidth={1.75} />
            <span>
              The graduation closure message and group-closure task are only available when the
              status is <strong className="text-foreground">Graduated</strong>. The student
              continues to receive support until then.
            </span>
          </div>
        )}
    </div>
  );
}

function StatusIcon({ status }: { status: ProgramStatus }) {
  const cls = "h-4 w-4";
  switch (status) {
    case "active":
      return <CheckCircle2 className={cls} strokeWidth={1.75} />;
    case "paused":
    case "paused_payment":
      return <Pause className={cls} strokeWidth={1.75} />;
    case "graduated":
      return <GraduationCap className={cls} strokeWidth={1.75} />;
    case "additional_support":
      return <ShieldAlert className={cls} strokeWidth={1.75} />;
    case "cancelled_refunded":
      return <XCircle className={cls} strokeWidth={1.75} />;
    case "complete":
      return <Award className={cls} strokeWidth={1.75} />;
  }
}

function AccessChip({
  icon,
  label,
  open,
}: {
  icon: React.ReactNode;
  label: string;
  open: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-1.5 rounded-[6px] border px-2.5 py-1.5",
        open ? "border-border text-foreground" : "border-border text-muted-foreground opacity-60",
      )}
    >
      {icon}
      <span className="font-medium">{label}</span>
      <span className={cn(open ? "text-success" : "text-muted-foreground")}>
        {open ? "Open" : "Closed"}
      </span>
    </div>
  );
}
