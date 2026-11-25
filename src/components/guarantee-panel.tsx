/**
 * Guarantee compliance panel (guidebook section 08, item 18).
 *
 * Internal only — CSM and leadership. Shows the facts the guarantee
 * depends on. It shows "needs management review" — never "eligible" or
 * "not eligible". The CSM never determines eligibility; the system shows
 * facts and routes the decision to management.
 *
 * Visible only when the student is in the final stretch (Week 10+) or has
 * exited/graduated, so it doesn't clutter earlier profiles.
 */

import {
  ShieldCheck,
  CalendarCheck,
  MessageSquareWarning,
  ClipboardList,
  Briefcase,
  Users,
} from "lucide-react";
import type { Student } from "@/lib/types";
import { MILESTONE_LABELS } from "@/lib/types";
import {
  computeGuaranteeFacts,
  GUARANTEE_ATTENDANCE_PCT,
  GUARANTEE_INTERVIEW_TARGET,
} from "@/lib/guarantee";
import { computeAttendanceFacts, ATTENDANCE_SCOPE } from "@/lib/group-sessions";
import { cn } from "@/lib/utils";

export function GuaranteePanel({ student }: { student: Student }) {
  const facts = computeGuaranteeFacts(student);
  const attendance = computeAttendanceFacts(student);
  const firstName = student.name.split(" ")[0] ?? student.name;

  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="section-label mb-1">Guarantee compliance · Internal</div>
      <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
        Guarantee facts
      </h2>
      <p className="mt-1 text-[13px] text-muted-foreground">
        Facts only — {firstName}'s eligibility is a management decision, not a CSM one. This panel
        shows what the guidebook says to check. Route it to the Head of CSMs for a decision.
      </p>

      {/* Headline badge — always "needs management review" */}
      <div className="mt-4 inline-flex items-center gap-2 rounded-[8px] border border-foreground/20 bg-secondary/30 px-3.5 py-2">
        <ShieldCheck className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
        <span className="text-[13px] font-semibold text-foreground">Needs management review</span>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {/* Attendance */}
        <FactCard
          icon={<CalendarCheck className="h-4 w-4" strokeWidth={1.75} />}
          label={
            ATTENDANCE_SCOPE === "individual_and_group"
              ? "Attendance (individual + group)"
              : "Attendance (individual)"
          }
          value={`${attendance.combinedAttended} / ${attendance.combinedTotal} showed`}
          sub={`${attendance.attendancePct}% · threshold ${GUARANTEE_ATTENDANCE_PCT}%${
            ATTENDANCE_SCOPE === "individual_and_group"
              ? ""
              : " · group not yet counted"
          }`}
          meets={attendance.attendancePct >= GUARANTEE_ATTENDANCE_PCT}
        />

        {/* 48-hour gaps */}
        <FactCard
          icon={<MessageSquareWarning className="h-4 w-4" strokeWidth={1.75} />}
          label="48-hour reply gaps"
          value={`${facts.gap48Count} gap${facts.gap48Count === 1 ? "" : "s"}`}
          sub={
            facts.gapsContractRelevant
              ? "Three or more — contract-relevant"
              : facts.gap48Count > 0
                ? "Under the three-gap contract line"
                : "None recorded"
          }
          meets={!facts.gapsContractRelevant}
        />

        {/* Task completion */}
        <FactCard
          icon={<ClipboardList className="h-4 w-4" strokeWidth={1.75} />}
          label="Task completion"
          value={`${facts.homeworkSubmitted} / ${facts.weeksReached} weeks`}
          sub={facts.tasksComplete ? "All reached weeks submitted" : "Outstanding homework"}
          meets={facts.tasksComplete}
        />

        {/* Applications */}
        <FactCard
          icon={<Briefcase className="h-4 w-4" strokeWidth={1.75} />}
          label="Verified applications"
          value={`${facts.applicationsVerified}`}
          sub="Logged &amp; verified outcomes only"
          meets={facts.applicationsVerified > 0}
        />

        {/* Interviews */}
        <FactCard
          icon={<Users className="h-4 w-4" strokeWidth={1.75} />}
          label="Verified interviews"
          value={`${facts.interviewsVerified} / ${GUARANTEE_INTERVIEW_TARGET} target`}
          sub={
            facts.interviewsMeets
              ? "Meets the two-interview target"
              : "Below the two-interview target"
          }
          meets={facts.interviewsMeets}
        />

        {/* Milestones */}
        <FactCard
          icon={<ShieldCheck className="h-4 w-4" strokeWidth={1.75} />}
          label="Coach-confirmed milestones"
          value={`${facts.milestonesConfirmed.length} confirmed`}
          sub={
            facts.milestonesConfirmed.length > 0
              ? facts.milestonesConfirmed
                  .map((k) => MILESTONE_LABELS[k as keyof typeof MILESTONE_LABELS] ?? k)
                  .join(", ")
              : "None confirmed yet"
          }
          meets={facts.milestonesConfirmed.length > 0}
        />
      </div>

      {facts.gap48Dates.length > 0 && (
        <div className="mt-4">
          <div className="text-[12px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
            48-hour gap dates
          </div>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {facts.gap48Dates.map((d, i) => (
              <span
                key={i}
                className="rounded-[4px] border border-border px-2 py-0.5 text-[12px] tabular-nums text-muted-foreground"
              >
                {new Date(d).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </span>
            ))}
          </div>
        </div>
      )}

      <p className="mt-4 text-[12px] text-muted-foreground">
        These facts are pulled from {firstName}'s attendance, follow-ups, homework, and verified
        outcomes. The system never marks a student "eligible" or "not eligible" — that is always a
        management decision based on the full picture.
      </p>
    </div>
  );
}

function FactCard({
  icon,
  label,
  value,
  sub,
  meets,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
  meets: boolean;
}) {
  return (
    <div className="rounded-[10px] border border-border p-4">
      <div className="flex items-center gap-2 text-muted-foreground">
        {icon}
        <span className="text-[12px] font-medium uppercase tracking-[0.06em]">{label}</span>
      </div>
      <div className="mt-2 text-[16px] font-bold text-foreground">{value}</div>
      <div className="mt-1 flex items-center gap-1.5">
        <span
          className={cn(
            "h-2 w-2 shrink-0 rounded-full",
            meets ? "bg-[var(--signal)]" : "bg-[#E8B339]",
          )}
          aria-hidden
        />
        <span className="text-[12px] text-muted-foreground">{sub}</span>
      </div>
    </div>
  );
}
