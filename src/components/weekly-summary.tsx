import { useState } from "react";
import { Copy, Check } from "lucide-react";
import { buildTeamWeeklySummary, buildCsmWeeklySummary } from "@/lib/weekly-summary";
import { cn } from "@/lib/utils";
import type { Student, Staff } from "@/lib/types";

export function WeeklySummary({ students, staff }: { students: Student[]; staff: Staff[] }) {
  const [copied, setCopied] = useState<string | null>(null);
  const team = buildTeamWeeklySummary(students, staff);

  const copy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      // clipboard may be unavailable; ignore
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-[24px] font-extrabold leading-tight text-foreground">
          Weekly summary
        </h1>
        <p className="mt-1 text-[15px] text-muted-foreground">
          An automatic summary per CSM and for management. Copy and paste into your weekly report.
        </p>
      </div>

      {/* Team summary */}
      <div className="rounded-[14px] border border-border bg-card p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[18px] font-bold text-foreground">Team summary</h2>
          <button
            onClick={() => void copy(team.text, "team")}
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-border px-3 py-1.5 text-[13px] font-medium text-foreground transition-colors hover:border-foreground"
          >
            {copied === "team" ? (
              <Check
                className="h-3.5 w-3.5"
                style={{ color: "var(--signal)" }}
                strokeWidth={1.75}
              />
            ) : (
              <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
            )}
            {copied === "team" ? "Copied" : "Copy"}
          </button>
        </div>
        <pre className="mt-3 whitespace-pre-wrap font-sans text-[14px] leading-relaxed text-foreground">
          {team.text}
        </pre>
      </div>

      {/* Per-CSM summaries */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {team.perCsm.map((s) => (
          <div key={s.csm.id} className="rounded-[14px] border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-[16px] font-bold text-foreground">{s.csm.name}</h3>
              <button
                onClick={() => void copy(s.text, s.csm.id)}
                className="inline-flex items-center gap-1.5 rounded-[6px] border border-border px-2.5 py-1 text-[12px] font-medium text-foreground transition-colors hover:border-foreground"
              >
                {copied === s.csm.id ? (
                  <Check
                    className="h-3 w-3"
                    style={{ color: "var(--signal)" }}
                    strokeWidth={1.75}
                  />
                ) : (
                  <Copy className="h-3 w-3" strokeWidth={1.75} />
                )}
                {copied === s.csm.id ? "Copied" : "Copy"}
              </button>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[13px]">
              <SummaryRow label="Active" value={String(s.assigned)} />
              <SummaryRow label="Health" value={`${s.green}G · ${s.yellow}Y · ${s.red}R`} />
              <SummaryRow label="Calls (wk)" value={String(s.callsCompletedThisWeek)} />
              <SummaryRow label="Follow-ups sent" value={String(s.followupsSentThisWeek)} />
              <SummaryRow label="Reply open" value={String(s.replyPromptsOpen)} />
              <SummaryRow label="Recovery plans" value={String(s.openRecoveryPlans)} />
              <SummaryRow label="Outcomes (wk)" value={String(s.outcomesLoggedThisWeek)} />
              <SummaryRow label="New reds" value={String(s.newReds)} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium tabular-nums text-foreground">{value}</span>
    </div>
  );
}
