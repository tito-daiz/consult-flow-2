import { useMemo, useState } from "react";
import { PhoneCall, CheckCircle2, Clock, AlertCircle, CalendarPlus } from "lucide-react";
import { toast } from "sonner";
import { useStore } from "@/lib/store";
import { csmCalendarId } from "@/lib/config";
import {
  fetchCalendarFreeSlots,
  submitCalendarBooking,
  formatSlotLabel,
  extractVideoLink,
} from "@/lib/booking";
import {
  csmCallSchedule,
  csmCallStatus,
  CSM_CALL_LABELS,
  CSM_CALL_WEEKS,
  type CsmCallStatus,
} from "@/lib/csm-calls";
import type { Student } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Six-call scheduler — the guidebook's six mandatory CSM calls (Weeks 0, 2,
 * 4, 7, 10, 12). Shows each call's status (due / booked / done / late), lets
 * the CSM book a slot against their own calendar, and mark a call done.
 */
export function SixCallScheduler({
  student,
  onBook,
  onComplete,
}: {
  student: Student;
  onBook: (week: number, slot: string) => void;
  onComplete: (week: number, onTime: boolean) => void;
}) {
  const schedule = useMemo(() => csmCallSchedule(student), [student]);

  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="mb-1">
        <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
          Six CSM calls
        </h2>
        <p className="text-[13px] text-muted-foreground">
          The mandatory calls from the guidebook. Book each against your calendar, and mark it done
          when it happens.
        </p>
      </div>

      <div className="mt-4 space-y-3">
        {schedule.map((call) => (
          <CallRow
            key={call.week}
            student={student}
            week={call.week}
            label={call.label}
            status={call.status}
            purpose={call.purpose}
            onBook={onBook}
            onComplete={onComplete}
          />
        ))}
      </div>
    </div>
  );
}

