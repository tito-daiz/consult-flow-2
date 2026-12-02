// Test endpoint: sends a sample feedback_ready POST to the configured CRM
// inbound webhook so the workflow builder can sample the field names.
// Anonymous (no auth) — it only sends a test payload, no real data.
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/crm-test-feedback")({
  server: {
    handlers: {
      GET: async () => {
        const webhookUrl = process.env["GHL_WEBHOOK_FEEDBACK_READY"] ?? "";
        if (!webhookUrl) {
          return Response.json(
            { ok: false, error: "GHL_WEBHOOK_FEEDBACK_READY is not set" },
            { status: 503 },
          );
        }
        const payload = {
          event: "feedback_ready",
          email: "tito+student1@northouse.co",
          contact_id: "",
          first_name: "Student Ben",
          phone: "",
          week: "3",
          student_name: "Student Ben",
          coach_name: "Coach Sarah",
          portal_url: "https://portal.northouse.co/portal/week/3",
        };
        try {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 8000);
          const res = await fetch(webhookUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
            signal: controller.signal,
          });
          clearTimeout(timeout);
          return Response.json({ ok: true, status: res.status, sent: payload });
        } catch (err) {
          return Response.json(
            { ok: false, error: err instanceof Error ? err.message : String(err) },
            { status: 502 },
          );
        }
      },
    },
  },
});
