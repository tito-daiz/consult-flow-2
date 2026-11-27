/**
 * Recording-ingest webhook — Google Meet (Workspace) recording-ready → app.
 *
 * When Google publishes a Meet recording to Drive, a Drive push
 * notification (or a manual/cron POST) fires this endpoint with the
 * conference code + the recording's Drive URL. The route verifies the
 * shared secret, resolves the conference code to a student + week, and
 * attaches the recording URL to the matching session_notes row —
 * auto-publishing (no review step) per the pilot decision.
 *
 * Fallback: if no meeting code is sent, the caller passes studentId + week
 * directly (the manual-paste / cron path).
 */

import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  verifyRecordingSignature,
  attachRecording,
  resolveMeetingCode,
} from "@/lib/recording.server";

const RecordingSchema = z.object({
  meetingCode: z.string().optional(),
  recordingUrl: z.string().url(),
  week: z.number().int().min(1).max(12).optional(),
  studentId: z.string().uuid().optional(),
});

export const Route = createFileRoute("/api/recording")({
  server: {
    handlers: {
      POST: async (ctx) => {
        const request = ctx.request;

        // --- 1. Verify signature secret ---
        const secret = process.env["RECORDING_WEBHOOK_SECRET"] ?? "";
        if (!secret) {
          return new Response(
            JSON.stringify({
              error:
                "RECORDING_WEBHOOK_SECRET is not set. Configure it before accepting recordings.",
            }),
            { status: 503, headers: { "Content-Type": "application/json" } },
          );
        }
        const rawBody = await request.text();
        const signature = request.headers.get("x-recording-signature");
        if (!verifyRecordingSignature(rawBody, signature, secret)) {
          return new Response(JSON.stringify({ error: "Unauthorized" }), {
            status: 401,
            headers: { "Content-Type": "application/json" },
          });
        }

        // --- 2. Parse + validate ---
        let body: unknown;
        try {
          body = JSON.parse(rawBody);
        } catch {
          return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
            status: 400,
            headers: { "Content-Type": "application/json" },
          });
        }
        const parsed = RecordingSchema.safeParse(body);
        if (!parsed.success) {
          return new Response(
            JSON.stringify({ error: "Validation failed", details: parsed.error.issues }),
            { status: 400, headers: { "Content-Type": "application/json" } },
          );
        }
        const payload = parsed.data;

        // --- 3. Resolve student + week ---
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        let studentId = payload.studentId;
        let week = payload.week;

        if (!studentId || !week) {
          if (!payload.meetingCode) {
            return new Response(
              JSON.stringify({
                error: "Either meetingCode or (studentId + week) is required.",
              }),
              { status: 400, headers: { "Content-Type": "application/json" } },
            );
          }
          const resolved = await resolveMeetingCode(supabaseAdmin, payload.meetingCode);
          if (!resolved) {
            return new Response(
              JSON.stringify({
                error: "No booked call matched the meeting code.",
                meetingCode: payload.meetingCode,
              }),
              { status: 404, headers: { "Content-Type": "application/json" } },
            );
          }
          studentId = resolved.studentId;
          week = resolved.week;
        }

        // --- 4. Attach the recording (auto-publish) ---
        try {
          const result = await attachRecording(
            supabaseAdmin,
            studentId!,
            week!,
            payload.recordingUrl,
          );
          if (!result.ok) {
            return new Response(
              JSON.stringify({ error: "Recording attach failed", reason: result.reason }),
              { status: 500, headers: { "Content-Type": "application/json" } },
            );
          }
          return new Response(
            JSON.stringify({
              ok: true,
              studentId,
              week,
              noteId: result.noteId,
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        } catch (err) {
          console.error("[recording webhook] failed:", err);
          return new Response(
            JSON.stringify({
              error: "Recording ingest failed",
              message: err instanceof Error ? err.message : "Unknown error",
            }),
            { status: 500, headers: { "Content-Type": "application/json" } },
          );
        }
      },
    },
  },
});
