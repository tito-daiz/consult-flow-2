import {
  ArrowLeft,
  ArrowRight,
  Video,
  Presentation,
  FileText,
  CheckCircle2,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { getWeekContentFor } from "@/lib/program-data";
import { useStore } from "@/lib/store";
import type { CoachWeekContent } from "@/lib/types";
import { MessageThread } from "@/components/message-thread";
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
import { ProgramJourneySelector } from "@/components/program-journey-selector";
import { FlagButton, MyFlagsList } from "@/components/head-flags";
import { OnboardingTracker } from "@/components/onboarding-tracker";
import { SalesHandoverCard } from "@/components/sales-handover-card";
import { RecoveryPlanSection } from "@/components/recovery-plan";
import { ApprovalRequestsSection } from "@/components/approval-requests";
import { SixCallScheduler } from "@/components/six-call-scheduler";
import { RefundAlertSection } from "@/components/refund-alert";
import { OutcomesLogSection } from "@/components/outcomes-log";
import { MilestonesSection } from "@/components/coach-milestones";
import { VaTaskBoard } from "@/components/va-task-board";
import { PaymentPanel } from "@/components/payment-panel";
import { GuaranteePanel } from "@/components/guarantee-panel";
import { GraduationReportSection } from "@/components/graduation-report";
import { AdditionalSupportSection } from "@/components/additional-support";
import { OffboardingChecklistSection } from "@/components/offboarding-checklist";
import { ConsentGrowthSection } from "@/components/consent-growth";
import { GroupSessionsSection } from "@/components/group-sessions-section";
import { RefundCaseFilesSection } from "@/components/refund-case-files";
import {
  HeadReassignPanel,
  HeadHomeworkReviewPanel,
  HeadCommentsPanel,
} from "@/components/head-permissions";
import type { Student, Staff } from "@/lib/types";
import type { AuthRole } from "@/lib/auth";
import { ONBOARDING_LABELS, ONBOARDING_ORDER } from "@/lib/onboarding";
import { isProgramExited } from "@/lib/types";

export function StudentProfilePage({
  student,
  staff,
  role,
  currentStaffId,
  onBack,
}: {
  student: Student;
  staff: Staff[];
  role: AuthRole;
  currentStaffId: string;
  onBack: () => void;
}) {
  const { state } = useStore();
  const { bookCsmCall, completeCsmCall } = useStore();
  const isCoach = role === "coach" || role === "head_coach";
  const isCsm = role === "csm" || role === "leadership" || role === "head_csm";
  const isHead = role === "head_csm" || role === "head_coach";
  const coach = staff.find((x) => x.id === student.coachId);
  const csm = staff.find((x) => x.id === student.csmId);
  const weekContent = getWeekContentFor(student.currentWeek, student.programKey);
  const coachWeekContent = state.contentDrafts[student.currentWeek] ?? {
    week: student.currentWeek,
  };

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

      <OnboardingStatusBlock student={student} />

      {isCsm && student.onboardingStatus && student.onboardingStatus !== "week1_call_booked" && (
        <OnboardingTracker student={student} />
      )}

      {isCsm && <SalesHandoverCard student={student} />}

      {(isCsm || isCoach) && <ProgramJourneySelector student={student} role={role} />}

      {isCsm && (
        <SixCallScheduler
          student={student}
          onBook={(week, slot) => void bookCsmCall(student.id, week, slot)}
          onComplete={(week, onTime) => void completeCsmCall(student.id, week, onTime)}
        />
      )}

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
        {student.bookedCall &&
          (student.bookedCall.videoLink ? (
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
          ) : (
            <p className="mt-3 text-[13px] text-muted-foreground">
              Join link is in the calendar invite.
            </p>
          ))}
      </div>

      <CoachMaterialsBlock content={coachWeekContent} week={student.currentWeek} />

      <HomeworkSection student={student} isCoach={isCoach} />

      {(isCoach || isCsm) && <WinsSection student={student} />}

      <MessageThread studentId={student.id} variant="staff" />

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
        {role === "csm" && <FlagButton student={student} flaggerRole="csm" />}
        {role === "coach" && <FlagButton student={student} flaggerRole="coach" />}
        {(role === "csm" || role === "coach") && (
          <MyFlagsList student={student} currentStaffId={currentStaffId} />
        )}
      </div>

      {isCsm && <RecoveryPlanSection student={student} staff={staff} />}

      {isCsm && <RefundAlertSection student={student} staff={staff} role={role} />}

      {isCsm && (
        <RefundCaseFilesSection
          student={student}
          staff={staff}
          role={role}
          currentStaffId={currentStaffId}
        />
      )}

      {isCsm && (
        <ApprovalRequestsSection
          student={student}
          staff={staff}
          role={role}
          currentStaffId={currentStaffId}
        />
      )}

      {isCsm && (
        <OutcomesLogSection student={student} staff={staff} currentStaffId={currentStaffId} />
      )}

      {(isCoach || isCsm) && (
        <MilestonesSection
          student={student}
          staff={staff}
          role={role}
          currentStaffId={currentStaffId}
        />
      )}

      {isCsm && (
        <VaTaskBoard student={student} staff={staff} role={role} currentStaffId={currentStaffId} />
      )}

      {isCsm && (
        <GroupSessionsSection student={student} staff={staff} currentStaffId={currentStaffId} />
      )}

      {isCsm && (
        <PaymentPanel student={student} staff={staff} role={role} currentStaffId={currentStaffId} />
      )}

      {/* Guarantee compliance — internal only, final stretch (Week 10+) or after exit. */}
      {isCsm && (student.currentWeek >= 10 || isProgramExited(student)) && (
        <GuaranteePanel student={student} />
      )}

      {/* Graduation report — CSM only, final stretch (Week 10+) or after exit. */}
      {isCsm && (student.currentWeek >= 10 || isProgramExited(student)) && (
        <GraduationReportSection student={student} staff={staff} currentStaffId={currentStaffId} />
      )}

      {/* Additional support — CSM/leadership, final stretch (Week 10+) or after exit. */}
      {isCsm && (student.currentWeek >= 10 || isProgramExited(student)) && (
        <AdditionalSupportSection
          student={student}
          staff={staff}
          role={role}
          currentStaffId={currentStaffId}
        />
      )}

      {/* Offboarding checklist — CSM/leadership, final stretch (Week 10+) or after exit. */}
      {isCsm && (student.currentWeek >= 10 || isProgramExited(student)) && (
        <OffboardingChecklistSection
          student={student}
          staff={staff}
          role={role}
          currentStaffId={currentStaffId}
        />
      )}

      {/* Consent and growth — CSM/leadership, final stretch (Week 10+) or after exit. */}
      {isCsm && (student.currentWeek >= 10 || isProgramExited(student)) && (
        <ConsentGrowthSection
          student={student}
          staff={staff}
          role={role}
          currentStaffId={currentStaffId}
        />
      )}

      {isCsm && <InterventionSection student={student} />}

      {isCoach && <SharedInterventionsSection student={student} />}

      {/* Head permissions (Step 5) — heads can reassign, edit homework
          reviews, and comment on students in their team's caseload. */}
      {isHead && role === "head_coach" && (
        <HeadReassignPanel student={student} staff={staff} headRole="head_coach" />
      )}
      {isHead && role === "head_csm" && (
        <HeadReassignPanel student={student} staff={staff} headRole="head_csm" />
      )}
      {isHead && <HeadHomeworkReviewPanel student={student} />}
      {isHead && <HeadCommentsPanel student={student} />}
    </div>
  );
}

