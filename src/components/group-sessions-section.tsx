/**
 * Group session attendance (guidebook item 19).
 *
 * Ahmed Al-Qahtani leads weekly live group sessions. He has no login for
 * the pilot, so a CSM or VA logs attendance on his behalf with a one-tap
 * attendance list per session. This component shows logged sessions and
 * lets the CSM/VA log a new one.
 */

import { useState } from "react";
import { Users, Plus, Check } from "lucide-react";
import { useStore } from "@/lib/store";
import { ATTENDANCE_SCOPE } from "@/lib/group-sessions";
import type { Student, Staff } from "@/lib/types";
import { cn } from "@/lib/utils";

export function GroupSessionsSection({
  student,
  staff,
  currentStaffId,
}: {
  student: Student;
  staff: Staff[];
  currentStaffId: string;
}) {
  const { logGroupSession } = useStore();
  const [open, setOpen] = useState(false);
  const [week, setWeek] = useState(student.currentWeek);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [title, setTitle] = useState("");
  const [attendees, setAttendees] = useState<string[]>([student.id]);

  const sessions = student.groupSessions ?? [];
  const coach = staff.find((x) => x.id === student.coachId);
  const csm = staff.find((x) => x.id === student.csmId);

  // Build a quick roster of this student's coach + CSM + the student
  // (group sessions are cohort-wide, but for the pilot we log per-student
  // attendance; the attendee toggle is just this student).
  const toggleAttendee = (id: string) => {
    setAttendees((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSave = () => {
    const trimmed = title.trim();
    void logGroupSession(student.id, {
      week,
      date: new Date(date).toISOString(),
      ...(trimmed ? { title: trimmed } : {}),
      attendees,
      loggedBy: currentStaffId,
    });
    setOpen(false);
    setTitle("");
  };

  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="section-label mb-1">Group sessions · Ahmed Al-Qahtani</div>
      <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
        Live group session attendance
      </h2>
      <p className="mt-1 text-[13px] text-muted-foreground">
        Log weekly live group sessions. Attendance{" "}
        {ATTENDANCE_SCOPE === "individual_and_group" ? (
          <span className="font-medium text-foreground">counts toward the 80% threshold</span>
        ) : (
          <span className="text-muted-foreground">
            is tracked but not yet counted toward the 80% threshold (individual-only until
            management confirms)
          </span>
        )}
        .
      </p>

      {sessions.length > 0 && (
        <div className="mt-4 space-y-2">
          {sessions.map((gs) => {
            const attended = gs.attendees.includes(student.id);
            const logger = staff.find((x) => x.id === gs.loggedBy);
            return (
              <div
                key={gs.id}
                className="flex items-center justify-between rounded-[8px] border border-border px-3.5 py-2.5"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={cn(
                      "flex h-6 w-6 items-center justify-center rounded-full",
                      attended ? "bg-[var(--signal)]/15" : "bg-secondary",
                    )}
                  >
                    {attended ? (
                      <Check
                        className="h-3.5 w-3.5"
                        strokeWidth={2.5}
                        style={{ color: "var(--signal)" }}
                      />
                    ) : (
                      <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground" />
                    )}
                  </span>
                  <div>
                    <div className="text-[13px] font-medium text-foreground">
                      Week {gs.week}
                      {gs.title ? ` · ${gs.title}` : ""}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {new Date(gs.date).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                      })}
                      {logger ? ` · logged by ${logger.name.split(" ")[0]}` : ""}
                    </div>
                  </div>
                </div>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[11px] font-medium",
                    attended
                      ? "bg-[var(--signal)]/15 text-foreground"
                      : "bg-secondary text-muted-foreground",
                  )}
                >
                  {attended ? "Attended" : "Absent"}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {sessions.length === 0 && !open && (
        <p className="mt-4 text-[13px] text-muted-foreground">No group sessions logged yet.</p>
      )}

      {open && (
        <div className="mt-4 space-y-3 rounded-[10px] border border-border p-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[12px] font-medium text-muted-foreground">
                Week
              </label>
              <input
                type="number"
                min={1}
                max={12}
                value={week}
                onChange={(e) => setWeek(Number(e.target.value))}
                className="w-full rounded-[6px] border border-border bg-card px-3 py-2 text-[14px] text-foreground focus:border-foreground focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-muted-foreground">
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-[6px] border border-border bg-card px-3 py-2 text-[14px] text-foreground focus:border-foreground focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-muted-foreground">
              Topic (optional)
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. LinkedIn optimisation workshop"
              className="w-full rounded-[6px] border border-border bg-card px-3 py-2 text-[14px] text-foreground focus:border-foreground focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[12px] font-medium text-muted-foreground">
              Attendance
            </label>
            <button
              type="button"
              onClick={() => toggleAttendee(student.id)}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-[6px] border px-3 py-2.5 text-left text-[14px] transition-colors",
                attendees.includes(student.id)
                  ? "border-[var(--signal)]/40 bg-[var(--signal)]/10"
                  : "border-border bg-card",
              )}
            >
              <span
                className={cn(
                  "flex h-5 w-5 items-center justify-center rounded-full border",
                  attendees.includes(student.id)
                    ? "border-[var(--signal)] bg-[var(--signal)]"
                    : "border-border",
                )}
              >
                {attendees.includes(student.id) && (
                  <Check className="h-3 w-3 text-white" strokeWidth={3} />
                )}
              </span>
              <span className="font-medium text-foreground">{student.name}</span>
              <span className="text-muted-foreground">— the student</span>
            </button>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-[6px] border border-border px-4 py-2 text-[13px] font-medium text-muted-foreground hover:bg-secondary"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="rounded-[6px] bg-foreground px-4 py-2 text-[13px] font-medium text-background hover:opacity-90"
            >
              Log attendance
            </button>
          </div>
        </div>
      )}

      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-4 inline-flex items-center gap-1.5 rounded-[6px] border border-border px-3.5 py-2 text-[13px] font-medium text-foreground transition-colors hover:bg-secondary"
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          Log group session
        </button>
      )}

      <p className="mt-3 text-[11px] text-muted-foreground">
        Logged by {csm?.name.split(" ")[0] ?? "CSM"} or the VA on Ahmed's behalf. The 80% scope is
        configurable: currently{" "}
        <span className="font-medium">
          {ATTENDANCE_SCOPE === "individual_and_group" ? "individual + group" : "individual only"}
        </span>
        .
      </p>
    </div>
  );
}
