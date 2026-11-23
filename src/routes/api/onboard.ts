/**
 * Webhook endpoint — CRM onboarding workflow → app.
 *
 * The CRM "Onboarding" workflow fires this when a contact reaches the
 * "Enrolled – Ready for onboarding" pipeline stage (contract signed AND
 * payment confirmed). It sends the contact details + the assigned CSM.
 *
 * PROTOTYPE: validates the payload and returns a "demo mode" response.
 *   The actual student creation runs through the Automation test panel,
 *   which calls the same `onboardFromGhl()` logic via the store.
 *
 * PRODUCTION (after Cloud): verifies the webhook secret, checks the Cloud
 *   database for an existing `ghlContactId` (dedup), calls
 *   `onboardFromGhl()`, and syncs back to CRM (assigned_coach,
 *   program_start_date, portal_status, portal-created tag).
 */

import { createFileRoute } from "@tanstack/react-router";
import { OnboardingPayloadSchema } from "@/lib/onboarding";

export const Route = createFileRoute("/api/onboard")({
  server: {
    handlers: {
      POST: async (ctx) => {
        const request = ctx.request;
        // --- 1. Verify webhook secret ---
        const secret = process.env["ONBOARDING_WEBHOOK_SECRET"] ?? "";
        if (secret) {
          const provided = request.headers.get("x-webhook-secret");
          if (!provided || provided !== secret) {
            return new Response(JSON.stringify({ error: "Unauthorized" }), {
              status: 401,
              headers: { "Content-Type": "application/json" },
            });
          }
        }

        // --- 2. Parse body ---
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
            status: 400,
            headers: { "Content-Type": "application/json" },
          });
        }

        // --- 3. Validate with Zod ---
        const parsed = OnboardingPayloadSchema.safeParse(body);
        if (!parsed.success) {
          return new Response(
            JSON.stringify({ error: "Validation failed", details: parsed.error.issues }),
            { status: 400, headers: { "Content-Type": "application/json" } },
          );
        }

        // --- 4. Prototype: return demo-mode response ---
        // In production, this would:
        //   a. Check the Cloud database for an existing student with
        //      ghlContactId = parsed.data.contactId (dedup → 200 if exists).
        //   b. Call onboardFromGhl(parsed.data) to create the student,
        //      assign the coach, set Week 1 start date, and set
        //      onboardingStatus = "account_created".
        //   c. Sync back to CRM: assigned_coach, program_start_date,
        //      portal_status, then add the portal-created tag LAST.
        //   d. On failure, tag onboarding-failed and alert the ops lead.
        return new Response(
          JSON.stringify({
            ok: true,
            mode: "demo",
            message: "Webhook received and validated. Connect Cloud to process live enrolments.",
            payload: parsed.data,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      },
    },
  },
});
