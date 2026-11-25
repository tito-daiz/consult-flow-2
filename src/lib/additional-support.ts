/**
 * Additional support (guidebook item 20).
 *
 * An eligibility pack for management review, then a 3-month tracking mode
 * that keeps the private WhatsApp group and agreed access open while
 * progress and outcomes continue to be tracked.
 *
 * When management approves, the student's programStatus is set to
 * "additional_support" (which keeps the group and portal open per
 * PROGRAM_STATUS_EFFECTS) and a 90-day tracking window is opened.
 */

import type { Student } from "./types";

/** The 3-month additional support tracking window, in days. */
export const ADDITIONAL_SUPPORT_DAYS = 90;

/** CSM builds the eligibility pack and requests management review. */
export function mutateStartAdditionalSupport(
  s: Student,
  pack: string,
  requestedBy: string,
): Student {
  return {
    ...s,
    additionalSupport: {
      status: "requested",
      pack: pack.trim(),
      requestedAt: new Date().toISOString(),
      requestedBy,
    },
    lastActivityDate: new Date().toISOString(),
  };
}

/** Management decides the additional support request.
 *  On approval: sets programStatus to "additional_support" and opens the
 *  90-day tracking window. On decline: leaves the program status unchanged. */
export function mutateDecideAdditionalSupport(
  s: Student,
  decision: "approved" | "declined",
  decidedBy: string,
  note?: string,
): Student {
  const existing = s.additionalSupport;
  if (!existing) return s;
  const now = new Date().toISOString();
  if (decision === "approved") {
    const endsAt = new Date(Date.now() + ADDITIONAL_SUPPORT_DAYS * 86400000).toISOString();
    return {
      ...s,
      programStatus: "additional_support",
      additionalSupport: {
        ...existing,
        status: "approved",
        decidedAt: now,
        decidedBy,
        decisionNote: note,
        startedAt: now,
        endsAt,
      },
      lastActivityDate: now,
    };
  }
  return {
    ...s,
    additionalSupport: {
      ...existing,
      status: "declined",
      decidedAt: now,
      decidedBy,
      decisionNote: note,
    },
    lastActivityDate: now,
  };
}

/** End the 3-month tracking period (it expired, or the student no longer
 *  needs it). Sets status to "ended". */
export function mutateEndAdditionalSupport(s: Student, note?: string): Student {
  const existing = s.additionalSupport;
  if (!existing) return s;
  const now = new Date().toISOString();
  return {
    ...s,
    additionalSupport: {
      ...existing,
      status: "ended",
      endedAt: now,
      endNote: note,
    },
    lastActivityDate: now,
  };
}
