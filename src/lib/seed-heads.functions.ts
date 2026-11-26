import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { SEED_PASSWORD, getOrCreateAuthUser } from "./seed.server";
import { HEAD_SEEDS } from "./head-seeds";

/** One-time seed for just the new head roles (Head Coach + Head of CSMs).
 *  Only inserts staff that don't already exist by email — safe to run on
 *  a database that already has other demo accounts. Requires auth so it's
 *  not a public endpoint. */
export const seedHeadRolesFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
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
        .select("id, email")
        .ilike("email", h.email)
        .maybeSingle();

      if (existing) {
        skipped.push({ name: h.name, email: h.email });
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
