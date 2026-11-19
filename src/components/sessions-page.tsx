import { Link } from "@tanstack/react-router";
import { Video, CalendarPlus, ArrowRight, ChevronRight } from "lucide-react";
import { useStore } from "@/lib/store";
import { getWeekContent, TOTAL_WEEKS } from "@/lib/program-data";

const CSM_SLOTS = [
  "Tomorrow · 10:00 AM",
  "Tomorrow · 2:00 PM",
  "Friday · 11:00 AM",
  "Friday · 3:30 PM",
];

const initials = (name: string) =>
  name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");

export function SessionsPage({ studentId }: { studentId: string }) {
  const { getStudent, state, bookCsmCall } = useStore();
  const student = getStudent(studentId);
  if (!student) return <div className="text-muted-foreground">Student not found.</div>;

  const csm = state.staff.find((s) => s.id === student.csmId);
  const csmFirst = csm?.name.split(" ")[0] ?? "your CSM";
  const coach = state.staff.find((s) => s.id === student.coachId);

  // Build a unified list of ALL upcoming calls (coaching + support)
  const upcoming: {
    id: string;
    type: "coaching" | "support";
    with: string;
    role: string;
    week?: number | undefined;
    slot: string;
    videoLink?: string | undefined;
  }[] = [];

  if (student.bookedCall) {
    upcoming.push({
      id: "booked-coaching",
      type: "coaching",
      with: coach?.name ?? "your coach",
      role: "Coach",
      week: student.bookedCall.week,
      slot: student.bookedCall.slot,
      videoLink: student.bookedCall.videoLink,
    });
  }
  // CSM support calls from sessions with outcome "Upcoming"
  for (const sess of state.sessions) {
    if (sess.studentId === student.id && sess.outcome === "Upcoming" && sess.type === "csm") {
      upcoming.push({
        id: sess.id,
        type: "support",
        with: csm?.name ?? "your CSM",
        role: "Customer Success Manager",
        slot: sess.slot ?? "Scheduled",
        videoLink: sess.videoLink,
      });
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1120px] px-5 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="font-display text-[28px] font-extrabold leading-tight text-foreground sm:text-[32px]">
          Sessions
        </h1>
        <p className="mt-1.5 text-[15px] text-muted-foreground">
          Your upcoming coaching calls and support bookings.
        </p>
      </div>

      <div className="space-y-6">
        {/* Upcoming calls — unified list */}
        <div className="rounded-[14px] border border-border bg-card p-6">
          <div className="section-label">UPCOMING CALLS</div>
          {upcoming.length === 0 ? (
            <div className="mt-4 space-y-3">
              <p className="text-[15px] text-muted-foreground">
                No calls booked yet. Book your Week {student.currentWeek} coaching call to unlock
                this week's homework, or book a support call with {csmFirst} anytime.
              </p>
              <Link
                to="/portal/week/$week"
                params={{ week: String(student.currentWeek) }}
                className="btn-primary"
              >
                <CalendarPlus className="h-[18px] w-[18px]" strokeWidth={1.75} />
                Book Week {student.currentWeek} coaching call
                <ChevronRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
              </Link>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {upcoming.map((call) => (
                <div
                  key={call.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-border bg-background px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="portal-avatar flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
                      aria-hidden
                    >
                      {initials(call.with)}
                    </div>
                    <div>
                      <div className="text-[15px] font-semibold text-foreground">
                        {call.type === "coaching"
                          ? `Coaching call${call.week ? ` — Week ${call.week}` : ""}`
                          : "Support call"}
                      </div>
                      <div className="text-[13px] tabular-nums text-muted-foreground">
                        {call.slot}
                      </div>
                      <div className="text-[12px] text-muted-foreground">
                        with {call.with} · {call.role}
                      </div>
                    </div>
                  </div>
                  {call.videoLink && (
                    <a
                      href={call.videoLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 rounded-[6px] border border-border bg-card px-4 py-2.5 text-[14px] font-medium text-foreground transition-colors hover:border-foreground"
                    >
                      <Video className="h-[18px] w-[18px]" strokeWidth={1.75} />
                      Join video call
                      <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Book a support call */}
        <div className="rounded-[14px] border border-border bg-card p-6">
          <div className="section-label">BOOK A SUPPORT CALL</div>
          <div className="mt-4 flex items-center gap-3">
            <div className="portal-avatar flex h-11 w-11 items-center justify-center rounded-full text-sm font-semibold">
              {csm ? initials(csm.name) : "—"}
            </div>
            <div>
              <div className="font-display text-lg font-bold leading-tight text-foreground">
                {csm?.name}
              </div>
              <div className="text-[13px] text-muted-foreground">Customer Success Manager</div>
            </div>
          </div>
          <p className="mt-3 text-[15px] text-muted-foreground">
            Book a support call any time, whatever week you're on.
          </p>
          <div className="mt-4 space-y-2">
            {CSM_SLOTS.map((slot) => (
              <button
                key={slot}
                onClick={() => bookCsmCall(studentId, slot)}
                className="btn-secondary tabular-nums"
              >
                {slot}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
