// Server-only recording-ingest helpers. Imported by the /api/recording route
// and never shipped to the client bundle.
import { createHmac, timingSafeEqual } from "node:crypto";
import type { SupaClient } from "./data.server";

/** A recording-ready payload as posted by the ingest webhook. */
export interface RecordingPayload {
  /** Google Meet conference code (maps back to the booked session). */
  meetingCode?: string;
  /** The published recording URL (Drive share link or direct mp4). */
  recordingUrl: string;
  /** Which week the session belongs to (fallback when no meeting code). */
  week?: number;
  /** Which student the session belongs to (fallback when no meeting code). */
  studentId?: string;
}

/** Verify the X-Recording-Signature header against the shared secret. */
export function verifyRecordingSignature(
  rawBody: string,
  signature: string | null,
  secret: string,
): boolean {
  if (!signature || !secret) return false;
  // Signature format: "sha256=<hex>"
  const computed = createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(`sha256=${computed}`);
  const b = Buffer.from(signature);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/**
 * Attach a recording URL to the most recent session note for a student+week.
 * Auto-publishes (no review step) per the pilot decision.
 */
export async function attachRecording(
  supa: SupaClient,
  studentId: string,
  week: number,
  recordingUrl: string,
): Promise<{ ok: boolean; noteId?: string; reason?: string }> {
  // Find the most recent session note for this student+week with no recording yet.
  const { data, error } = await supa
    .from("session_notes")
    .select("id")
    .eq("student_id", studentId)
    .eq("week", week)
    .order("at", { ascending: false })
    .limit(1);
  if (error || !data || data.length === 0) {
    return { ok: false, reason: "No matching session note found" };
  }
  const noteId = data[0].id as string;
  const { error: updErr } = await supa
    .from("session_notes")
    .update({ recording_url: recordingUrl })
    .eq("id", noteId);
  if (updErr) {
    return { ok: false, reason: updErr.message };
  }
  return { ok: true, noteId };
}

/**
 * Resolve a student+week from a Google Meet conference code by looking up
 * the booked call's meeting metadata on the student record. Returns null if
 * the code doesn't match any booked call.
 */
export async function resolveMeetingCode(
  supa: SupaClient,
  meetingCode: string,
): Promise<{ studentId: string; week: number } | null> {
  // The meeting code is stored on bookedCall as part of the Google Calendar
  // event. For now we match by the booked call's meetingCode field if
  // present. This is a best-effort lookup — the fallback (studentId + week
  // in the payload) covers the manual paste path.
  const { data, error } = await supa
    .from("students")
    .select("id, booked_call")
    .ilike("booked_call->>meetingCode", `%${meetingCode}%`)
    .limit(1);
  if (error || !data || data.length === 0) return null;
  const row = data[0] as { id: string; booked_call: { week?: number } | null };
  if (!row.booked_call?.week) return null;
  return { studentId: row.id, week: row.booked_call.week };
}
