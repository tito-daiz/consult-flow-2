import { createServerFn } from "@tanstack/react-start";
import { getSeedStatus, seedDemoAccounts } from "./seed.server";

// One-time bootstrap for the pilot. Public (no auth) but guarded by
// emptiness: it can only seed a fresh database. Disable before production.
export const bootstrapDemoAccounts = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  try {
    return await seedDemoAccounts(supabaseAdmin);
  } catch (e) {
    return {
      seeded: false,
      alreadySeeded: false,
      error: e instanceof Error ? e.message : "Seed failed",
    };
  }
});

export const checkSeedStatus = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  try {
    return await getSeedStatus(supabaseAdmin);
  } catch {
    return { seeded: false };
  }
});
