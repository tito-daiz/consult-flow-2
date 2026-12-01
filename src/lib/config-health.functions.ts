// Server function for the configuration health panel (Stage 2-F).
// Admin-only: checks every setting and secret from the audit's Part 7 and
// returns set / missing / placeholder status so Operations can see readiness
// at a glance.

import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { publicConfig } from "./config";

export interface ConfigItem {
  key: string;
  label: string;
  status: "set" | "warning" | "missing" | "placeholder";
  hint: string;
  category: "client" | "server" | "secret";
}

// Known placeholder / demo default values that should be replaced before
// production.
const PLACEHOLDER_VALUES = new Set([
  "15550000000", // VITE_WHATSAPP_BUSINESS_NUMBER default
  "https://chat.whatsapp.com/demo-community-link", // VITE_COMMUNITY_GROUP_LINK default
  "https://chat.whatsapp.com/demo-group-link", // whatsapp group link default
]);

function checkValue(
  key: string,
  label: string,
  category: ConfigItem["category"],
  value: string,
  hint: string,
): ConfigItem {
  let status: ConfigItem["status"] = "set";
  if (!value) status = "missing";
  else if (PLACEHOLDER_VALUES.has(value)) status = "placeholder";
  return { key, label, status, hint, category };
}

export const getConfigHealth = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    // Admin-only (leadership or admin role).
    const { data: roles } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);
    const isAdmin = roles?.some(
      (r: { role: string }) => r.role === "admin" || r.role === "leadership",
    );
    if (!isAdmin) throw new Error("Unauthorized — admin or leadership only");

    const env = import.meta.env as Record<string, string | undefined>;
    const items: ConfigItem[] = [];

    // --- Client config (VITE_*) ---
    items.push(
      checkValue(
        "VITE_LOCATION_ID",
        "CRM Location ID",
        "client",
        env["VITE_LOCATION_ID"] ?? "",
        "The CRM sub-account this app is wired to.",
      ),
    );
    items.push(
      checkValue(
        "VITE_COACHING_CALENDAR_ID",
        "Coaching Calendar ID",
        "client",
        env["VITE_COACHING_CALENDAR_ID"] ?? "",
        "The team calendar that routes bookings to the assigned coach.",
      ),
    );
    items.push(
      checkValue(
        "VITE_ROUND_ROBIN_CALENDAR_ID",
        "Round-Robin Calendar ID",
        "client",
        env["VITE_ROUND_ROBIN_CALENDAR_ID"] ?? "",
        "Round-robin calendar for Week 1 intro bookings.",
      ),
    );
    items.push(
      checkValue(
        "VITE_CSM_CALENDARS",
        "CSM Calendars",
        "client",
        env["VITE_CSM_CALENDARS"] ?? "",
        "Per-CSM support-call calendars. Empty = falls back to the coaching calendar — CSM support calls book on the coaching calendar. PILOT BLOCKER: set per-CSM calendars before go-live or CSM calls collide with coaching bookings.",
      ),
    );
    items.push(
      checkValue(
        "VITE_RECORDING_PLATFORM",
        "Recording Platform",
        "client",
        env["VITE_RECORDING_PLATFORM"] ?? "",
        "'google' (auto-ingest) or 'manual' (coach pastes links).",
      ),
    );
    items.push(
      checkValue(
        "VITE_PROGRAM_NAME",
        "Program Name",
        "client",
        env["VITE_PROGRAM_NAME"] ?? "",
        "Display name shown in headers and the login screen.",
      ),
    );
    items.push(
      checkValue(
        "VITE_CHECKIN_FORM_ID",
        "Check-in Form ID",
        "client",
        env["VITE_CHECKIN_FORM_ID"] ?? "",
        "The weekly check-in survey form ID. Empty for the pilot (OK).",
      ),
    );
    items.push(
      checkValue(
        "VITE_COMMUNITY_GROUP_LINK",
        "Community Group Link",
        "client",
        env["VITE_COMMUNITY_GROUP_LINK"] ?? "",
        "PILOT BLOCKER: WhatsApp community group invite link. Replace the demo placeholder before go-live — joining the community group is mandatory for students.",
      ),
    );
    items.push(
      checkValue(
        "VITE_WHATSAPP_BUSINESS_NUMBER",
        "WhatsApp Business Number",
        "client",
        env["VITE_WHATSAPP_BUSINESS_NUMBER"] ?? "",
        "PILOT BLOCKER: WhatsApp Business number for 1:1 support (wa.me deep links). Replace the demo number before go-live.",
      ),
    );
    items.push(
      checkValue(
        "VITE_PAYMENT_IBAN",
        "Payment IBAN",
        "client",
        env["VITE_PAYMENT_IBAN"] ?? "",
        "Bank transfer IBAN shown on the Payments page.",
      ),
    );
    items.push(
      checkValue(
        "VITE_PAYMENT_IBAN_HOLDER",
        "Payment IBAN Holder",
        "client",
        env["VITE_PAYMENT_IBAN_HOLDER"] ?? "",
        "Account holder name for bank transfers.",
      ),
    );
    items.push(
      checkValue(
        "VITE_TAMARA_LINK",
        "Tamara Link",
        "client",
        env["VITE_TAMARA_LINK"] ?? "",
        "Tamara checkout landing page. Empty = Tamara button hidden.",
      ),
    );
    items.push(
      checkValue(
        "VITE_PORTAL_LOGIN_URL",
        "Portal Login URL",
        "client",
        env["VITE_PORTAL_LOGIN_URL"] ?? "",
        "PILOT BLOCKER: full URL for CRM welcome emails (e.g. https://portal.northouse.co/auth). Without it, the CRM messages link to /auth (a relative path that won't work from email/WhatsApp).",
      ),
    );
    items.push(
      checkValue(
        "VITE_PAYMENT_BOOKING_GATE",
        "Payment Booking Gate",
        "client",
        env["VITE_PAYMENT_BOOKING_GATE"] ?? "",
        "Whether booking is blocked on payment issues. OFF for the pilot.",
      ),
    );

    // --- Server secrets ---
    const trackingId = process.env["TRACKING_ID"] ?? "";
    items.push(
      checkValue(
        "TRACKING_ID",
        "CRM Tracking ID",
        "server",
        trackingId,
        "PILOT BLOCKER: the publishable tracking ID for CRM event submission. Without it, every CRM notification (welcome, set-password, feedback-ready, message nudges) is skipped — new students won't get their welcome or set-password message. Set this before go-live.",
      ),
    );

    const recordingSecret = process.env["RECORDING_WEBHOOK_SECRET"] ?? "";
    items.push(
      checkValue(
        "RECORDING_WEBHOOK_SECRET",
        "Recording Webhook Secret",
        "secret",
        recordingSecret,
        "Shared secret for the /api/recording webhook (HMAC signature verification).",
      ),
    );

    const onboardingSecret = process.env["ONBOARDING_WEBHOOK_SECRET"] ?? "";
    items.push(
      checkValue(
        "ONBOARDING_WEBHOOK_SECRET",
        "Onboarding Webhook Secret",
        "secret",
        onboardingSecret,
        "Shared secret for the /api/onboard webhook (CRM enrolment verification).",
      ),
    );

    // --- Staging / production mode (PILOT BLOCKER) ---
    items.push({
      key: "VITE_ENV",
      label: "Environment Mode",
      status: publicConfig.isStaging ? "warning" : "set",
      hint: publicConfig.isStaging
        ? "Staging mode — demo tooling and test students are visible. PILOT BLOCKER: set VITE_ENV=production before go-live to hide the demo seed panel, automation test panel, and is_test students."
        : "Production mode — demo tooling hidden, test students filtered out.",
      category: "client",
    });

    return items;
  });
