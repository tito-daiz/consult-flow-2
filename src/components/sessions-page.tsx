import { Link } from "@tanstack/react-router";
import { Video, CalendarPlus, ArrowRight, ChevronRight } from "lucide-react";
import { useStore } from "@/lib/store";
import { getWeekContent } from "@/lib/program-data";

const CSM_SLOTS = [
  "Tomorrow · 10:00 AM",
  "Tomorrow · 2:00 PM",
  "Friday · 11:00 AM",
  "Friday · 3:30 PM",
];

const initials = (name: string) =>
  name.split(" ").map((p) => p[0]).slice(0, 2).join("");

export function SessionsPage({ studentId }: { studentId: string }) {
  const { getStudent, state, bookCsmCall } = useStore();
  const student = getStudent(studentId);
  if (!student) return <div className="text-muted-foreground">Student not found.</div>;

  const csm = state.staff.find((s) => s.id === student.csmId);
  const hasBookedCall = !!student.bookedCall;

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
        <div className="card-shadow rounded-[14px] border border-border bg-card p-6">
          <div className="section-label">YOUR NEXT COACHING CALL</div>
          {hasBookedCall && student.bookedCall ? (
            <div className="mt-4 space-y-4">
              <div>
                <h2 className="font-display text-[20px] font-bold leading-tight text-foreground">
                  Week {student.bookedCall.week} · {getWeekContent(student.bookedCall.week).title}
                </h2>
                <p className="mt-1 text-[15px] tabular-nums text-muted-foreground">
                  {student.bookedCall.slot}
                </p>
              </div>
              <a
                href={student.bookedCall.videoLink}
                target="_blank"
                rel="noreferrer"
                className="btn-primary"
              >
                <Video className="h-[18px] w-[18px]" strokeWidth={1.75} />
                Join video call
                <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
              </a>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              <p className="text-[15px] text-muted-foreground">
                No coaching call booked yet. Book your Week {student.currentWeek} call to unlock this
                week's homework.
              </p>
              <Link
                to="/portal/week/$week"
                params={{ week: String(student.currentWeek) }}
                className="btn-primary"
              >
                <CalendarPlus className="h-[18px] w-[18px]" strokeWidth={1.75} />
                Book Week {student.currentWeek} call
                <ChevronRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
              </Link>
            </div>
          )}
        </div>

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
