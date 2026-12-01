/**
 * Webhook endpoint — CRM onboarding workflow → app.
 *
 * The CRM "Onboarding" workflow fires this when a contact reaches the
 * "Enrolled – Ready for onboarding" pipeline stage (contract signed AND
 * payment confirmed). It sends the contact details + the assigned CSM.
 *
 * Verifies the webhook secret, validates the payload, then calls the same
 * `runOnboardFromGhl()` core that the ops Automation test panel uses (via
 * the auth-protected `onboardFromGhlFn`). The webhook has no Cloud session,
 * so it builds an admin client directly after the secret check. The created
 * student is a real account (is_test=false) and gets a "set your password"
 * recovery link fired to the CRM for email + WhatsApp delivery.
 */

import { createFileRoute } from "@tanstack/react-router";
import { OnboardingPayloadSchema } from "@/lib/onboarding";
import { constantTimeEqual } from "@/lib/webhook.server";

export const Route = createFileRoute("/api/onboard")({
  server: {
    handlers: {
      POST: async (ctx) => {
        const request = ctx.request;

        // --- 1. Verify webhook secret ---
        const secret = process.env["ONBOARDING_WEBHOOK_SECRET"] ?? "";
        if (!secret) {
          return new Response(
            JSON.stringify({
              error:
                "ONBOARDING_WEBHOOK_SECRET is not set. Configure it before accepting live enrolments.",
            }),
            { status: 503, headers: { "Content-Type": "application/json" } },
          );
        }
        const provided = request.headers.get("x-webhook-secret");
        if (!provided || !constantTimeEqual(provided, secret)) {
          return new Response(JSON.stringify({ error: "Unauthorized" }), {
            status: 401,
            headers: { "Content-Type": "application/json" },
          });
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

        // --- 4. Process the enrolment ---
        // The webhook has no Cloud session, so use the admin client directly
        // (the secret check above is the authorization). This runs the exact
        // same onboarding core as the auth-protected server function.
        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { runOnboardFromGhl } = await import("@/lib/onboarding.server");
          const result = await runOnboardFromGhl(supabaseAdmin, parsed.data);

          if (result.duplicate) {
            return new Response(
              JSON.stringify({
                ok: true,
                duplicate: true,
                message: "Student already onboarded.",
                coachName: result.coachName,
                csmName: result.csmName,
              }),
              { status: 200, headers: { "Content-Type": "application/json" } },
            );
          }

          return new Response(
            JSON.stringify({
              ok: true,
              duplicate: false,
              message: result.waiting
                ? "Student onboarded — no coach available, waiting for assignment."
                : "Student onboarded.",
              coachName: result.coachName,
              csmName: result.csmName,
              waiting: result.waiting,
              reason: result.reason,
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        } catch (err) {
          console.error("[onboard webhook] failed:", err);
          return new Response(
            JSON.stringify({
              error: "Onboarding failed",
              message: err instanceof Error ? err.message : "Unknown error",
            }),
            { status: 500, headers: { "Content-Type": "application/json" } },
          );
        }
      },
    },
  },
});