function CallRow({
  student,
  week,
  label,
  status,
  purpose,
  onBook,
  onComplete,
}: {
  student: Student;
  week: number;
  label: string;
  status: CsmCallStatus;
  purpose: string;
  onBook: (week: number, slot: string) => void;
  onComplete: (week: number, onTime: boolean) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const recorded = student.csmCalls?.[week];

  const meta = STATUS_META[status];
  const Icon = meta.icon;

  return (
    <div
      className={cn(
        "rounded-[10px] border p-4 transition-colors",
        status === "late"
          ? "border-[var(--danger)]/40 bg-[var(--danger)]/5"
          : status === "done"
            ? "border-border bg-secondary/30"
            : "border-border bg-card",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className={cn(
              "mt-0.5 flex h-7 w-7 flex-none items-center justify-center rounded-[6px] border",
              meta.iconClass,
            )}
            aria-hidden
          >
            <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-[15px] font-semibold text-foreground">{label}</span>
              <span className="text-[12px] font-medium uppercase tracking-[0.04em] text-muted-foreground">
                Week {week}
              </span>
            </div>
            {recorded?.slot && (
              <p className="mt-0.5 text-[13px] text-muted-foreground">Booked: {recorded.slot}</p>
            )}
            {status === "done" && recorded?.completedAt && (
              <p className="mt-0.5 text-[13px] text-muted-foreground">
                Completed{" "}
                {new Date(recorded.completedAt).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                })}
                {recorded.onTime === false && " · late"}
              </p>
            )}
          </div>
        </div>
        <span
          className={cn(
            "flex-none rounded-[6px] px-2 py-0.5 text-[12px] font-medium uppercase tracking-[0.04em]",
            meta.badgeClass,
          )}
        >
          {meta.label}
        </span>
      </div>

      {/* Expand toggle */}
      {status !== "done" && (
        <button
          onClick={() => setExpanded((v) => !v)}
          className="mt-2 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          {expanded ? "Hide" : "Book / complete"}
        </button>
      )}

      {expanded && status !== "done" && (
        <div className="mt-3 border-t border-border pt-3">
          <p className="mb-3 text-[13px] text-muted-foreground">{purpose}</p>
          {status !== "booked" && <BookingInline student={student} week={week} onBook={onBook} />}
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              onClick={() => onComplete(week, status !== "late")}
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-card px-3 py-2 text-[13px] font-medium text-foreground transition-colors hover:border-foreground"
            >
              <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
              Mark done{status === "late" ? " (late)" : ""}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Inline slot picker + booking against the CSM's own calendar. */
function BookingInline({
  student,
  week,
  onBook,
}: {
  student: Student;
  week: number;
  onBook: (week: number, slot: string) => void;
}) {
  const [slots, setSlots] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bookingSlot, setBookingSlot] = useState<string | null>(null);
  const [showSlots, setShowSlots] = useState(false);

  const calendarId = csmCalendarId(student.csmId);

  const loadSlots = () => {
    setLoading(true);
    setError(null);
    const now = Date.now();
    fetchCalendarFreeSlots(calendarId, now, now + 14 * 86400000, student.timezone)
      .then((byDate) => {
        const all: string[] = [];
        for (const date of Object.keys(byDate).sort()) {
          const day = byDate[date];
          if (day?.slots) all.push(...day.slots);
        }
        setSlots(all.slice(0, 6));
        setLoading(false);
        setShowSlots(true);
      })
      .catch(() => {
        setError("Couldn't load available times right now.");
        setLoading(false);
      });
  };

  const handleBook = async (iso: string) => {
    setBookingSlot(iso);
    setError(null);
    try {
      const [firstName, ...rest] = student.name.split(" ");
      const res = await submitCalendarBooking({
        locationId: import.meta.env["VITE_LOCATION_ID"] ?? "5peUKqIL4Glpwmzguio7",
        calendarId,
        firstName: firstName ?? student.name,
        lastName: rest.join(" ") || "—",
        email: student.email,
        phone: student.phone || "",
        selectedSlot: iso,
        notes: `${CSM_CALL_LABELS[week] ?? `Week ${week} call`} — ${student.name}`,
      });
      const label = formatSlotLabel(iso, student.timezone);
      const video = extractVideoLink(res);
      onBook(week, label);
      toast.success(`Booked: ${label}${video ? " — video link sent" : ""}`);
      setBookingSlot(null);
      setShowSlots(false);
    } catch {
      setError("Booking failed. Please try again.");
      setBookingSlot(null);
    }
  };

  return (
    <div>
      {!showSlots ? (
        <button
          onClick={loadSlots}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-[6px] border border-foreground bg-secondary px-3 py-2 text-[13px] font-medium text-foreground transition-colors hover:bg-secondary/70"
        >
          <CalendarPlus className="h-4 w-4" strokeWidth={1.75} />
          {loading ? "Loading…" : "Book this call"}
        </button>
      ) : (
        <div className="space-y-2">
          {error && <p className="text-[13px] text-muted-foreground">{error}</p>}
          {slots.length === 0 && !error && (
            <p className="text-[13px] text-muted-foreground">
              No open slots in the next two weeks.
            </p>
          )}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {slots.map((iso) => {
              const label = formatSlotLabel(iso);
              const isBooking = bookingSlot === iso;
              return (
                <button
                  key={iso}
                  disabled={!!bookingSlot}
                  onClick={() => handleBook(iso)}
                  className="slot-btn tabular-nums disabled:opacity-50"
                >
                  {isBooking ? "Booking…" : label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

const STATUS_META: Record<
  CsmCallStatus,
  { icon: typeof Clock; label: string; iconClass: string; badgeClass: string }
> = {
  due: {
    icon: PhoneCall,
    label: "Due",
    iconClass: "border-border text-muted-foreground",
    badgeClass: "bg-secondary text-foreground",
  },
  booked: {
    icon: Clock,
    label: "Booked",
    iconClass: "border-border text-foreground",
    badgeClass: "bg-secondary text-foreground",
  },
  done: {
    icon: CheckCircle2,
    label: "Done",
    iconClass: "border-[var(--signal)]/40 text-[var(--signal)]",
    badgeClass: "bg-[var(--signal)]/15 text-[var(--signal)]",
  },
  late: {
    icon: AlertCircle,
    label: "Overdue",
    iconClass: "border-[var(--danger)]/40 text-[var(--danger)]",
    badgeClass: "bg-[var(--danger)]/10 text-[var(--danger)]",
  },
};
