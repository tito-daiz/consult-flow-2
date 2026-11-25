/**
 * CSM Scorecard (audit item A17) + Incentive tracking (audit item A18).
 *
 * Both feed the CSM Productivity tab on the leadership dashboard.
 *
 * A17 — a composite score out of 100 with 9 dimensions:
 *   responsiveness, proactivity, follow-up, retention, risk prevention,
 *   documentation accuracy, onboarding, session coordination, student
 *   certification.
 *
 * A18 — incentive tracking per CSM: video testimonials, upsells,
 *   continuations (count + names + dates).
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
import { daysSince } from "@/lib/demo-store";
import { computeHealth } from "@/lib/metrics";
import type { Student, Staff } from "@/lib/types";
import { isProgramActive, isProgramExited } from "@/lib/types";
import { cn } from "@/lib/utils";

/* ---------- A17: CSM Scorecard (out of 100) ---------- */

export interface ScorecardDimension {
  key: string;
  label: string;
  score: number; // 0–100 per dimension
  weight: number; // sum of weights = 1
  icon: LucideIcon;
}

export interface CsmScorecard {
  csm: Staff;
  totalScore: number; // 0–100
  dimensions: ScorecardDimension[];
}

/** Compute the CSM scorecard from their assigned students' data. */
export function computeCsmScorecard(csm: Staff, students: Student[]): CsmScorecard {
  const mine = students.filter((s) => s.csmId === csm.id);
  const active = mine.filter((s) => isProgramActive(s));

  // 1. Responsiveness — % of follow-ups marked sent within 1 day
  const followups = mine.flatMap((s) => s.followups ?? []);
  const sentCount = followups.filter((f) => f.status === "sent" || f.status === "replied");
  const responsive = sentCount.filter((f) => f.sentAt && daysSince(f.sentAt) <= 1);
  const responsiveness = sentCount.length
    ? Math.round((responsive.length / sentCount.length) * 100)
    : 75; // neutral when no data

  // 2. Proactivity — active interventions vs. passive ones
  const interventions = active.reduce((a, s) => a + s.interventions.length, 0);
  const proactivity = Math.min(100, interventions * 10);

  // 3. Follow-up — % of follow-ups completed (sent or replied)
  const followupDone = followups.filter((f) => f.status === "sent" || f.status === "replied").length;
  const followup = followups.length ? Math.round((followupDone / followups.length) * 100) : 75;

  // 4. Retention — % of assigned students still active (not exited)
  const exitedCount = mine.filter((s) => isProgramExited(s)).length;
  const retention = mine.length ? Math.round(((mine.length - exitedCount) / mine.length) * 100) : 100;

  // 5. Risk prevention — % of Red students that recovered
  const redCount = active.filter((s) => computeHealth(s).status === "Red").length;
  const recoveredCount = active.filter((s) => s.recoveredCount > 0).length;
  const riskPrevention = redCount + recoveredCount > 0
    ? Math.round((recoveredCount / (redCount + recoveredCount)) * 100)
    : 80;

  // 6. Documentation accuracy — % of session notes with both outcome + notes
  const allNotes = active.flatMap((s) => s.sessionNotes);
  const completeNotes = allNotes.filter((n) => n.outcome && n.notes.trim());
  const docAccuracy = allNotes.length ? Math.round((completeNotes.length / allNotes.length) * 100) : 75;

  // 7. Onboarding — % of students with onboarding complete
  const onboarded = active.filter((s) => s.onboarded === true).length;
  const onboarding = active.length ? Math.round((onboarded / active.length) * 100) : 75;

  // 8. Session coordination — % of CSM calls completed on time
  const allCalls = active.flatMap((s) => Object.values(s.csmCalls ?? {}));
  const completedCalls = allCalls.filter((c) => c.completedOnTime === true);
  const sessionCoord = allCalls.length ? Math.round((completedCalls.length / allCalls.length) * 100) : 75;

  // 9. Student certification — % of students with verified outcomes
  const allOutcomes = active.flatMap((s) => s.outcomes ?? []);
  const verifiedOutcomes = allOutcomes.filter((o) => o.verification === "verified");
  const certification = allOutcomes.length ? Math.round((verifiedOutcomes.length / allOutcomes.length) * 100) : 70;

  const dimensions: ScorecardDimension[] = [
    { key: "responsiveness", label: "Responsiveness", score: responsiveness, weight: 0.12, icon: Clock },
    { key: "proactivity", label: "Proactivity", score: proactivity, weight: 0.10, icon: Target },
    { key: "followup", label: "Follow-up", score: followup, weight: 0.12, icon: RefreshCw },
    { key: "retention", label: "Retention", score: retention, weight: 0.15, icon: ShieldCheck },
    { key: "risk", label: "Risk prevention", score: riskPrevention, weight: 0.15, icon: AlertTriangle },
    { key: "docs", label: "Documentation accuracy", score: docAccuracy, weight: 0.08, icon: FileText },
    { key: "onboarding", label: "Onboarding", score: onboarding, weight: 0.10, icon: BookCheck },
    { key: "sessions", label: "Session coordination", score: sessionCoord, weight: 0.10, icon: Star },
    { key: "cert", label: "Student certification", score: certification, weight: 0.08, icon: Award },
  ];

  const totalScore = Math.round(
    dimensions.reduce((sum, d) => sum + d.score * d.weight, 0),
  );

  return { csm, totalScore, dimensions };
}