function OnboardingStatusBlock({ student }: { student: Student }) {
  if (!student.onboardingStatus) return null;
  const currentIdx = ONBOARDING_ORDER.indexOf(student.onboardingStatus);
  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="section-label mb-3">Onboarding status</div>
      <div className="flex flex-wrap items-center gap-2">
        {ONBOARDING_ORDER.map((status, i) => {
          const done = i < currentIdx;
          const current = i === currentIdx;
          return (
            <div key={status} className="flex items-center gap-2">
              <span
                className="flex items-center gap-1.5 rounded-[6px] border px-2.5 py-1 text-[13px]"
                style={{
                  borderColor: current ? "var(--foreground)" : "var(--border)",
                  backgroundColor: current ? "var(--secondary)" : "transparent",
                  color: done ? "var(--muted-foreground)" : "var(--foreground)",
                  fontWeight: current ? 600 : 400,
                }}
              >
                {done && (
                  <CheckCircle2
                    className="h-3.5 w-3.5"
                    strokeWidth={1.75}
                    style={{ color: "var(--signal)" }}
                  />
                )}
                {ONBOARDING_LABELS[status]}
              </span>
              {i < ONBOARDING_ORDER.length - 1 && (
                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
              )}
            </div>
          );
        })}
      </div>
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

function CoachMaterialsBlock({ content, week }: { content: CoachWeekContent; week: number }) {
  const hasContent =
    content.slidesUrl ||
    content.teachingNotes ||
    content.answerKey ||
    (content.coachMaterials && content.coachMaterials.length);
  if (!hasContent) return null;
  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="section-label mb-3">Coach materials · Week {week}</div>
      <div className="space-y-3 text-[14px]">
        {content.slidesUrl && (
          <a
            href={content.slidesUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 text-foreground underline underline-offset-2 transition-colors hover:opacity-70"
          >
            <Presentation className="h-[18px] w-[18px]" strokeWidth={1.75} />
            Presentation slides
          </a>
        )}
        {content.teachingNotes && (
          <div>
            <div className="mb-1 flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground">
              <FileText className="h-[18px] w-[18px]" strokeWidth={1.75} />
              Teaching notes
            </div>
            <p className="whitespace-pre-line text-foreground">{content.teachingNotes}</p>
          </div>
        )}
        {content.answerKey && (
          <div>
            <div className="mb-1 flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground">
              <FileText className="h-[18px] w-[18px]" strokeWidth={1.75} />
              Answer key
            </div>
            <p className="whitespace-pre-line text-foreground">{content.answerKey}</p>
          </div>
        )}
        {content.coachMaterials && content.coachMaterials.length > 0 && (
          <div className="space-y-1.5">
            {content.coachMaterials.map((m, i) => (
              <a
                key={i}
                href={m.url}
                target="_blank"
                rel="noreferrer"
                className="block text-foreground underline underline-offset-2 transition-colors hover:opacity-70"
              >
                {m.label}
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function WinsSection({ student }: { student: Student }) {
  const wins = student.wins ?? [];
  if (wins.length === 0) return null;
  const sorted = [...wins].sort((a, b) => b.at.localeCompare(a.at));
  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="mb-4 flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
        <div className="section-label">Wins log</div>
      </div>
      <div className="space-y-2.5">
        {sorted.map((w) => (
          <div
            key={w.id}
            className="flex items-start gap-3 rounded-[8px] border border-border bg-background px-4 py-3"
          >
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-[12px] font-semibold text-foreground">
              {w.week}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[14px] text-foreground">{w.text}</p>
              <p className="mt-0.5 text-[12px] tabular-nums text-muted-foreground">
                Week {w.week} ·{" "}
                {new Date(w.at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
