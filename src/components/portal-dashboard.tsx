import { Link } from "@tanstack/react-router";
import { MessageCircle, ChevronRight, ArrowRight, Video, BookOpen, TrendingUp } from "lucide-react";
import { useStore } from "@/lib/store";
import { getWeekContentFor, totalWeeksFor } from "@/lib/program-data";
import { computeNextStep } from "@/lib/metrics";
import { cn } from "@/lib/utils";
import { metric1TrendString, resultsMetric1Label } from "@/lib/results";
import { FirstLoginOnboarding } from "@/components/first-login-onboarding";
import { StudentOutcomesCard } from "@/components/outcomes-log";
import { useI18n } from "@/lib/i18n";
import type { Student } from "@/lib/types";

const initials = (name: string) =>
  name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");

export function PortalDashboard({ studentId }: { studentId: string }) {
  const { getStudent, state } = useStore();
  const { t } = useI18n();
  const student = getStudent(studentId);

  if (!student) {
    return <div className="text-muted-foreground">{t("common.notFound")}</div>;
  }

  const coach = state.staff.find((s) => s.id === student.coachId);
  const csm = state.staff.find((s) => s.id === student.csmId);
  const content = getWeekContentFor(student.currentWeek, student.programKey);
  const firstName = student.name.split(" ")[0] ?? student.name;
  const totalWeeks = totalWeeksFor(student.programKey);
  const csmFirst = csm?.name.split(" ")[0] ?? t("common.yourCsm");
  const next = computeNextStep(student, coach?.name ?? "", csm?.name ?? "");

  // Full first-login onboarding — replaces the dashboard until finished.
  if (student.onboarded === false) {
    return (
      <div className="portal">
        <section className="lime-band">
          <div className="mx-auto w-full max-w-[1120px] px-5 pb-10 pt-12 sm:px-6">
            <div className="section-label" style={{ color: "var(--ink-muted)" }}>
              {t("common.gettingStarted")}
            </div>
          </div>
        </section>
        <div className="mx-auto w-full max-w-[1120px] px-5 py-10 sm:px-6">
          <FirstLoginOnboarding student={student} />
        </div>
      </div>
    );
  }

  // Active announcement
  const announcement = state.announcements.find(
    (a) => new Date(a.activeUntil).getTime() > Date.now(),
  );

  // Compact "your next call" summary for the right column
  const nextCall = student.bookedCall;

  return (
    <div className="portal">
      {/* ---------- LIME WELCOME BAND ---------- */}
      <section className="lime-band">
        <div className="mx-auto w-full max-w-[1120px] px-5 pb-12 pt-14 sm:px-6 sm:pb-12 sm:pt-14">
          <div className="section-label" style={{ color: "var(--ink-muted)" }}>
            {t("common.weekLabel")} {student.currentWeek} {t("common.ofLabel")} {totalWeeks}
          </div>
          <h1 className="mt-2 font-display text-[32px] font-extrabold leading-[1.05] text-foreground sm:text-[44px]">
            {t("dash.welcomePrefix")} {firstName}
          </h1>
          {student.goal && (
            <p
              className="mt-2 text-[15px] text-foreground/80"
              style={{ color: "var(--ink-muted)" }}
            >
              {t("dash.yourGoal")} {student.goal}
            </p>
          )}

          {/* 12-segment progress track — reveals left to right on load */}
          <div className="mt-6 flex gap-1">
            {Array.from({ length: totalWeeks }, (_, i) => i + 1).map((w) => {
              const st =
                w < student.currentWeek ? "done" : w === student.currentWeek ? "current" : "future";
              return (
                <div
                  key={w}
                  className={cn(
                    "seg-reveal h-2 flex-1 rounded-[2px]",
                    st === "done" && "bg-foreground",
                    st === "current" && "bg-card ring-2 ring-foreground",
                    st === "future" && "bg-foreground/15",
                  )}
                  style={{ animationDelay: `${w * 40}ms` }}
                />
              );
            })}
          </div>
          <p className="mt-3 text-sm tabular-nums" style={{ color: "var(--ink-muted)" }}>
            {student.weeksCompleted} {t("common.of")} {totalWeeks} {t("dash.weeksComplete")}
          </p>
        </div>
      </section>

      {/* ---------- MAIN AREA ---------- */}
      <div className="mx-auto w-full max-w-[1120px] px-5 py-8 sm:px-6">
        {/* Active announcement */}
        {announcement && (
          <div className="mb-6 rounded-[8px] border border-border bg-card px-5 py-3 text-[15px] text-foreground">
            <span className="section-label mr-2 align-middle">{t("dash.announcement")}</span>
            {announcement.text}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.86fr_1fr]">
          {/* ---------- LEFT COLUMN ---------- */}
          <div className="space-y-6">
            {/* THIS WEEK — the next-step engine card */}
            <div className="card-shadow rounded-[14px] border border-border bg-card p-6">
              <div className="section-label">{t("dash.thisWeekLabel")}</div>
              <div className="card-ink mt-3 inline-block rounded-lg px-4 pb-2.5 pt-1.5">
                <span className="font-display text-[22px] font-extrabold leading-tight sm:text-[28px]">
                  {t("common.week")} {student.currentWeek} · {content.title}
                </span>
              </div>
              <p className="mt-4 text-base leading-relaxed text-foreground">{next.message}</p>
              {next.secondaryLine && (
                <p className="mt-2 text-[14px] text-muted-foreground">{next.secondaryLine}</p>
              )}
              <Link
                to={next.ctaTo ?? "/portal/program"}
                className="btn-primary mt-6 w-full sm:w-auto"
              >
                {next.ctaLabel}
                <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
              </Link>
            </div>

            {/* "View full program" quiet link — full roadmap lives on Program */}
            <div>
              <Link
                to="/portal/program"
                className="inline-flex items-center gap-1 text-[14px] text-muted-foreground transition-colors hover:text-foreground"
              >
                {t("dash.viewFullProgram")}
                <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
              </Link>
            </div>

            {/* Level 3: Results trend — replaces the milestones tracker */}
            <ResultsTrendCard student={student} />

            {/* Level 3: Career outcomes log — replaces the leads results numbers */}
            <StudentOutcomesCard studentId={studentId} />
          </div>

          {/* ---------- RIGHT COLUMN ---------- */}
          <div className="space-y-6">
            <div className="section-label">{t("dash.yourSupport")}</div>

            {/* Your next call — compact summary (booking lives on Sessions) */}
            <div className="rounded-[14px] border border-border bg-card p-6">
              <div className="section-label">{t("dash.yourNextCall")}</div>
              {nextCall ? (
                <div className="mt-3 space-y-3">
                  <div>
                    <div className="text-[15px] font-semibold text-foreground">
                      {t("dash.coachingCallWeek")} {nextCall.week}
                    </div>
                    <div className="text-[13px] tabular-nums text-muted-foreground">
                      {nextCall.slot}
                    </div>
                  </div>
                  {nextCall.videoLink ? (
                    <a
                      href={nextCall.videoLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 rounded-[6px] border border-border bg-card px-4 py-2.5 text-[14px] font-medium text-foreground transition-colors hover:border-foreground"
                    >
                      <Video className="h-[18px] w-[18px]" strokeWidth={1.75} />
                      {t("dash.joinVideoCall")}
                    </a>
                  ) : (
                    <p className="text-[13px] text-muted-foreground">
                      {t("dash.joinInCalendarInvite")}
                    </p>
                  )}
                </div>
              ) : (
                <p className="mt-3 text-[14px] text-muted-foreground">
                  {t("dash.noCallYet")} {student.currentWeek} {t("dash.noCallYet2")}
                </p>
              )}
              <Link
                to="/portal/sessions"
                className="mt-4 inline-flex items-center gap-1 text-[13px] font-medium text-foreground transition-colors hover:opacity-70"
              >
                {t("dash.bookSupportWith")} {csmFirst}
                <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
              </Link>
            </div>

            {/* Coach */}
            <div className="rounded-[14px] border border-border bg-card p-6">
              <div className="flex items-center gap-3">
                <div
                  className="portal-avatar flex h-11 w-11 items-center justify-center rounded-full text-sm font-semibold"
                  aria-hidden
                >
                  {coach ? initials(coach.name) : "—"}
                </div>
                <div>
                  <div className="font-display text-lg font-bold leading-tight text-foreground">
                    {coach?.name}
                  </div>
                  <div className="text-[13px] text-muted-foreground">{t("dash.coach")}</div>
                </div>
              </div>
              {coach?.email && (
                <a
                  href={`mailto:${coach.email}`}
                  className="mt-3 inline-block text-[15px] text-foreground underline underline-offset-2 transition-colors hover:text-muted-foreground"
                >
                  {coach.email}
                </a>
              )}
            </div>

            {/* CSM */}
            <div className="rounded-[14px] border border-border bg-card p-6">
              <div className="flex items-center gap-3">
                <div
                  className="portal-avatar flex h-11 w-11 items-center justify-center rounded-full text-sm font-semibold"
                  aria-hidden
                >
                  {csm ? initials(csm.name) : "—"}
                </div>
                <div>
                  <div className="font-display text-lg font-bold leading-tight text-foreground">
                    {csm?.name}
                  </div>
                  <div className="text-[13px] text-muted-foreground">{t("dash.csm")}</div>
                </div>
              </div>
              <p className="mt-3 text-[15px] text-muted-foreground">
                {t("dash.bookSupportAnytime")}
              </p>
              <Link to="/portal/sessions" className="btn-secondary mt-4 tabular-nums">
                {t("dash.bookSupportWith")} {csmFirst}
              </Link>
            </div>

            {/* WhatsApp — hidden when the link is empty or a placeholder (F). */}
            {student.whatsappLink &&
              student.whatsappLink !== "https://chat.whatsapp.com/demo-group-link" &&
              !student.whatsappLink.startsWith("https://wa.me/1555") && (
                <a
                  href={student.whatsappLink}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-3 rounded-[14px] border border-border bg-card p-6 transition-colors hover:border-foreground"
                >
                  <MessageCircle
                    className="h-[20px] w-[20px] shrink-0 text-foreground"
                    strokeWidth={1.75}
                  />
                  <div className="flex-1">
                    <div className="text-[15px] font-semibold text-foreground">
                      {t("dash.whatsappGroup")}
                    </div>
                    <div className="text-[13px] text-muted-foreground">
                      {t("dash.privateChannel")}
                    </div>
                  </div>
                  <ChevronRight
                    className="h-[18px] w-[18px] text-muted-foreground"
                    strokeWidth={1.75}
                  />
                </a>
              )}

            {/* Level 3: Playbook link */}
            <Link
              to="/portal/playbook"
              className="flex items-center gap-3 rounded-[14px] border border-border bg-card p-6 transition-colors hover:border-foreground"
            >
              <BookOpen className="h-[20px] w-[20px] shrink-0 text-foreground" strokeWidth={1.75} />
              <div className="flex-1">
                <div className="text-[15px] font-semibold text-foreground">
                  {t("dash.yourPlaybook")}
                </div>
                <div className="text-[13px] text-muted-foreground">{t("dash.playbookDesc")}</div>
              </div>
              <ChevronRight
                className="h-[18px] w-[18px] text-muted-foreground"
                strokeWidth={1.75}
              />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function ResultsTrendCard({ student }: { student: Student }) {
  const { t } = useI18n();
  const trend = metric1TrendString(student);
  const label = resultsMetric1Label();
  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="flex items-center gap-2">
        <TrendingUp className="h-[18px] w-[18px] text-muted-foreground" strokeWidth={1.75} />
        <div className="section-label">{t("dash.yourResults")}</div>
      </div>
      <p className="mt-2 text-[15px] text-muted-foreground">
        {student.goal ? `${t("dash.trackingToward")} ${student.goal}` : t("dash.trackEachWeek")}
      </p>
      {trend ? (
        <div className="mt-4">
          <div className="text-[13px] text-muted-foreground">
            {label} {t("dash.perWeek")}
          </div>
          <div className="mt-1 font-display text-[22px] font-extrabold tabular-nums text-foreground">
            {trend}
          </div>
        </div>
      ) : (
        <p className="mt-4 text-[14px] text-muted-foreground">{t("dash.noResultsYet")}</p>
      )}
    </div>
  );
}