/* ---------- A18: Incentive Tracking ---------- */

export interface IncentiveItem {
  studentId: string;
  studentName: string;
  date: string;
}

export interface CsmIncentives {
  csm: Staff;
  testimonials: IncentiveItem[];
  upsells: IncentiveItem[];
  continuations: IncentiveItem[];
}

/** Compute incentive tracking for a CSM from their students' outcomes,
 *  consent/growth data, and additional-support records. */
export function computeCsmIncentives(csm: Staff, students: Student[]): CsmIncentives {
  const mine = students.filter((s) => s.csmId === csm.id);

  const testimonials: IncentiveItem[] = [];
  const upsells: IncentiveItem[] = [];
  const continuations: IncentiveItem[] = [];

  for (const s of mine) {
    // Testimonials — from consent/growth consent records
    const cg = s.consentGrowth;
    if (cg?.consents?.testimonial?.given) {
      testimonials.push({
        studentId: s.id,
        studentName: s.name,
        date: cg.consents.testimonial.at,
      });
    }
    // Upsells — from consent/growth upsell signals
    if (cg?.upsellSignals && cg.upsellSignals.length > 0) {
      for (const sig of cg.upsellSignals) {
        upsells.push({
          studentId: s.id,
          studentName: s.name,
          date: sig.at,
        });
      }
    }
    // Continuations — from additional support records
    if (s.additionalSupport?.status === "approved") {
      continuations.push({
        studentId: s.id,
        studentName: s.name,
        date: s.additionalSupport.decidedAt ?? s.additionalSupport.requestedAt,
      });
    }
  }

  return { csm, testimonials, upsells, continuations };
}

/* ---------- UI: Scorecard ---------- */

export function CsmScorecardCard({ scorecard }: { scorecard: CsmScorecard }) {
  const score = scorecard.totalScore;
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
          const Icon = d.icon;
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
  const sections: { label: string; icon: typeof Video; items: IncentiveItem[] }[] = [
    { label: "Video testimonials", icon: Video, items: incentives.testimonials },
    { label: "Upsells", icon: TrendingUp, items: incentives.upsells },
    { label: "Continuations", icon: RefreshCw, items: incentives.continuations },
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
            <div key={sec.label} className="rounded-[10px] border border-border bg-secondary/30 p-4">
              <div className="flex items-center gap-2">
                <Icon className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                <span className="text-[13px] font-medium text-foreground">{sec.label}</span>
              </div>
              <div className="mt-2 font-display text-[28px] font-extrabold tabular-nums text-foreground">
                {sec.items.length}
              </div>
              {sec.items.length > 0 && (
                <div className="mt-2 space-y-1">
                  {sec.items.slice(0, 5).map((item, i) => (
                    <div key={i} className="text-[12px] text-muted-foreground">
                      {item.studentName} · {daysSince(item.date)}d ago
                    </div>
                  ))}
                  {sec.items.length > 5 && (
                    <div className="text-[12px] text-muted-foreground">
                      +{sec.items.length - 5} more
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}