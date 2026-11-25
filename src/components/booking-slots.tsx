import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import type { Student } from "@/lib/types";
import { publicConfig } from "@/lib/config";
import {
  fetchCalendarFreeSlots,
  submitCalendarBooking,
  formatSlotLabel,
  extractVideoLink,
} from "@/lib/booking";

/**
 * Real coaching-call booking against the round-robin calendar.
 * Fetches live availability for the next 14 days and submits a real booking,
 * which creates the contact + appointment in the CRM. The parent receives the
 * chosen slot label and any video link returned.
 */
export function BookingSlots({
  student,
  week,
  onBook,
  calendarId,
}: {
  student: Student;
  week: number;
  onBook: (slot: string, videoLink?: string) => void;
  /** Calendar to book against. Defaults to the round-robin coaching calendar. */
  calendarId?: string | undefined;
}) {
  const [slots, setSlots] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bookingSlot, setBookingSlot] = useState<string | null>(null);

  const loadSlots = () => {
    setLoading(true);
    setError(null);
    const now = Date.now();
    fetchCalendarFreeSlots(
      calendarId ?? publicConfig.roundRobinCalendarId,
      now,
      now + 14 * 86400000,
      student.timezone,
    )
      .then((byDate) => {
        const all: string[] = [];
        for (const date of Object.keys(byDate).sort()) {
          const day = byDate[date];
          if (day?.slots) all.push(...day.slots);
        }
        setSlots(all.slice(0, 8));
        setLoading(false);
      })
      .catch(() => {
        setError("Couldn't load available times right now.");
        setLoading(false);
      });
  };

  useEffect(() => {
    loadSlots();
  }, []);

  const handleBook = async (iso: string) => {
    setBookingSlot(iso);
    setError(null);
    try {
      const [firstName, ...rest] = student.name.split(" ");
      const res = await submitCalendarBooking({
        locationId: publicConfig.locationId,
        calendarId: calendarId ?? publicConfig.roundRobinCalendarId,
        firstName: firstName ?? student.name,
        lastName: rest.join(" ") || "—",
        email: student.email,
        phone: student.phone || "",
        selectedSlot: iso,
        notes: `Week ${week} coaching call — ${student.name}`,
      });
      const label = formatSlotLabel(iso, student.timezone);
      const videoLink = extractVideoLink(res);
      onBook(label, videoLink);
    } catch {
      setError("Booking failed. Please try again or request another time.");
      setBookingSlot(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
        Checking available times…
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">{error}</p>
        <button
          onClick={loadSlots}
          className="text-sm text-foreground underline underline-offset-2"
        >
          Try again
        </button>
      </div>
    );
  }

  if (slots.length === 0) {
    return (
      <p className="py-2 text-sm text-muted-foreground">
        No open slots in the next two weeks. Request another time below.
      </p>
    );
  }

  return (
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
            {isBooking && (
              <Loader2 className="mr-1.5 inline h-4 w-4 animate-spin" strokeWidth={1.75} />
            )}
            {label}
          </button>
        );
      })}
    </div>
  );
}
