/**
 * CSM Scorecard panel (audit items A17 + A18) — leadership view.
 *
 * Shows each CSM's scorecard (out of 100, 9 dimensions) and their incentive
 * tracking (testimonials, upsells, continuations). Visible to leadership
 * only.
 */

import {
  CsmScorecardCard,
  IncentiveTrackingCard,
  buildAllScorecards,
  buildAllIncentives,
} from "@/lib/csm-scorecard";
import type { Student, Staff } from "@/lib/types";

export function CsmScorecardPanel({ students, staff }: { students: Student[]; staff: Staff[] }) {
  const csms = staff.filter((s) => s.role === "csm");
  const scorecards = buildAllScorecards(csms, students);
  const incentives = buildAllIncentives(csms, students);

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
