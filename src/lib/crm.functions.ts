import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { serverConfig } from "./config";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { loadCallerIdentity } from "./authz.server";

const CrmEventSchema = z.object({
  eventKey: z.string().min(1),
  contactEmail: z.string().email().optional(),
  contactName: z.string().optional(),
  contactPhone: z.string().optional(),
  fields: z.record(z.string(), z.string()).optional(),
});

export const trackCrmEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data) => CrmEventSchema.parse(data))
  .handler(async ({ context, data }) => {
    // This fires CRM workflows (email/WhatsApp sends) to any contact, so it
    // is restricted to signed-in leadership/heads. Students and the public
    // can never trigger it. (Server code should use trackEvent in
    // crm.server.ts directly instead of this client-callable function.)
    const caller = await loadCallerIdentity(context.supabase, context.userId);
    if (!caller.isLeadership && !caller.isHead) {
      throw new Error("Forbidden: CRM events are leadership-only.");
    }
    // Read config inside the handler — env is injected at call time.
    const { locationId, trackingId, trackingEndpoint } = serverConfig();
    try {
      const body = {
        locationId,
        trackingId,
        eventKey: data.eventKey,
        contact: {
          email: data.contactEmail,
          name: data.contactName,
          phone: data.contactPhone,
        },
        fields: data.fields ?? {},
        timestamp: new Date().toISOString(),
      };
      const res = await fetch(trackingEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      return { ok: res.ok, status: res.status };
    } catch (err) {
      console.error("[crm-bridge] track failed", err);
      return { ok: false, status: 0, error: String(err) };
    }
  });
