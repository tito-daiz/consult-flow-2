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
    // Students see only their own assigned coach + CSM (by name), not the
    // full staff list. Staff/leadership see everyone.
    const { loadCallerIdentity } = await import("./authz.server");
    const identity = await loadCallerIdentity(context.supabase, context.userId);
    if (!identity.staffId && !identity.isLeadership && !identity.isHead) {
      // Student — return only their assigned coach + CSM (if any).
      const student = await fetchStudentByUserId(context.supabase, context.userId);
      if (!student) return [] as Staff[];
      const all = await fetchStaff(context.supabase);
      return all.filter((s) => s.id === student.coachId || s.id === student.csmId) as Staff[];
    }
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
    // Only staff (coach/csm/head/leadership) may call this. Students are
    // never given the full student list — they see only their own record.
    const { loadCallerIdentity } = await import("./authz.server");
    const identity = await loadCallerIdentity(context.supabase, context.userId);
    if (!identity.staffId && !identity.isLeadership && !identity.isHead) {
      return [] as Student[];
    }
    return fetchAllRosterStudents(context.supabase) as Promise<Student[]>;
  });

// ---------- Read: active announcements ----------

export const getActiveAnnouncements = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    return fetchActiveAnnouncements(context.supabase);
  });
