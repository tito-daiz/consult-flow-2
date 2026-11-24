/**
 * Calendar booking helpers — real availability + booking submission against
 * the connected round-robin coaching calendar. These endpoints are public
 * (calendar embeds are public), so they are safe to call from the browser.
 *
 * See the calendar integration skill for the request/response shapes.
 */

const BOOKING_API_URL = "https://backend.leadconnectorhq.com";
const VIBE_API_URL = "https://backend.leadconnectorhq.com/vibe-ai";

export interface FreeSlotsByDate {
  [date: string]: { slots: string[] };
}

export function getBrowserTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/** Clamp a requested range to today-or-later and a 31-day maximum. */
export function clampAvailabilityRange(startMs: number, endMs: number) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const startDate = Math.max(startMs, today.getTime());
  const maxEndDate = startDate + 31 * 24 * 60 * 60 * 1000;
  const endDate = Math.min(Math.max(endMs, startDate), maxEndDate);

  return { startDate, endDate };
}

/** Fetch free slots for a calendar over a date range. */
export async function fetchCalendarFreeSlots(
  calendarId: string,
  startMs: number,
  endMs: number,
  timezone?: string,
): Promise<FreeSlotsByDate> {
  const { startDate, endDate } = clampAvailabilityRange(startMs, endMs);
  const params = new URLSearchParams({
    startDate: String(startDate),
    endDate: String(endDate),
    timezone: timezone || getBrowserTimezone(),
  });

  const response = await fetch(`${BOOKING_API_URL}/calendars/${calendarId}/free-slots?${params}`);
  if (!response.ok) throw new Error("Failed to fetch calendar availability");
  return response.json() as Promise<FreeSlotsByDate>;
}

export interface BookingPayload {
  locationId: string;
  calendarId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  selectedSlot: string;
  selectedTimezone?: string;
  sessionId?: string;
  notes?: string;
}

/** Submit a real booking. Creates/updates the contact and the appointment. */
export async function submitCalendarBooking(payload: BookingPayload) {
  const response = await fetch(`${VIBE_API_URL}/booking/submit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...payload,
      selectedTimezone: payload.selectedTimezone ?? getBrowserTimezone(),
      sessionId: payload.sessionId ?? crypto.randomUUID(),
    }),
  });

  if (!response.ok) throw new Error("Booking submission failed");
  return response.json();
}

/** Format an ISO slot as a short relative label, e.g. "Tomorrow · 9:00 AM".
 *  Uses the given time zone (or the browser's) so the time matches what the
 *  student sees on their calendar. */
export function formatSlotLabel(iso: string, timezone?: string): string {
  const d = new Date(iso);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const slotDay = new Date(d);
  slotDay.setHours(0, 0, 0, 0);
  const diff = Math.round((slotDay.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));

  let dayLabel: string;
  if (diff === 0) dayLabel = "Today";
  else if (diff === 1) dayLabel = "Tomorrow";
  else dayLabel = d.toLocaleDateString(undefined, { weekday: "short" });

  const timeLabel = d.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
    timeZone: timezone,
  });
  return `${dayLabel} · ${timeLabel}`;
}

/** Best-effort extraction of a video link from a booking response. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function extractVideoLink(res: any): string | undefined {
  if (!res) return undefined;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const candidates: any[] = [
    res.videoLink,
    res.video_link,
    res.meetingLink,
    res.meeting_link,
    res.location,
    res.appointment?.videoLink,
    res.appointment?.meetingLink,
    res.data?.videoLink,
  ];
  for (const c of candidates) {
    if (typeof c === "string" && /^https?:\/\//.test(c)) return c;
  }
  return undefined;
}
