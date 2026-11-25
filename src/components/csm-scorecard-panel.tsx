/**
 * CSM Scorecard panel (audit items A17 + A18) — leadership view.
 *
 * Shows each CSM's scorecard (out of 100, 9 dimensions) and their incentive
 * tracking (testimonials, upsells, continuations). Visible to leadership
 * only. UI lives here (no separate .tsx with a colliding module name).
 */

import {
  Award,
  Video,
  TrendingUp,
  RefreshCw,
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

import { Star } from "lucide-react";

function CsmScorecardCard({ scorecard }: { scorecard: CsmScorecard }) {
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

function IncentiveTrackingCard({ incentives }: { incentives: CsmIncentives }) {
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

export function CsmScorecardPanel({ students, staff }: { students: Student[]; staff: Staff[] }) {
  const csms = staff.filter((s) => s.role === "csm");
  const scorecards = csms
    .map((c) => computeCsmScorecard(c, students))
    .sort((a, b) => b.total - a.total);
  const incentives = csms.map((c) => computeCsmIncentives(c, students));

  if (csms.length === 0) {
    return (
      <div className="rounded-[14px] border border-border bg-card p-6 text-center text-sm text-muted-foreground">
        No CSMs assigned yet.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="rounded-[10px] border border-border bg-secondary/30 p-4">
        <p className="text-[13px] text-muted-foreground">
          Each CSM is scored out of 100 across nine dimensions from the program guidebook:
          responsiveness, proactivity, follow-up, retention, risk prevention, documentation
          accuracy, onboarding, session coordination, and student certification. Incentive tracking
          counts video testimonials, upsells, and continuations logged via the consent & growth
          panel.
        </p>
      </div>

      {scorecards.map((sc) => {
        const inc = incentives.find((i) => i.csm.id === sc.csm.id);
        return (
          <div key={sc.csm.id} className="grid gap-4 lg:grid-cols-2">
            <CsmScorecardCard scorecard={sc} />
            {inc && <IncentiveTrackingCard incentives={inc} />}
          </div>
        );
      })}
    </div>
  );
}
