// Server-only CRM webhook helper. Shared by crm.functions.ts (client RPC)
// and other server functions (onboarding) so they can fire tracking events
// without calling a server function from within a server function.
//
// Each event key maps to its own inbound webhook URL (a server secret like
// GHL_WEBHOOK_STUDENT_WELCOME). The payload is a flat JSON object with the
// exact field names the CRM workflow's merge fields expect. Email is trimmed
// and lowercased so CRM contact matching is case-insensitive. Never includes
// a password.

/** Map each event key to the env var that holds its inbound webhook URL. */
export const WEBHOOK_ENV_KEYS: Record<string, string> = {
  student_welcome: "GHL_WEBHOOK_STUDENT_WELCOME",
  student_set_password: "GHL_WEBHOOK_STUDENT_SET_PASSWORD",
  feedback_ready: "GHL_WEBHOOK_FEEDBACK_READY",
  feedback_edited_by_head: "GHL_WEBHOOK_FEEDBACK_EDITED_BY_HEAD",
  homework_due_reminder: "GHL_WEBHOOK_HOMEWORK_DUE_REMINDER",
  call_booked: "GHL_WEBHOOK_CALL_BOOKED",
  new_message_for_student: "GHL_WEBHOOK_NEW_MESSAGE_FOR_STUDENT",
  new_message_for_staff: "GHL_WEBHOOK_NEW_MESSAGE_FOR_STAFF",
  student_onboarded: "GHL_WEBHOOK_STUDENT_ONBOARDED",
  portal_sync_back: "GHL_WEBHOOK_PORTAL_SYNC_BACK",
  onboarding_no_coach: "GHL_WEBHOOK_ONBOARDING_NO_COACH",
  staff_set_password: "GHL_WEBHOOK_STAFF_SET_PASSWORD",
};

export async function trackEvent(
  eventKey: string,
  contact: {
    email?: string | undefined;
    name?: string | undefined;
    phone?: string | undefined;
    contactId?: string | null | undefined;
  },
  fields: Record<string, string> = {},
): Promise<void> {
  const envKey = WEBHOOK_ENV_KEYS[eventKey];
  if (!envKey) {
    console.error(`[crm-bridge] Unknown event key "${eventKey}" — no webhook URL configured.`);
    return;
  }
  // Read the webhook URL inside the function (env is injected at call time).
  const webhookUrl = process.env[envKey] ?? "";
  if (!webhookUrl) {
    // Not a silent skip — this is a configuration blocker. New students won't
    // get welcome/set-password messages, coaches won't get feedback-ready
    // pings. Log as an error so it surfaces in the Configuration Health panel.
    console.error(
      `[crm-bridge] ${envKey} is not set — skipping event "${eventKey}". ` +
        `Set it (see SETUP-GUIDE.md) before go-live or notifications will not fire.`,
    );
    return;
  }
  try {
    // Build a flat JSON payload with the exact field names the CRM workflow
    // expects. Email is trimmed and lowercased so CRM contact matching is
    // case-insensitive. Never include a password — only the notice + link.
    const payload = {
      event: eventKey,
      email: (contact.email ?? "").trim().toLowerCase(),
      contact_id: contact.contactId ?? "",
      first_name: contact.name ?? "",
      phone: contact.phone ?? "",
      ...fields,
    };
    // Fire-and-forget with a 5-second timeout. A slow or down CRM endpoint
    // must never block or slow down the student-facing action that
    // triggered the event. Abort after 5s, log the failure, and move on.
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    clearTimeout(timeout);
  } catch (err) {
    console.error(`[crm-bridge] track failed for "${eventKey}"`, err);
  }
}

/** Send a test POST to every configured webhook URL. Returns one result per
 *  event so the UI can show which fired and which are missing. Leadership-only
 *  (the calling server function checks roles). */
export async function testWebhooks(): Promise<
  Array<{ eventKey: string; envKey: string; status: "ok" | "missing" | "error"; detail?: string }>
> {
  const results: Array<{
    eventKey: string;
    envKey: string;
    status: "ok" | "missing" | "error";
    detail?: string;
  }> = [];
  for (const [eventKey, envKey] of Object.entries(WEBHOOK_ENV_KEYS)) {
    const url = process.env[envKey] ?? "";
    if (!url) {
      results.push({ eventKey, envKey, status: "missing" });
      continue;
    }
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event: eventKey,
          email: "test@example.com",
          contact_id: "",
          first_name: "Test",
          phone: "",
          _test: true,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      results.push({
        eventKey,
        envKey,
        status: "ok",
        detail: `HTTP ${res.status}`,
      });
    } catch (err) {
      results.push({
        eventKey,
        envKey,
        status: "error",
        detail: err instanceof Error ? err.message : String(err),
      });
    }
  }
  return results;
}
