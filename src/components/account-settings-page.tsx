import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronRight, Globe } from "lucide-react";
import { useStore } from "@/lib/store";
import { useI18n } from "@/lib/i18n";
import { PauseRequestCard } from "@/components/pause-request-card";

/**
 * Account settings page for students.
 *
 * Holds program-level account controls that don't belong in the main
 * navigation or the Support page: the pause request and the time-zone
 * setting. The pause card was moved here from the Support page (audit item
 * A7).
 */
export function AccountSettingsPage() {
  const { getStudent, state, requestPause, setTimezone } = useStore();
  const { t } = useI18n();

  // myStudent comes from the authenticated session in the store.
  return (
    <AccountSettingsInner
      getStudent={getStudent}
      state={state}
      requestPause={requestPause}
      setTimezone={setTimezone}
      t={t}
    />
  );
}

function AccountSettingsInner({
  getStudent,
  state,
  requestPause,
  setTimezone,
  t,
}: {
  getStudent: ReturnType<typeof useStore>["getStudent"];
  state: ReturnType<typeof useStore>["state"];
  requestPause: ReturnType<typeof useStore>["requestPause"];
  setTimezone: ReturnType<typeof useStore>["setTimezone"];
  t: (key: string, fallback?: string) => string;
}) {
  const { myStudent } = useStore();
  const studentId = myStudent?.id ?? "";
  const student = getStudent(studentId);

  if (!student) {
    return (
      <div className="mx-auto w-full max-w-[720px] px-5 py-8 sm:px-6">
        <p className="text-muted-foreground">{t("common.notFound")}</p>
      </div>
    );
  }

  const csm = state.staff.find((s) => s.id === student.csmId);
  const csmFirst = csm?.name.split(" ")[0] ?? t("common.yourCsm");

  return (
    <div className="mx-auto w-full max-w-[720px] px-5 py-8 sm:px-6">
      <Link
        to="/portal"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ChevronRight className="h-4 w-4 rotate-180" strokeWidth={1.5} />
        {t("common.backToHome")}
      </Link>

      <div className="mt-4 mb-6">
        <h1 className="font-display text-[28px] font-extrabold leading-tight text-foreground sm:text-[32px]">
          {t("settings.title")}
        </h1>
        <p className="mt-1.5 text-[15px] text-muted-foreground">{t("settings.subtitle")}</p>
      </div>

      <div className="space-y-6">
        {/* Time zone */}
        <TimeZoneCard
          timezone={student.timezone}
          onSave={(tz) => setTimezone(studentId, tz)}
          t={t}
        />

        {/* Pause program — moved here from the Support page */}
        <PauseRequestCard student={student} csmFirst={csmFirst} onRequest={requestPause} />
      </div>
    </div>
  );
}

function TimeZoneCard({
  timezone,
  onSave,
  t,
}: {
  timezone: string | undefined;
  onSave: (tz: string) => void;
  t: (key: string, fallback?: string) => string;
}) {
  const [tz, setTz] = useState(timezone ?? "");
  const [saved, setSaved] = useState(false);

  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="flex items-center gap-2">
        <Globe className="h-[18px] w-[18px] text-muted-foreground" strokeWidth={1.75} />
        <div className="section-label">{t("settings.timeZoneLabel")}</div>
      </div>
      <p className="mt-3 text-[15px] text-muted-foreground">{t("settings.timeZoneDesc")}</p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <input
          value={tz}
          onChange={(e) => {
            setTz(e.target.value);
            setSaved(false);
          }}
          placeholder="e.g. Asia/Riyadh"
          className="flex-1 rounded-md border border-input bg-background px-3 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
        />
        <button
          type="button"
          onClick={() => {
            if (tz.trim()) {
              onSave(tz.trim());
              setSaved(true);
            }
          }}
          className="btn-primary"
        >
          {t("common.save")}
        </button>
      </div>
      {saved && <p className="mt-2 text-[13px] text-foreground">{t("settings.timeZoneSaved")}</p>}
    </div>
  );
}
