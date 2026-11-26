import { Link } from "@tanstack/react-router";
import { MessageSquare, Mail, ChevronRight, FileText, Download, Settings } from "lucide-react";
import { useStore } from "@/lib/store";
import { WEEK_CONTENT } from "@/lib/program-data";
import { weekLocked } from "@/lib/metrics";
import { publicConfig } from "@/lib/config";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { MessageThread } from "@/components/message-thread";

const initials = (name: string) =>
  name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");

export function SupportPage({ studentId }: { studentId: string }) {
  const { getStudent, state } = useStore();
  const { t } = useI18n();
  const student = getStudent(studentId);
  if (!student) return <div className="text-muted-foreground">{t("common.notFound")}</div>;

  const coach = state.staff.find((s) => s.id === student.coachId);
  const csm = state.staff.find((s) => s.id === student.csmId);
  const csmFirst = csm?.name.split(" ")[0] ?? t("common.yourCsm");

  // Resources library — derived from WEEK_CONTENT, grouped by week, unlocked weeks only
  const resources = WEEK_CONTENT.filter((w) => !weekLocked(student, w.week)).flatMap((w) => {
    const items: { week: number; label: string; type: string }[] = [];
    for (const m of w.materials ?? [])
      items.push({ week: w.week, label: m.label, type: "Download" });
    for (const r of w.resources) items.push({ week: w.week, label: r.label, type: r.type });
    return items;
  });

  return (
    <div className="mx-auto w-full max-w-[1120px] px-5 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="font-display text-[28px] font-extrabold leading-tight text-foreground sm:text-[32px]">
          {t("support.title")}
        </h1>
        <p className="mt-1.5 text-[15px] text-muted-foreground">{t("support.subtitle")}</p>
      </div>

      <div className="space-y-6">
        {/* Coach */}
        <div className="rounded-[14px] border border-border bg-card p-6">
          <div className="section-label">{t("support.yourCoach")}</div>
          <div className="mt-4 flex items-center gap-3">
            <div className="portal-avatar flex h-11 w-11 items-center justify-center rounded-full text-sm font-semibold">
              {coach ? initials(coach.name) : "—"}
            </div>
            <div>
              <div className="font-display text-lg font-bold leading-tight text-foreground">
                {coach?.name}
              </div>
              <div className="text-[13px] text-muted-foreground">{t("dash.coach")}</div>
            </div>
          </div>
          {coach && (
            <a
              href={`mailto:${coach.email}`}
              className="mt-3 inline-flex items-center gap-1.5 text-[14px] text-foreground underline underline-offset-2 hover:text-muted-foreground"
            >
              <Mail className="h-3.5 w-3.5" strokeWidth={1.75} />
              {coach.email}
            </a>
          )}
        </div>

        {/* CSM */}
        <div className="rounded-[14px] border border-border bg-card p-6">
          <div className="section-label">{t("support.yourCsm")}</div>
          <div className="mt-4 flex items-center gap-3">
            <div className="portal-avatar flex h-11 w-11 items-center justify-center rounded-full text-sm font-semibold">
              {csm ? initials(csm.name) : "—"}
            </div>
            <div>
              <div className="font-display text-lg font-bold leading-tight text-foreground">
                {csm?.name}
              </div>
              <div className="text-[13px] text-muted-foreground">{t("dash.csm")}</div>
            </div>
          </div>
          {csm && (
            <a
              href={`mailto:${csm.email}`}
              className="mt-3 inline-flex items-center gap-1.5 text-[14px] text-foreground underline underline-offset-2 hover:text-muted-foreground"
            >
              <Mail className="h-3.5 w-3.5" strokeWidth={1.75} />
              {csm.email}
            </a>
          )}
          <p className="mt-3 text-[15px] text-muted-foreground">{t("support.bookAnytime")}</p>
          <Link to="/portal/sessions" className="btn-secondary mt-4 tabular-nums">
            {t("support.bookWith")} {csmFirst}
            <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
          </Link>
        </div>

        {/* WhatsApp 1:1 + community group */}
        <a
          href={student.whatsappLink}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-4 rounded-[14px] border border-border bg-card p-6 transition-colors hover:border-foreground"
        >
          <MessageSquare className="h-5 w-5 text-muted-foreground" strokeWidth={1.75} />
          <div className="flex-1">
            <div className="text-[15px] font-semibold text-foreground">
              {t("support.messageTeam")}
            </div>
            <div className="text-[13px] text-muted-foreground">{t("support.chatWithCsm")}</div>
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
        </a>
        <a
          href={publicConfig.communityGroupLink}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-4 rounded-[14px] border border-border bg-card p-6 transition-colors hover:border-foreground"
        >
          <MessageSquare className="h-5 w-5 text-muted-foreground" strokeWidth={1.75} />
          <div className="flex-1">
            <div className="text-[15px] font-semibold text-foreground">
              {t("support.community")}
            </div>
            <div className="text-[13px] text-muted-foreground">{t("support.privateChannel")}</div>
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
        </a>

        {/* In-portal message thread */}
        <MessageThread studentId={studentId} variant="student" />

        {/* Account settings link — Pause moved to /portal/account */}
        <Link
          to="/portal/account"
          className="flex items-center gap-4 rounded-[14px] border border-border bg-card p-6 transition-colors hover:border-foreground"
        >
          <Settings className="h-5 w-5 text-muted-foreground" strokeWidth={1.75} />
          <div className="flex-1">
            <div className="text-[15px] font-semibold text-foreground">
              {t("support.accountSettings")}
            </div>
            <div className="text-[13px] text-muted-foreground">{t("support.accountDesc")}</div>
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
        </Link>

        {/* Resources library */}
        <div className="rounded-[14px] border border-border bg-card p-6">
          <div className="section-label">{t("support.resourcesLib")}</div>
          {resources.length === 0 ? (
            <p className="mt-4 text-[15px] text-muted-foreground">{t("support.resourcesUnlock")}</p>
          ) : (
            <div className="mt-4 divide-y divide-border">
              {resources.map((r, i) => (
                <div key={`${r.week}-${r.label}-${i}`} className="flex items-center gap-3 py-3">
                  {r.type === "Download" ? (
                    <Download className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                  ) : (
                    <FileText className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                  )}
                  <span className="flex-1 text-[15px] text-foreground">{r.label}</span>
                  <span className="text-[13px] tabular-nums text-muted-foreground">
                    {t("common.week")} {String(r.week).padStart(2, "0")} · {r.type}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
