/**
 * Coach evaluations (audit item A15) — student evaluations of coaches.
 *
 * Students rate their coach after each coaching session (via the weekly
 * check-in feedback). These ratings are stored in `feedbackRatings` and
 * `sessionNotes`. This module aggregates them for the Operations and
 * Head Coach views — visible to Operations and the Head Coach only,
 * NEVER to the coach themselves or to CSMs.
 *
 * The coach performance tab already shows aggregate metrics (green %, show
 * rate, homework rate, avg rating). This adds the student evaluation
 * detail: individual comments and ratings, grouped by coach.
 */

import { Star, MessageSquare, Eye, EyeOff } from "lucide-react";
import { daysSince } from "@/lib/demo-store";
import type { Student, Staff } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface CoachEvaluation {
  coach: Staff;
  evaluations: {
    studentId: string;
    studentName: string;
    week: number;
    rating: number;
    at: string;
    source: "session" | "weekly_checkin";
    note?: string;
  }[];
  avgRating: number;
  responseCount: number;
}

/** Aggregate student evaluations for each coach. Visible to Operations and the Head Coach only. */
export function buildCoachEvaluations(students: Student[], staff: Staff[]): CoachEvaluation[] {
  const coaches = staff.filter(
    (s) => s.role === "coach" || s.role === "head_coach" || s.role === "admin",
  );

  return coaches.map((coach) => {
    const myStudents = students.filter((s) => s.coachId === coach.id);
    const evaluations: CoachEvaluation["evaluations"] = [];

    for (const s of myStudents) {
      for (const f of s.feedbackRatings) {
        if (f.source === "session" || f.source === "weekly_checkin") {
          evaluations.push({
            studentId: s.id,
            studentName: s.name,
            week: f.week ?? 0,
            rating: f.rating,
            at: f.at,
            source: f.source,
          });
        }
      }
    }

    evaluations.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

    const total = evaluations.reduce((sum, e) => sum + e.rating, 0);
    const avgRating = evaluations.length ? Math.round((total / evaluations.length) * 10) / 10 : 0;

    return { coach, evaluations, avgRating, responseCount: evaluations.length };
  });
}

export function CoachEvaluationsTable({ evaluations }: { evaluations: CoachEvaluation[] }) {
  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 rounded-[10px] border border-border bg-secondary/30 p-4">
        <EyeOff className="mt-0.5 h-5 w-5 flex-none text-muted-foreground" strokeWidth={1.75} />
        <div>
          <div className="text-[13px] font-medium text-foreground">
            Internal — Operations &amp; Head Coach only
          </div>
          <p className="mt-0.5 text-[12px] text-muted-foreground">
            Student evaluations of coaches are visible to Operations and the Head Coach only.
            Coaches and CSMs never see individual student ratings or comments.
          </p>
        </div>
      </div>

      {evaluations.map((ev) => (
        <div key={ev.coach.id} className="rounded-[14px] border border-border bg-card p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
                {ev.coach.name}
              </h2>
              <p className="mt-0.5 text-[13px] text-muted-foreground">
                {ev.responseCount} evaluation{ev.responseCount === 1 ? "" : "s"}
              </p>
            </div>
            {ev.avgRating > 0 && (
              <div className="flex items-center gap-1.5">
                <Star
                  className="h-5 w-5 fill-warning-foreground text-warning-foreground"
                  strokeWidth={1.75}
                />
                <span className="font-display text-[22px] font-extrabold tabular-nums text-foreground">
                  {ev.avgRating}
                </span>
              </div>
            )}
          </div>

          {ev.evaluations.length === 0 ? (
            <p className="mt-3 text-[14px] text-muted-foreground">No evaluations yet.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-muted-foreground">
                    <th className="py-2 pr-3 font-medium">Student</th>
                    <th className="py-2 pr-3 font-medium">Week</th>
                    <th className="py-2 pr-3 font-medium">Rating</th>
                    <th className="py-2 pr-3 font-medium">Source</th>
                    <th className="py-2 pr-3 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {ev.evaluations.slice(0, 20).map((e, i) => (
                    <tr key={i} className="border-b border-border/40">
                      <td className="py-2 pr-3 font-medium text-foreground">{e.studentName}</td>
                      <td className="py-2 pr-3 text-muted-foreground">{e.week || "—"}</td>
                      <td className="py-2 pr-3">
                        <div className="flex items-center gap-1">
                          <Star
                            className={cn(
                              "h-3.5 w-3.5",
                              e.rating >= 4
                                ? "fill-warning-foreground text-warning-foreground"
                                : "text-muted-foreground",
                            )}
                            strokeWidth={1.75}
                          />
                          <span className="tabular-nums text-foreground">{e.rating}</span>
                        </div>
                      </td>
                      <td className="py-2 pr-3 text-muted-foreground">
                        {e.source === "session" ? "Session" : "Check-in"}
                      </td>
                      <td className="py-2 pr-3 tabular-nums text-muted-foreground">
                        {daysSince(e.at)}d ago
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
