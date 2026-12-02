import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { loadCallerIdentity } from "./authz.server";
import { trackEvent, testWebhooks } from "./crm.server";

/** Send a test POST to every configured CRM inbound webhook URL.
 *  Leadership/head-only — the CRM webhook URLs are server secrets. */
export const testCrmWebhooksFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const caller = await loadCallerIdentity(context.supabase, context.userId);
    if (!caller.isLeadership && !caller.isHead) {
      throw new Error("Forbidden: CRM webhook tests are leadership-only.");
    }
    return testWebhooks();
  });

/** Send a single CRM event from the client (leadership/head-only). Used by
 *  the ops Automation test panel in staging. */
export const trackCrmEventFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context, data }) => {
    const caller = await loadCallerIdentity(context.supabase, context.userId);
    if (!caller.isLeadership && !caller.isHead) {
      throw new Error("Forbidden: CRM events are leadership-only.");
    }
    const d = (data ?? {}) as {
      eventKey: string;
      contactEmail?: string;
      contactName?: string;
      contactPhone?: string;
      fields?: Record<string, string>;
    };
    await trackEvent(
      d.eventKey,
      {
        email: d.contactEmail,
        name: d.contactName,
        phone: d.contactPhone,
      },
      d.fields ?? {},
    );
    return { ok: true };
  });
