/**
 * Sales handover card (guidebook section 03) — shows the CSM everything
 * Sales captured at enrolment so the student never has to repeat it:
 *   - the closer's notes from the enrolment call
 *   - the onboarding form answers (goal, situation, etc.)
 *   - the goal
 *   - the instalment schedule (mirrored from CRM — display only)
 *
 * Visible to CSM and leadership only. If nothing has been handed over,
 * the card shows a gentle "no handover yet" state.
 */

import { FileText, CreditCard, Target, MessageSquare } from "lucide-react";
import type { Student, Instalment } from "@/lib/types";

export function SalesHandoverCard({ student }: { student: Student }) {
  const hasCloserNotes = !!student.closerNotes?.trim();
  const hasFormAnswers =
    student.onboardingFormAnswers && Object.keys(student.onboardingFormAnswers).length > 0;
  const hasInstalments = student.instalments && student.instalments.length > 0;
  const hasGoal = !!student.goal?.trim();

  const hasAnything = hasCloserNotes || hasFormAnswers || hasInstalments || hasGoal;

  if (!hasAnything) {
    return (
      <div className="rounded-[14px] border border-border bg-card p-6">
        <div className="section-label mb-1">Sales handover</div>
        <p className="text-[14px] text-muted-foreground">
          No sales handover recorded yet. The closer's notes, onboarding form answers, and
          instalment schedule will appear here once the student is onboarded through the CRM
          enrolment flow.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="section-label mb-4">Sales handover</div>
      <div className="space-y-5">
        {hasGoal && (
          <HandoverRow
            icon={<Target className="h-[18px] w-[18px]" strokeWidth={1.75} />}
            label="Goal"
          >
            <p className="text-[15px] leading-relaxed text-foreground">{student.goal}</p>
          </HandoverRow>
        )}

        {hasCloserNotes && (
          <HandoverRow
            icon={<MessageSquare className="h-[18px] w-[18px]" strokeWidth={1.75} />}
            label="Closer's notes"
          >
            <p className="whitespace-pre-line text-[14px] leading-relaxed text-foreground">
              {student.closerNotes}
            </p>
          </HandoverRow>
        )}

        {hasFormAnswers && (
          <HandoverRow
            icon={<FileText className="h-[18px] w-[18px]" strokeWidth={1.75} />}
            label="Onboarding form answers"
          >
            <dl className="space-y-2">
              {Object.entries(student.onboardingFormAnswers!).map(([key, value]) => (
                <div key={key} className="flex gap-3">
                  <dt className="w-44 flex-none text-[13px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
                    {formatLabel(key)}
                  </dt>
                  <dd className="flex-1 text-[14px] text-foreground">{value}</dd>
                </div>
              ))}
            </dl>
          </HandoverRow>
        )}

        {hasInstalments && (
          <HandoverRow
            icon={<CreditCard className="h-[18px] w-[18px]" strokeWidth={1.75} />}
            label="Instalment schedule"
          >
            <InstalmentTable instalments={student.instalments!} />
            <p className="mt-2 text-[12px] text-muted-foreground">
              Mirrored from CRM. Payment status is the source of truth there — this is display only.
            </p>
          </HandoverRow>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function HandoverRow({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="mb-2 flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground">
        {icon}
        {label}
      </div>
      {children}
    </div>
  );
}

function InstalmentTable({ instalments }: { instalments: Instalment[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-left text-xs text-muted-foreground">
            <th className="py-2 pr-3 font-medium">Instalment</th>
            <th className="py-2 pr-3 font-medium">Amount</th>
            <th className="py-2 pr-3 font-medium">Due</th>
            <th className="py-2 pr-3 font-medium">Status</th>
          </tr>
        </thead>
        <tbody>
          {instalments.map((inst, i) => (
            <tr key={i} className="border-b border-border/60">
              <td className="py-2.5 pr-3 font-medium text-foreground">{inst.label}</td>
              <td className="py-2.5 pr-3 text-muted-foreground">{inst.amount}</td>
              <td className="py-2.5 pr-3 text-muted-foreground">
                {new Date(inst.dueDate).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </td>
              <td className="py-2.5 pr-3">
                <InstalmentStatusBadge status={inst.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function InstalmentStatusBadge({ status }: { status: Instalment["status"] }) {
  const styles: Record<Instalment["status"], { label: string; color: string }> = {
    paid: { label: "Paid", color: "var(--signal)" },
    pending: { label: "Pending", color: "var(--muted-foreground)" },
    overdue: { label: "Overdue", color: "var(--danger)" },
    failed: { label: "Failed", color: "var(--danger)" },
  };
  const s = styles[status];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-[6px] border px-2 py-0.5 text-[12px] font-medium"
      style={{ borderColor: s.color, color: s.color }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: s.color }} />
      {s.label}
    </span>
  );
}

function formatLabel(key: string): string {
  return key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
