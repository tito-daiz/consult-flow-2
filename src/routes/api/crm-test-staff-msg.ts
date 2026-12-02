// Test endpoint: sends a sample new_message_for_staff POST to the configured
// CRM inbound webhook so the workflow builder can sample the field names.
// Anonymous (no auth) — it only sends a test payload, no real data.
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/crm-test-staff-msg")({
  server: {
    handlers: {
      GET: async () => {
        const webhookUrl = process.env["GHL_WEBHOOK_NEW_MESSAGE_FOR_STAFF"] ?? "";
        if (!webhookUrl) {
          return Response.json(
            { ok: false, error: "GHL_WEBHOOK_NEW_MESSAGE_FOR_STAFF is not set" },
            { status: 503 },
          );
        }
        const payload = {
          event: "new_message_for_staff",
          email: "tito+student1@northouse.co",
          contact_id: "",
          first_name: "Student Ben",
          phone: "",
          student_name: "Student Ben",
          from_name: "Student Ben",
          csm_name: "CSM Leah",
          csm_email: "tito+csm1@northouse.co",
          coach_name: "Coach Sarah",
          coach_email: "tito+coach1@northouse.co",
          staff_student_url: "https://portal.northouse.co/ops/student/student-ben",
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
