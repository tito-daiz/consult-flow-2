/**
 * Consent and growth (guidebook item 22).
 *
 * Consent records (testimonial, LinkedIn feature, Graduates form), growth
 * signals (upsell, cross-sell, continuation — auto-blocked for Yellow and
 * Red students), and referrals with attribution and the 1.5% reward
 * calculated for Finance.
 *
 * Stored as a single JSONB column on the student.
 */

import type { Student } from "./types";

// ---------- Types (defined here to keep types.ts small) ----------

export interface ConsentRecord {
  id: string;
  type: ConsentType;
  status: "pending" | "granted" | "declined";
  requestedAt: string;
  requestedBy: string;
  decidedAt?: string;
  note?: string;
}

export type ConsentType = "testimonial" | "linkedin_feature" | "graduates_form";

export const CONSENT_TYPE_LABELS: Record<ConsentType, string> = {
  testimonial: "Testimonial",
  linkedin_feature: "LinkedIn feature",
  graduates_form: "Graduates form",
};

export interface GrowthSignal {
  id: string;
  type: GrowthSignalType;
  description: string;
  createdAt: string;
  createdBy: string;
  blocked: boolean;
  blockedReason?: string;
}

export type GrowthSignalType = "upsell" | "cross_sell" | "continuation";

export const GROWTH_SIGNAL_TYPE_LABELS: Record<GrowthSignalType, string> = {
  upsell: "Upsell",
  cross_sell: "Cross-sell",
  continuation: "Continuation",
};

export interface Referral {
  id: string;
  referredName: string;
  referredContact: string;
  referredAt: string;
  studentId: string;
  studentName: string;
  enrolmentValue?: number;
  rewardAmount?: number;
  status: "pending" | "enrolled" | "paid" | "not_enrolled";
  note?: string;
}

export interface ConsentGrowth {
  consents: ConsentRecord[];
  growthSignals: GrowthSignal[];
  referrals: Referral[];
}

// ---------- Constants ----------

const REFERRAL_REWARD_RATE = 0.015;

function ensure(s: Student): ConsentGrowth {
  return s.consentGrowth ?? { consents: [], growthSignals: [], referrals: [] };
}

// ---------- Mutations ----------

export function mutateSetConsent(
  s: Student,
  type: ConsentType,
  status: ConsentRecord["status"],
  requestedBy: string,
  note?: string,
): Student {
  const cg = ensure(s);
  const now = new Date().toISOString();
  const existing = cg.consents.find((c) => c.type === type);
  let consents: ConsentRecord[];
  if (existing) {
    consents = cg.consents.map((c) => {
      if (c.type !== type) return c;
      const next: ConsentRecord = { ...c, status, decidedAt: now };
      if (note !== undefined) next.note = note;
      return next;
    });
  } else {
    const rec: ConsentRecord = {
      id: `consent-${Date.now()}`,
      type,
      status,
      requestedAt: now,
      requestedBy,
      decidedAt: now,
    };
    if (note !== undefined) rec.note = note;
    consents = [...cg.consents, rec];
  }
  return { ...s, consentGrowth: { ...cg, consents }, lastActivityDate: now };
}

export function mutateAddGrowthSignal(
  s: Student,
  type: GrowthSignalType,
  description: string,
  createdBy: string,
): Student {
  const cg = ensure(s);
  const now = new Date().toISOString();
  const blocked = s.healthStatus === "Yellow" || s.healthStatus === "Red";
  const signal: GrowthSignal = {
    id: `growth-${Date.now()}`,
    type,
    description: description.trim(),
    createdAt: now,
    createdBy,
    blocked,
  };
  if (blocked) {
    signal.blockedReason = `Student is ${s.healthStatus} — growth signals are held until they return to Green.`;
  }
  return {
    ...s,
    consentGrowth: { ...cg, growthSignals: [...cg.growthSignals, signal] },
    lastActivityDate: now,
  };
}

export function mutateAddReferral(
  s: Student,
  referral: {
    referredName: string;
    referredContact: string;
    enrolmentValue?: number;
    note?: string;
  },
  createdBy: string,
): Student {
  const cg = ensure(s);
  const now = new Date().toISOString();
  const r: Referral = {
    id: `ref-${Date.now()}`,
    referredName: referral.referredName.trim(),
    referredContact: referral.referredContact.trim(),
    referredAt: now,
    studentId: s.id,
    studentName: s.name,
    status: referral.enrolmentValue != null ? "enrolled" : "pending",
  };
  if (referral.enrolmentValue != null) {
    r.enrolmentValue = referral.enrolmentValue;
    r.rewardAmount = Math.round(referral.enrolmentValue * REFERRAL_REWARD_RATE * 100) / 100;
  }
  if (referral.note !== undefined) r.note = referral.note;
  return {
    ...s,
    consentGrowth: { ...cg, referrals: [...cg.referrals, r] },
    lastActivityDate: now,
  };
}

export function mutateUpdateReferral(
  s: Student,
  referralId: string,
  updates: {
    status?: Referral["status"];
    enrolmentValue?: number;
    note?: string;
  },
): Student {
  const cg = ensure(s);
  const referrals = cg.referrals.map((r) => {
    if (r.id !== referralId) return r;
    const next: Referral = { ...r };
    if (updates.status !== undefined) next.status = updates.status;
    if (updates.enrolmentValue !== undefined) {
      next.enrolmentValue = updates.enrolmentValue;
      next.rewardAmount = Math.round(updates.enrolmentValue * REFERRAL_REWARD_RATE * 100) / 100;
    }
    if (updates.note !== undefined) next.note = updates.note;
    return next;
  });
  return {
    ...s,
    consentGrowth: { ...cg, referrals },
    lastActivityDate: new Date().toISOString(),
  };
}
