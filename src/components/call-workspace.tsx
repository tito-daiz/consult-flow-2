import { useMemo, useState, useEffect } from "react";
import {
  PhoneCall,
  ClipboardList,
  AlertTriangle,
  FileText,
  MessageSquare,
  CheckCircle2,
  Copy,
  Check,
  Clock,
  Users,
  CalendarClock,
} from "lucide-react";
import { toast } from "sonner";
import { useStore } from "@/lib/store";
import { CALL_FRAMEWORKS, buildJourneySummary, type CallFramework } from "@/lib/call-framework";
import { csmCallSchedule, CSM_CALL_LABELS } from "@/lib/csm-calls";
import { fillTemplate, SEED_TEMPLATES } from "@/lib/message-templates";
import { computeHealth } from "@/lib/health";
import { cn } from "@/lib/utils";
import type { Student, Staff } from "@/lib/types";

/**
 * Call workspace — one screen per call type (guidebook section 04).
 *
 * Shows:
 *   1. An automatic prep pack (what to review beforehand)
 *   2. The agenda with timings
 *   3. The questions in Saudi Arabic (RTL)
 *   4. A warning-sign checklist
 *   5. A documentation form with the guidebook's fields
 *   6. A drafted follow-up message (from the template library)
 *
 * The Week 7 (midpoint) version pulls in the full journey summary.
 */
