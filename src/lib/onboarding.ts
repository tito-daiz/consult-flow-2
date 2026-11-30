/**
 * Onboarding automation — the inbound path from CRM enrolment to the portal.
 *
 * The CRM onboarding workflow fires a webhook when a contact reaches the
 * "Enrolled – Ready for onboarding" pipeline stage (contract signed AND
 * payment confirmed). This module owns:
 *
 *   - the webhook payload schema (CRM → app)
 *   - coach capacity-based assignment
 *   - the Week 1 start date (next Monday)
 *   - onboarding status progression (app-owned, synced back to CRM)
 *
 * In the prototype, the "Automation test" panel calls `samplePayload()` +
 * `onboardFromGhl()` (via the store) so the exact same logic runs.
 */

import { z } from "zod";
import type { Student, Staff } from "./types";
import { publicConfig } from "./config";

/* ------------------------------------------------------------------ */
/* Onboarding status (app-owned, synced to CRM portal_status)         */
/* ------------------------------------------------------------------ */

export type OnboardingStatus =
  "account_created" | "welcome_sent" | "first_login" | "week1_call_booked";

export const ONBOARDING_ORDER: OnboardingStatus[] = [
  "account_created",
  "welcome_sent",
  "first_login",
  "week1_call_booked",
];

export const ONBOARDING_LABELS: Record<OnboardingStatus, string> = {
  account_created: "Account created",
  welcome_sent: "Welcome sent",
  first_login: "First login",
  week1_call_booked: "Week 1 call booked",
};

/** Only advance the onboarding status forward, never backward. */
export function advanceOnboarding(
  current: OnboardingStatus | undefined,
  target: OnboardingStatus,
): OnboardingStatus | undefined {
  if (!current) return target;
  const ci = ONBOARDING_ORDER.indexOf(current);
  const ti = ONBOARDING_ORDER.indexOf(target);
  return ti > ci ? target : current;
}

/* ------------------------------------------------------------------ */
/* Webhook payload schema (CRM → app)                                 */
/* ------------------------------------------------------------------ */

export const OnboardingPayloadSchema = z.object({
  contactId: z.string().min(1),
  locationId: z.string().optional(),
  name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional(),
  program: z.string().optional(),
  curriculumVersion: z.string().optional(),
  assignedCsmId: z.string().optional(),
  whatsappConsent: z.boolean().optional(),
  goal: z.string().optional(),
});

export type OnboardingPayload = z.infer<typeof OnboardingPayloadSchema>;

export interface OnboardingResult {
  ok: boolean;
  duplicate?: boolean;
  coachName: string | undefined;
  csmName: string | undefined;
  waiting?: boolean;
  reason: string | undefined;
}

/* ------------------------------------------------------------------ */
/* Coach capacity assignment                                          */
/* ------------------------------------------------------------------ */

/**
 * Assign the coach with the most free capacity (fewest assigned students
 * relative to their `maxStudents`). Paused students still count toward
 * capacity. Returns { coachId: null } when every coach is full.
 *
 * Coach "away" flags are deferred to Phase 3 — not considered here.
 */
export function assignCoachByCapacity(
  students: Student[],
  staff: Staff[],
  defaultMax = 15,
): { coachId: string | null; reason: string | undefined } {
  const coaches = staff.filter((s) => s.role === "coach");
  if (coaches.length === 0) return { coachId: null, reason: "No coaches configured" };

  let best: { id: string; free: number } | null = null;

  for (const coach of coaches) {
    const max = coach.maxStudents ?? defaultMax;
    const assigned = students.filter((s) => s.coachId === coach.id).length;
    if (assigned >= max) continue; // full
    const free = max - assigned;
    if (!best || free > best.free) {
      best = { id: coach.id, free };
    }
  }

  if (!best) return { coachId: null, reason: "All coaches at capacity" };
  return { coachId: best.id, reason: undefined };
}

/* ------------------------------------------------------------------ */
/* Date helpers                                                        */
/* ------------------------------------------------------------------ */

/**
 * Compute the next Monday at 00:00 from the given date (or today).
 * If today is Monday, returns *next* Monday (7 days) so the start is
 * always a clean week boundary.
 */
