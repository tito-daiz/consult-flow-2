// Server-only CRM tracking helper. Shared by crm.functions.ts (client RPC)
// and other server functions (onboarding) so they can fire tracking events
// without calling a server function from within a server function.

import { serverConfig } from "./config";

export async function trackEvent(
  eventKey: string,
  contact: { email?: string; name?: string; phone?: string; contactId?: string | null | undefined },
  fields: Record<string, string> = {},
): Promise<void> {
  const { locationId, trackingId, trackingEndpoint } = serverConfig();
  if (!trackingId) {
    // Not a silent skip — this is a configuration blocker. New students won't
    // get welcome/set-password messages, coaches won't get feedback-ready
    // pings. Log as an error so it surfaces in the Configuration Health panel
    // and the sync log, instead of vanishing silently.
    console.error(
      `[crm-bridge] TRACKING_ID is not set — skipping event "${eventKey}". ` +
        `Set TRACKING_ID (see SETUP-GUIDE.md) before go-live or notifications will not fire.`,
    );
    return;
  }
  try {
    // Fire-and-forget with a 5-second timeout. A slow or down CRM endpoint
    // must never block or slow down the student-facing action that
    // triggered the event. Abort after 5s, log the failure, and move on.
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    await fetch(trackingEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        locationId,
        trackingId,
        eventKey,
        contact,
        fields,
        timestamp: new Date().toISOString(),
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);
  } catch (err) {
    console.error(`[crm-bridge] track failed for "${eventKey}"`, err);
  }
}
