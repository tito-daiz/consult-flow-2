// Thin server-function wrappers over the Cloud data layer.
// Safe to import from routes/components — the build replaces these with
// RPC stubs in client bundles. All real work is in data.server.ts.

import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Student, Staff } from "./types";
import {
  fetchStudentByUserId,
  fetchStaffByUserId,
  fetchStaff,
  fetchActiveAnnouncements,
} from "./data.server";
import { fetchRosterForCoach, fetchRosterForCsm, fetchAllRosterStudents } from "./rosters.server";

// ---------- Read: the signed-in user's own student record ----------

export const getMyStudent = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const student = await fetchStudentByUserId(context.supabase, context.userId);
    return student as Student | null;
  });

// ---------- Read: the signed-in user's own staff record ----------

export const getMyStaff = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const staff = await fetchStaffByUserId(context.supabase, context.userId);
    return staff as Staff | null;
  });

// ---------- Read: all staff (for names / rosters) ----------

export const getAllStaff = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    return fetchStaff(context.supabase) as Promise<Staff[]>;
  });

// ---------- Read: roster for a coach ----------

export const getCoachRoster = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const me = await fetchStaffByUserId(context.supabase, context.userId);
    if (!me) return [] as Student[];
    return fetchRosterForCoach(context.supabase, me.id) as Promise<Student[]>;
  });

// ---------- Read: roster for a CSM ----------

export const getCsmRoster = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const me = await fetchStaffByUserId(context.supabase, context.userId);
    if (!me) return [] as Student[];
    return fetchRosterForCsm(context.supabase, me.id) as Promise<Student[]>;
  });

// ---------- Read: all students (admin/leadership) ----------

export const getAllStudents = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    return fetchAllRosterStudents(context.supabase) as Promise<Student[]>;
  });

// ---------- Read: active announcements ----------

export const getActiveAnnouncements = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    return fetchActiveAnnouncements(context.supabase);
  });
