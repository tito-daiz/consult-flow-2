import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const ENDPOINT = "https://backend.leadconnectorhq.com/external-tracking/events";
const LOCATION_ID = "5peUKqIL4Glpwmzguio7";
const TRACKING_ID = "tk_6d96b8a7dbe24c7e8f6b836de381ed48";

const CrmEventSchema = z.object({
  eventKey: z.string().min(1),
  contactEmail: z.string().email().optional(),
  contactName: z.string().optional(),
  contactPhone: z.string().optional(),
  fields: z.record(z.string(), z.string()).optional(),
});

export const trackCrmEvent = createServerFn({ method: "POST" })
  .validator((data) => CrmEventSchema.parse(data))
  .handler(async ({ data }) => {
    try {
      const body = {
        locationId: LOCATION_ID,
        trackingId: TRACKING_ID,
        eventKey: data.eventKey,
        contact: {
          email: data.contactEmail,
          name: data.contactName,
          phone: data.contactPhone,
        },
        fields: data.fields ?? {},
        timestamp: new Date().toISOString(),
      };
      const res = await fetch(ENDPOINT, {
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