export function nextMonday(from = new Date()): string {
  const d = new Date(from);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay(); // 0 = Sun, 1 = Mon, … 6 = Sat
  const daysUntilMonday = day === 0 ? 1 : day === 1 ? 7 : 8 - day;
  d.setDate(d.getDate() + daysUntilMonday);
  return d.toISOString();
}

/* ------------------------------------------------------------------ */
/* Build a student from a webhook payload (pure)                      */
/* ------------------------------------------------------------------ */

/**
 * Pure function: given the current students/staff and a webhook payload,
 * return the new Student record (or null if a duplicate) plus the
 * assignment result. The store handles persistence and CRM event firing.
 */
export function buildOnboardedStudent(
  students: Student[],
  staff: Staff[],
  payload: OnboardingPayload,
): {
  student: Student | null;
  duplicate: boolean;
  coachId: string | null;
  csmId: string;
  reason: string | undefined;
} {
  // 1. Dedup — by GHL contact id OR by email (case-insensitive). Manual
  //    onboarding passes no contactId, so email is the only key; without
  //    this check, re-running onboarding for the same email created a
  //    duplicate student row, and fetchStudentByUserId (.maybeSingle)
  //    then failed to resolve the student → the portal stuck on the
  //    "pending onboarding" screen.
  const existing =
    students.find((s) => s.ghlContactId === payload.contactId) ??
    students.find((s) => s.email.trim().toLowerCase() === payload.email.trim().toLowerCase());
  if (existing) {
    return {
      student: null,
      duplicate: true,
      coachId: existing.coachId,
      csmId: existing.csmId,
      reason: undefined,
    };
  }

  // 2. Assign coach by capacity (paused students still count).
  const { coachId, reason } = assignCoachByCapacity(
    students,
    staff,
    publicConfig.defaultMaxStudents,
  );

  // 3. Resolve CSM (payload's assignedCsmId, or first available).
  const csmId = payload.assignedCsmId
    ? (staff.find((x) => x.id === payload.assignedCsmId && x.role === "csm")?.id ??
      staff.find((x) => x.role === "csm")?.id ??
      "")
    : (staff.find((x) => x.role === "csm")?.id ?? "");

  // 4. Compute Week 1 start date (next Monday).
  const startDate = nextMonday();
  const nowIso = new Date().toISOString();

  // 5. Build the student.
  const student: Student = {
    id: `stu-${Date.now()}`,
    name: payload.name,
    email: payload.email,
    phone: payload.phone || "+1 555-0000",
    program: payload.program || publicConfig.programName,
    startDate,
    goal: payload.goal || undefined,
    coachId: coachId ?? "",
    csmId,
    currentWeek: 1,
    weekStatus: "Ready to Book",
    weekStartedDate: startDate,
    lastActivityDate: nowIso,
    lastLoginDate: nowIso,
    weeksCompleted: 0,
    noShowCount: 0,
    lateHomeworkCount: 0,
    lastSessionRating: 0,
    avgSessionRating: 0,
    healthStatus: "Green",
    healthReason: "",
    atRiskSince: null,
    recoveredCount: 0,
    healthSignals: undefined,
    whatsappLink: `https://wa.me/${publicConfig.whatsappBusinessNumber}`,
    pipelineStage: "Week 1",
    bookedCall: null,
    homework: {},
    sessionNotes: [],
    interventions: [],
    feedbackRatings: [],
    programStatus: "active",
    timeRequest: null,
    manualUnlock: null,
    onboarded: false,
    timezone: undefined,
    ghlContactId: payload.contactId,
    onboardingStatus: "account_created",
  };

  return { student, duplicate: false, coachId, csmId, reason };
}

/* ------------------------------------------------------------------ */
/* Sample payload for the Automation test panel                        */
/* ------------------------------------------------------------------ */

export function samplePayload(counter = 1): OnboardingPayload {
  return {
    contactId: `con_sim_${Date.now().toString(36)}_${counter}`,
    locationId: publicConfig.locationId,
    name: `Sim Student ${counter}`,
    email: `sim${counter}@student.com`,
    phone: "+1 555-0200",
    program: publicConfig.programName,
    curriculumVersion: "v1",
    // assignedCsmId omitted — buildOnboardedStudent falls back to the first
    // available CSM in the database, so this works with any CSM roster.
    whatsappConsent: true,
    goal: "Land a senior marketing role by June.",
  };
}
