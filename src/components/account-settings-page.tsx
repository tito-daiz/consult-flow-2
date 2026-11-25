import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronRight, Globe } from "lucide-react";
import { useStore } from "@/lib/store";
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

  // The signed-in student — the store exposes myStudent from the auth user.
  const student = state.students.length > 0 ? null : null;
  void student;

  // myStudent comes from the authenticated session in the store.
  return <AccountSettingsInner getStudent={getStudent} state={state} requestPause={requestPause} setTimezone={setTimezone} />;
}

function AccountSettingsInner({
  getStudent,
  state,
  requestPause,
  setTimezone,
}: {
  getStudent: ReturnType<typeof useStore>["getStudent"];
  state: ReturnType<typeof useStore>["state"];
  requestPause: ReturnType<typeof useStore>["requestPause"];
  setTimezone: ReturnType<typeof useStore>["setTimezone"];
}) {
  const { myStudent } = useStore();
  const studentId = myStudent?.id ?? "";
  const student = getStudent(studentId);

  if (!student) {
    return (
      <div className="mx-auto w-full max-w-[720px] px-5 py-8 sm:px-6">
        <p className="text-muted-foreground">Student not found.</p>
      </div>
    );
  }

  const csm = state.staff.find((s) => s.id === student.csmId);
  const csmFirst = csm?.name.split(" ")[0] ?? "your Customer Success Manager";

  return (
    <div className="mx-auto w-full max-w-[720px] px-5 py-8 sm:px-6">
      <Link
        to="/portal"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ChevronRight className="h-4 w-4 rotate-180" strokeWidth={1.5} />
        Back to home
      </Link>

      <div className="mt-4 mb-6">
        <h1 className="font-display text-[28px] font-extrabold leading-tight text-foreground sm:text-[32px]">
          Account settings
        </h1>
        <p className="mt-1.5 text-[15px] text-muted-foreground">
          Manage your time zone and program status.
        </p>
      </div>

      <div className="space-y-6">
        {/* Time zone */}
        <TimeZoneCard
          timezone={student.timezone}
          onSave={(tz) => setTimezone(studentId, tz)}
        />

        {/* Pause program — moved here from the Support page */}
        <PauseRequestCard
          student={student}
          csmFirst={csmFirst}
          onRequest={requestPause}
        />
      </div>
    </div>
  );
}

function TimeZoneCard({
  timezone,
  onSave,
}: {
  timezone: string | undefined;
  onSave: (tz: string) => void;
}) {
  const [tz, setTz] = useState(timezone ?? "");
  const [saved, setSaved] = useState(false);

  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="flex items-center gap-2">
        <Globe className="h-[18px] w-[18px] text-muted-foreground" strokeWidth={1.75} />
        <div className="section-label">TIME ZONE</div>
      </div>
      <p className="mt-3 text-[15px] text-muted-foreground">
        Your time zone is used to show call times in your local time.
      </p>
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
          Save
        </button>
      </div>
      {saved && (
        <p className="mt-2 text-[13px] text-foreground">Time zone saved.</p>
      )}
    </div>
  );
}