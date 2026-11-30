import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { SEED_PASSWORD, getOrCreateAuthUser } from "./seed.server";
import { HEAD_SEEDS } from "./head-seeds";

/** One-time seed for just the new head roles (Head Coach + Head of CSMs).
 *  Only inserts staff that don't already exist by email — safe to run on
 *  a database that already has other demo accounts. Staging-only (the UI
 *  panel is hidden in production via publicConfig.isStaging); same
 *  public-but-staging-gated pattern as bootstrapDemoAccounts. */
export const seedHeadRolesFn = createServerFn({ method: "POST" })
  .validator(z.object({ confirm: z.string().optional() }))
  .handler(async () => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const admin = supabaseAdmin as any;

    const created: { name: string; email: string; role: string }[] = [];
    const skipped: { name: string; email: string }[] = [];

    for (const h of HEAD_SEEDS) {
      // Skip if a staff row with this email already exists.
      const { data: existing } = await admin
        .from("staff")
        .select("id, email, user_id")
        .ilike("email", h.email)
        .maybeSingle();

      if (existing) {
        // Staff row exists — but if this is an additional role (e.g. Ahmed
        // already has a head_csm staff row and we're adding head_coach),
        // ensure the user_roles entry exists.
        if (h.additionalRoleOnly) {
          await admin
            .from("user_roles")
            .upsert(
              { user_id: existing.user_id, role: h.role },
              { onConflict: "user_id,role" },
            );
          created.push({ name: h.name, email: h.email, role: h.role });
        } else {
          skipped.push({ name: h.name, email: h.email });
        }
        continue;
      }

      // Create (or find) the auth user.
      const uid = await getOrCreateAuthUser(admin, h.email, h.name, SEED_PASSWORD);

      // Insert the role.
      await admin
        .from("user_roles")
        .upsert({ user_id: uid, role: h.role }, { onConflict: "user_id,role" });

      // Insert the staff row.
      const { error } = await admin.from("staff").insert({
        app_id: h.appId,
        user_id: uid,
        name: h.name,
        email: h.email,
        role: h.role,
        is_test: true,
      });

      if (error) {
        return {
          ok: false,
          error: `staff insert ${h.email}: ${error.message}`,
          created,
          skipped,
        };
      }

      created.push({ name: h.name, email: h.email, role: h.role });
    }

    return { ok: true, error: "", created, skipped };
  });
