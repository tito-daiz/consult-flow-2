import { ArrowLeft, ArrowRight, Video } from "lucide-react";
import { getWeekContent, TOTAL_WEEKS } from "@/lib/program-data";
import {
  ProfileHeader,
  SpecialStates,
  GoalBlock,
  CallPrepBlock,
  ThisWeekBlock,
} from "@/components/profile-sections";
import { HomeworkSection } from "@/components/profile-homework";
import {
  SessionNotesSection,
  CoachFlagBlock,
  InterventionSection,
  SharedInterventionsSection,
} from "@/components/profile-actions";
import type { Student, Staff } from "@/lib/types";
import type { AuthRole } from "@/lib/auth";

export function StudentProfilePage({
  student,
  staff,
  role,
  onBack,
}: {
  student: Student;
  staff: Staff[];
  role: AuthRole;
  onBack: () => void;
}) {
  const isCoach = role === "coach";
  const isCsm = role === "csm" || role === "leadership";
  const coach = staff.find((x) => x.id === student.coachId);
  const csm = staff.find((x) => x.id === student.csmId);
  const weekContent = getWeekContent(student.currentWeek);

  return (
    <div className="space-y-6">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-[14px] font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={1.75} />
        Back
      </button>

      <ProfileHeader student={student} />

      <GoalBlock student={student} />

      <CallPrepBlock student={student} />

      {/* This week — with join link */}
      <div className="rounded-[14px] border border-border bg-card p-6">
        <div className="section-label">This week</div>
        <h2 className="mt-1 font-display text-[18px] font-bold leading-tight text-foreground">
          Week {weekContent.week} · {weekContent.title}
        </h2>
        <p className="mt-1 text-[14px] text-muted-foreground">{weekContent.goal}</p>
        <div className="mt-3">
          <WeekStatusInline status={student.weekStatus} />
        </div>
        {student.bookedCall && (
          <a
            href={student.bookedCall.videoLink}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex items-center gap-2 rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[13px] font-medium text-foreground transition-colors hover:border-foreground"
          >
            <Video className="h-[18px] w-[18px]" strokeWidth={1.75} />
            Join video call
            <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </a>
        )}
      </div>

      <HomeworkSection student={student} isCoach={isCoach} />

      {(isCoach || isCsm) && <SessionNotesSection student={student} role={role} />}

      {/* Team context */}
      <div className="rounded-[14px] border border-border bg-card p-6">
        <div className="section-label mb-3">Team context</div>
        <div className="space-y-2 text-[14px]">
          {coach && (
            <div className="text-muted-foreground">
              <span className="font-medium text-foreground">Coach:</span> {coach.name} ·{" "}
              <a
                href={`mailto:${coach.email}`}
                className="text-foreground underline underline-offset-2"
              >
                {coach.email}
              </a>
            </div>
          )}
          {csm && (
            <div className="text-muted-foreground">
              <span className="font-medium text-foreground">CSM:</span> {csm.name} ·{" "}
              <a
                href={`mailto:${csm.email}`}
                className="text-foreground underline underline-offset-2"
              >
                {csm.email}
              </a>
            </div>
          )}
        </div>
        <CoachFlagBlock student={student} csm={csm} isCoach={isCoach} isCsm={isCsm} />
      </div>

      {isCsm && <InterventionSection student={student} />}

      {isCoach && <SharedInterventionsSection student={student} />}
    </div>
  );
}

function WeekStatusInline({ status }: { status: Student["weekStatus"] }) {
  return (
    <span className="inline-flex items-center gap-2 text-[13px] text-muted-foreground">
      <span className="h-2 w-2 rounded-full bg-foreground" aria-hidden />
      {status}
    </span>
  );
}