export function CallWorkspace({
  student,
  staff,
  onBack,
}: {
  student: Student;
  staff: Staff[];
  onBack: () => void;
}) {
  const { saveCallNotes, markCallFollowupSent, completeCsmCall } = useStore();
  const schedule = useMemo(() => csmCallSchedule(student), [student]);

  // Pick the next actionable call — or the first late one
  const [activeWeek, setActiveWeek] = useState<number | null>(null);
  useEffect(() => {
    if (activeWeek !== null) return;
    const due = schedule.find(
      (c) => c.status === "due" || c.status === "late" || c.status === "booked",
    );
    if (due) setActiveWeek(due.week);
  }, [schedule, activeWeek]);

  const framework = activeWeek !== null ? CALL_FRAMEWORKS[activeWeek] : null;
  const recorded = activeWeek !== null ? student.csmCalls?.[activeWeek] : undefined;

  if (!framework || activeWeek === null) {
    return (
      <div className="space-y-6">
        <BackButton onBack={onBack} />
        <div className="rounded-[14px] border border-border bg-card p-6 text-center">
          <p className="text-[15px] text-muted-foreground">
            All mandatory calls are done for {student.name}. Nice work.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <BackButton onBack={onBack} />

      <div>
        <h1 className="font-display text-[28px] font-extrabold leading-tight text-foreground">
          Call workspace
        </h1>
        <p className="mt-1 text-[15px] text-muted-foreground">
          {student.name} · {CSM_CALL_LABELS[activeWeek] ?? `Week ${activeWeek} call`}
        </p>
      </div>

      {/* Call selector — horizontal pills */}
      <div className="flex flex-wrap gap-2">
        {schedule.map((c) => (
          <button
            key={c.week}
            onClick={() => setActiveWeek(c.week)}
            className={cn(
              "rounded-[8px] border px-3 py-2 text-[13px] font-medium transition-colors",
              c.week === activeWeek
                ? "border-foreground bg-secondary text-foreground"
                : c.status === "late"
                  ? "border-[var(--danger)]/40 text-[var(--danger)] hover:border-[var(--danger)]"
                  : c.status === "done"
                    ? "border-border text-muted-foreground hover:border-foreground"
                    : "border-border text-foreground hover:border-foreground",
            )}
          >
            <span className="tabular-nums">W{c.week}</span>
            <span className="ml-1.5 text-[11px] uppercase tracking-[0.04em]">
              {c.status === "done"
                ? "✓"
                : c.status === "late"
                  ? "!"
                  : c.status === "booked"
                    ? "📅"
                    : "·"}
            </span>
          </button>
        ))}
      </div>

      <CallScreen
        framework={framework}
        student={student}
        staff={staff}
        recorded={recorded}
        onSave={(data) =>
          void saveCallNotes(student.id, activeWeek, data).then(() =>
            toast.success("Call notes saved"),
          )
        }
        onFollowupSent={() =>
          void markCallFollowupSent(student.id, activeWeek).then(() =>
            toast.success("Follow-up marked sent"),
          )
        }
        onComplete={(onTime) =>
          void completeCsmCall(student.id, activeWeek, onTime).then(() =>
            toast.success(onTime ? "Call marked done" : "Call marked done (late)"),
          )
        }
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */

function CallScreen({
  framework,
  student,
  staff,
  recorded,
  onSave,
  onFollowupSent,
  onComplete,
}: {
  framework: CallFramework;
  student: Student;
  staff: Staff[];
  recorded: Student["csmCalls"] extends Record<number, infer R> | undefined ? R | undefined : never;
  onSave: (data: {
    notes: string;
    docFields: Record<string, string>;
    followupDraft: string;
  }) => void;
  onFollowupSent: () => void;
  onComplete: (onTime: boolean) => void;
}) {
  const [notes, setNotes] = useState(recorded?.notes ?? "");
  const [docFields, setDocFields] = useState<Record<string, string>>(recorded?.docFields ?? {});
  const [followupDraft, setFollowupDraft] = useState(recorded?.followupDraft ?? "");
  const [copied, setCopied] = useState(false);

  const coach = staff.find((x) => x.id === student.coachId);
  const csm = staff.find((x) => x.id === student.csmId);

  // Auto-fill the follow-up draft from the template on first load
  useEffect(() => {
    if (followupDraft) return;
    const tpl = SEED_TEMPLATES.find((t) => t.id === framework.followupTemplateId);
    if (!tpl) return;
    const filled = fillTemplate(tpl.arabicText, {
      studentName: student.name.split(" ")[0] ?? "",
      coachName: coach?.name.split(" ")[0] ?? "",
      csmName: csm?.name.split(" ")[0] ?? "",
      date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      weekNumber: String(student.currentWeek),
      nextSessionDate: student.bookedCall?.slot ?? "TBD",
      task: docFields["priorities"] ?? docFields["second_half_focus"] ?? "",
      priority: "",
    });
    setFollowupDraft(filled);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [framework]);

  const isWeek7 = framework.week === 7;
  const journeyLines = useMemo(
    () => (isWeek7 ? buildJourneySummary(student) : []),
    [isWeek7, student],
  );

  const callStatus = student.csmCalls?.[framework.week]?.status ?? "due";

  const handleCopy = () => {
    navigator.clipboard.writeText(followupDraft).then(() => {
      setCopied(true);
      toast.success("Follow-up message copied");
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="space-y-4">
      {/* Purpose banner */}
      <div className="rounded-[14px] border border-border bg-card p-5">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-7 w-7 flex-none items-center justify-center rounded-[6px] border border-border text-muted-foreground">
            <PhoneCall className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </span>
          <div>
            <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
              {framework.title}
            </h2>
            <p className="mt-0.5 text-[14px] text-muted-foreground">{framework.purpose}</p>
          </div>
        </div>
      </div>

      {/* 1. Prep pack */}
      <Section icon={ClipboardList} title="Prep pack" subtitle="Review before the call">
        <ul className="space-y-2">
          {framework.prepPack.map((item, i) => (
            <li key={i} className="flex items-start gap-2 text-[14px] text-foreground">
              <CheckCircle2
                className="mt-0.5 h-4 w-4 flex-none text-muted-foreground"
                strokeWidth={1.75}
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </Section>

      {/* Week 7: Full journey summary */}
      {isWeek7 && (
        <Section
          icon={Users}
          title="Full journey summary"
          subtitle="Auto-generated — every coach note, attendance, homework, outcomes, health"
        >
          <div className="rounded-[10px] border border-border bg-secondary/30 p-4">
            <pre className="whitespace-pre-wrap font-mono text-[12px] leading-relaxed text-muted-foreground">
              {journeyLines.join("\n")}
            </pre>
          </div>
          <div className="mt-3 rounded-[10px] border border-[var(--danger)]/30 bg-[var(--danger)]/5 p-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-[var(--danger)]" strokeWidth={1.75} />
              <span className="text-[13px] font-medium text-[var(--danger)]">Guarantee check</span>
            </div>
            <p className="mt-1 text-[12px] text-muted-foreground">
              Attendance{" "}
              {student.noShowCount > 0
                ? `${100 - Math.round((student.noShowCount / Math.max(1, student.sessionNotes.length)) * 100)}%`
                : "100%"}{" "}
              · {student.sessionNotes.length} sessions ·{" "}
              {(student.followups ?? []).filter((f) => f.status === "no_reply").length} reply gap(s)
            </p>
          </div>
        </Section>
      )}

      {/* 2. Agenda with timings */}
      <Section icon={Clock} title="Agenda" subtitle="Timings per block">
        <div className="divide-y divide-border">
          {framework.agenda.map((item, i) => (
            <div key={i} className="flex items-start gap-3 py-2.5">
              <span className="flex h-6 w-12 flex-none items-center justify-center rounded-[4px] bg-secondary text-[11px] font-semibold tabular-nums text-foreground">
                {item.minutes}m
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-medium text-foreground">{item.label}</p>
                {item.arabic && (
                  <p dir="rtl" className="mt-0.5 font-arabic text-[13px] text-muted-foreground">
                    {item.arabic}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* 3. Questions in Saudi Arabic (RTL) */}
      <Section
        icon={MessageSquare}
        title="Questions"
        subtitle="In Saudi Arabic — ask these during the call"
      >
        <div dir="rtl" className="space-y-2">
          {framework.questions.map((q, i) => (
            <p key={i} className="font-arabic text-[15px] leading-relaxed text-foreground">
              {i + 1}. {q}
            </p>
          ))}
        </div>
      </Section>

      {/* 4. Warning signs */}
      <Section
        icon={AlertTriangle}
        title="Warning signs"
        subtitle="Watch for these during the call"
      >
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {framework.warningSigns.map((sign) => (
            <div
              key={sign.id}
              className="flex items-start gap-2 rounded-[8px] border border-border bg-secondary/20 p-3"
            >
              <AlertTriangle
                className="mt-0.5 h-4 w-4 flex-none text-[var(--danger)]/70"
                strokeWidth={1.75}
              />
              <span className="text-[13px] text-foreground">{sign.text}</span>
            </div>
          ))}
        </div>
      </Section>

      {/* 5. Documentation form */}
      <Section icon={FileText} title="Documentation" subtitle="Record the call's key details">
        <div className="space-y-4">
          {framework.docFields.map((field) => (
            <DocFieldInput
              key={field.id}
              field={field}
              value={docFields[field.id] ?? ""}
              onChange={(v) => setDocFields((prev) => ({ ...prev, [field.id]: v }))}
            />
          ))}
          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-foreground">Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any additional observations or context…"
              rows={3}
              className="block w-full rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[14px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2"
            />
          </div>
          <button
            onClick={() => onSave({ notes, docFields, followupDraft })}
            className="btn-secondary"
          >
            <FileText className="h-4 w-4" strokeWidth={1.75} />
            Save documentation
          </button>
        </div>
      </Section>

      {/* 6. Follow-up draft */}
      <Section
        icon={MessageSquare}
        title="Follow-up message"
        subtitle="Drafted from the template library — copy and send via WhatsApp"
      >
        <div className="space-y-3">
          <div
            dir="rtl"
            className="rounded-[10px] border border-border bg-secondary/30 p-4 font-arabic text-[14px] leading-relaxed text-foreground"
          >
            <textarea
              dir="rtl"
              value={followupDraft}
              onChange={(e) => setFollowupDraft(e.target.value)}
              rows={6}
              className="w-full resize-none bg-transparent font-arabic text-[14px] leading-relaxed text-foreground focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={handleCopy} className="btn-secondary">
              {copied ? (
                <>
                  <Check className="h-4 w-4" strokeWidth={1.75} />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" strokeWidth={1.75} />
                  Copy message
                </>
              )}
            </button>
            <button
              onClick={onFollowupSent}
              disabled={!recorded?.notes && !notes}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-foreground bg-secondary px-4 py-2 text-[14px] font-medium text-foreground transition-colors hover:bg-secondary/70 disabled:opacity-40"
            >
              <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
              Mark sent
            </button>
          </div>
          {recorded?.followupSentAt && (
            <p className="text-[12px] text-muted-foreground">
              Follow-up sent{" "}
              {new Date(recorded.followupSentAt).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          )}
        </div>
      </Section>

      {/* Complete the call */}
      <div className="rounded-[14px] border border-border bg-card p-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-[16px] font-bold text-foreground">
              Complete the call
            </h3>
            <p className="mt-0.5 text-[13px] text-muted-foreground">
              {callStatus === "done"
                ? "This call is already marked done."
                : "Mark the call done once it's happened."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => onComplete(false)}
              disabled={callStatus === "done"}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-border bg-card px-3 py-2 text-[13px] font-medium text-foreground transition-colors hover:border-foreground disabled:opacity-40"
            >
              <CalendarClock className="h-4 w-4" strokeWidth={1.75} />
              Done (late)
            </button>
            <button
              onClick={() => onComplete(true)}
              disabled={callStatus === "done"}
              className="btn-primary disabled:opacity-40"
            >
              <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
              Done on time
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function DocFieldInput({
  field,
  value,
  onChange,
}: {
  field: {
    id: string;
    label: string;
    type: "text" | "textarea" | "select";
    options?: string[];
    required?: boolean;
  };
  value: string;
  onChange: (v: string) => void;
}) {
  const baseClass =
    "block w-full rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[14px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2";

  return (
    <div>
      <label className="mb-1.5 block text-[13px] font-medium text-foreground">
        {field.label}
        {field.required && <span className="ml-1 text-[var(--danger)]">*</span>}
      </label>
      {field.type === "select" ? (
        <select value={value} onChange={(e) => onChange(e.target.value)} className={baseClass}>
          <option value="">— Select —</option>
          {(field.options ?? []).map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      ) : field.type === "textarea" ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={2}
          placeholder={field.required ? "Required" : "Optional"}
          className={baseClass}
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.required ? "Required" : "Optional"}
          className={baseClass}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Section({
  icon: Icon,
  title,
  subtitle,
  children,
}: {
  icon: typeof Clock;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-[14px] border border-border bg-card p-5">
      <div className="mb-4 flex items-start gap-3">
        <span className="mt-0.5 flex h-7 w-7 flex-none items-center justify-center rounded-[6px] border border-border text-muted-foreground">
          <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
        </span>
        <div>
          <h3 className="font-display text-[16px] font-bold leading-tight text-foreground">
            {title}
          </h3>
          {subtitle && <p className="mt-0.5 text-[12px] text-muted-foreground">{subtitle}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}

function BackButton({ onBack }: { onBack: () => void }) {
  return (
    <button
      onClick={onBack}
      className="inline-flex items-center gap-1.5 text-[14px] font-medium text-muted-foreground transition-colors hover:text-foreground"
    >
      ← Back to student
    </button>
  );
}
