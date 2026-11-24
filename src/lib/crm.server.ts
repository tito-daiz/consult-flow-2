// Server-only CRM tracking helper. Shared by crm.functions.ts (client RPC)
// and other server functions (onboarding) so they can fire tracking events
// without calling a server function from within a server function.

import { serverConfig } from "./config";

export async function trackEvent(
  eventKey: string,
  contact: { email?: string; name?: string; phone?: string },
  fields: Record<string, string> = {},
): Promise<void> {
  const { locationId, trackingId, trackingEndpoint } = serverConfig();
  if (!trackingId) return; // Skip if not configured (prototype)
  try {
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
    });
  } catch (err) {
    console.error("[crm-bridge] track failed", err);
  }
}
