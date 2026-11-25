/**
 * CSM Scorecard (audit item A17) + Incentive tracking (audit item A18) — UI.
 *
 * Imports the compute functions from csm-scorecard.ts (which match the real
 * ConsentGrowth / Student types) and renders them. Both feed the CSM
 * Productivity tab on the leadership dashboard.
 */

import {
  Award,
  Video,
  TrendingUp,
  RefreshCw,
  Star,
  FileText,
  Target,
  Clock,
  ShieldCheck,
  BookCheck,
  AlertTriangle,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  computeCsmScorecard,
  computeCsmIncentives,
  type CsmScorecard,
  type CsmIncentives,
} from "@/lib/csm-scorecard";
import type { Student, Staff } from "@/lib/types";
import { cn } from "@/lib/utils";

const DIMENSION_ICONS: Record<string, LucideIcon> = {
  responsiveness: Clock,
  proactivity: Target,
  followup: RefreshCw,
  retention: ShieldCheck,
  riskPrevention: AlertTriangle,
  documentation: FileText,
  onboarding: BookCheck,
  sessionCoordination: Star,
  certification: Award,
};

/* ---------- UI: Scorecard ---------- */

export function CsmScorecardCard({ scorecard }: { scorecard: CsmScorecard }) {
  const score = scorecard.total;
  const tone = score >= 80 ? "signal" : score >= 60 ? "warning" : "danger";

  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="section-label mb-1">CSM Scorecard</div>
          <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
            {scorecard.csm.name}
          </h2>
        </div>
        <div className="text-right">
          <div
            className="font-display text-[40px] font-extrabold leading-none tabular-nums"
            style={{ color: `var(--${tone})` }}
          >
            {score}
            <span className="text-[20px] text-muted-foreground">/100</span>
          </div>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {scorecard.dimensions.map((d) => {
          const Icon = DIMENSION_ICONS[d.key] ?? FileText;
          const dimTone = d.score >= 80 ? "signal" : d.score >= 60 ? "warning" : "danger";
          return (
            <div key={d.key} className="flex items-center gap-3">
              <Icon className="h-4 w-4 flex-none text-muted-foreground" strokeWidth={1.75} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[13px] text-foreground">{d.label}</span>
                  <span
                    className="text-[13px] font-semibold tabular-nums"
                    style={{ color: `var(--${dimTone})` }}
                  >
                    {d.score}
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${d.score}%`,
                      backgroundColor: `var(--${dimTone})`,
                    }}
                  />
                </div>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{d.detail}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- UI: Incentive Tracking ---------- */

export function IncentiveTrackingCard({ incentives }: { incentives: CsmIncentives }) {
  const sections: { label: string; icon: typeof Video; count: number }[] = [
    { label: "Video testimonials", icon: Video, count: incentives.testimonials },
    { label: "Upsells", icon: TrendingUp, count: incentives.upsells },
    { label: "Continuations", icon: RefreshCw, count: incentives.continuations },
  ];

  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="section-label mb-1">Incentive tracking</div>
      <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
        {incentives.csm.name}
      </h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {sections.map((sec) => {
          const Icon = sec.icon;
          return (
            <div
              key={sec.label}
              className="rounded-[10px] border border-border bg-secondary/30 p-4"
            >
              <div className="flex items-center gap-2">
                <Icon className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                <span className="text-[13px] font-medium text-foreground">{sec.label}</span>
              </div>
              <div className="mt-2 font-display text-[28px] font-extrabold tabular-nums text-foreground">
                {sec.count}
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-[12px] text-muted-foreground">
        Total: <span className="font-semibold text-foreground">{incentives.total}</span>
      </p>
    </div>
  );
}

/* ---------- Convenience: build all scorecards/incentives ---------- */

export function buildAllScorecards(csms: Staff[], students: Student[]): CsmScorecard[] {
  return csms
    .filter((c) => c.role === "csm")
    .map((c) => computeCsmScorecard(c, students))
    .sort((a, b) => b.total - a.total);
}

export function buildAllIncentives(csms: Staff[], students: Student[]): CsmIncentives[] {
  return csms.filter((c) => c.role === "csm").map((c) => computeCsmIncentives(c, students));
}
