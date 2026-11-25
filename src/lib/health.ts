/**
 * Health engine — rewritten to the CSM Program Guidebook (section 07).
 *
 * Seven signals, each independently evaluated:
 *   1. communication  — 48-hour reply gaps on follow-ups
 *   2. booking        — coaching calls booked on time
 *   3. attendance     — no-shows
 *   4. homework        — homework progression / stalled weeks
 *   5. sentiment       — coach/CSM manual read (defaults to not_tracked)
 *   6. payment        — instalment status (mirrored from CRM; not_tracked until first instalment exists)
 *   7. delivery       — coach/CSM manual read of delivery quality (not_tracked until set)
 *
 * Overall rule: any Red = Red; otherwise any Yellow = Yellow;
 * only all-green = Green. "Not tracked yet" never counts as green — a
 * student with untracked signals is NOT silently Green.
 *
 * Paused students return "Paused" and are excluded from G/Y/R counts.
 */

import type {
  Student,
  HealthStatus,
  HealthSignals,
  HealthSignal,
  SignalKey,
  SignalLevel,
} from "./types";
import { isProgramPaused } from "./types";
import { daysSince } from "./demo-store";
import { STALLED_AMBER_DAYS, STALLED_RED_DAYS, timeRequestOverdue } from "./metrics";
import { communicationLevel, replyGapCount, hasStaleNoReply } from "./followups";

export const SIGNAL_ORDER: SignalKey[] = [
  "communication",
  "booking",
  "attendance",
  "homework",
  "sentiment",
  "payment",
  "delivery",
];

const NOW = () => new Date().toISOString();

/** Build a not-tracked signal. */
function nt(reason = "Not tracked yet"): HealthSignal {
  return { level: "not_tracked", reason, at: NOW() };
}

/** Build a green signal. */
function green(reason = "On track"): HealthSignal {
  return { level: "green", reason, at: NOW() };
}

/**
 * Evaluate all seven signals from the student's existing fields.
 * Manual signals (sentiment, delivery) are preserved from the stored
 * healthSignals if present; otherwise not_tracked.
 */
export function evaluateSignals(s: Student): HealthSignals {
  const now = NOW();
  const stored = s.healthSignals ?? ({} as Partial<HealthSignals>);

  // --- 1. Communication (48-hour reply gaps on follow-ups) ---
  // Reads the twice-weekly follow-up queue (guidebook section 05). One gap
  // = Yellow; 7+ days stale or 2+ gaps = Red. Not tracked until the first
  // follow-up exists.
  const commLevel = communicationLevel(s);
  let communication: HealthSignal;
  if (commLevel === "red") {
    const gaps = replyGapCount(s);
    const stale = hasStaleNoReply(s);
    communication = {
      level: "red",
      reason: stale
        ? `No reply ${daysSince(
            (s.followups ?? []).find((f) => f.status === "no_reply" && f.sentAt)?.sentAt ??
              new Date().toISOString(),
          )}+ days`
        : `${gaps} reply gaps`,
      at: now,
    };
  } else if (commLevel === "yellow") {
    communication = { level: "yellow", reason: `${replyGapCount(s)} reply gap(s)`, at: now };
  } else if (commLevel === "green") {
    communication = green("Replies on time");
  } else {
    communication = stored.communication ?? nt();
  }

  // --- 2. Booking ---
  let booking: HealthSignal;
  if (s.weekStatus === "Ready to Book" && !s.bookedCall) {
    const stalled = daysSince(s.weekStartedDate);
    if (stalled >= STALLED_RED_DAYS) {
      booking = { level: "red", reason: `No call booked for ${stalled}+ days`, at: now };
    } else if (stalled >= STALLED_AMBER_DAYS && !timeRequestOverdue(s) === false) {
      // stalled but a fresh time request is open → the delay is the CSM's
      booking = green("Time request open");
    } else if (stalled >= STALLED_AMBER_DAYS) {
      booking = { level: "yellow", reason: `No call booked for ${stalled}+ days`, at: now };
    } else {
      booking = green("Call not yet due");
    }
  } else {
    booking = green();
  }

  // --- 3. Attendance ---
  let attendance: HealthSignal;
  if (s.noShowCount >= 2) {
    attendance = { level: "red", reason: `${s.noShowCount} no-shows`, at: now };
  } else if (s.noShowCount >= 1) {
    attendance = { level: "yellow", reason: `${s.noShowCount} no-show`, at: now };
  } else {
    attendance = green();
  }

  // --- 4. Homework / stalled ---
  let homework: HealthSignal;
  const offTrack = s.sessionNotes.some((n) => n.progress === "Off Track");
  if (offTrack) {
    homework = { level: "red", reason: "Coach marked Off Track", at: now };
  } else {
    const stalled = daysSince(s.weekStartedDate);
    if (stalled >= STALLED_RED_DAYS) {
      homework = { level: "red", reason: `Stalled ${stalled}+ days`, at: now };
    } else if (stalled >= STALLED_AMBER_DAYS && !timeRequestOverdue(s)) {
      homework = { level: "yellow", reason: `Stalled ${stalled}+ days`, at: now };
    } else {
      homework = green();
    }
  }

  // --- 5. Sentiment (manual) ---
  const sentiment: HealthSignal = stored.sentiment ?? nt();

  // --- 6. Payment ---
  // Mirrored from CRM via webhooks; not_tracked until the first
  // instalment record exists. When payments land, this reads s.instalments.
  const payment: HealthSignal = stored.payment ?? nt();

  // --- 7. Delivery quality (manual) ---
  const delivery: HealthSignal = stored.delivery ?? nt();

  return { communication, booking, attendance, homework, sentiment, payment, delivery };
}

/**
 * Roll up seven signals into one status + reason, per the guidebook rule:
 * any Red = Red; otherwise any Yellow = Yellow; only all-green = Green.
 * "Not tracked yet" never counts as green.
 */
export function rollupHealth(signals: HealthSignals): {
  status: HealthStatus;
  reason: string;
} {
  const levels = SIGNAL_ORDER.map((k) => signals[k]);

  const hasRed = levels.some((l) => l.level === "red");
  if (hasRed) {
    const reds = SIGNAL_ORDER.filter((k) => signals[k].level === "red");
    return {
      status: "Red",
      reason: reds.map((k) => signals[k].reason).join(", "),
    };
  }

  const hasYellow = levels.some((l) => l.level === "yellow");
  if (hasYellow) {
    const yellows = SIGNAL_ORDER.filter((k) => signals[k].level === "yellow");
    return {
      status: "Yellow",
      reason: yellows.map((k) => signals[k].reason).join(", "),
    };
  }

  // Any not_tracked signal means we can't call it green.
  const hasUntracked = levels.some((l) => l.level === "not_tracked");
  if (hasUntracked) {
    const untracked = SIGNAL_ORDER.filter((k) => signals[k].level === "not_tracked");
    return {
      status: "Green",
      reason: `Not tracked yet: ${untracked.map((k) => k).join(", ")}`,
    };
  }

  return { status: "Green", reason: "" };
}

/**
 * THE health computation entry point — replaces the old computeHealth.
 * Paused students return "Paused". Otherwise evaluates the seven signals
 * and rolls them up.
 */
export function computeHealth(s: Student): {
  status: HealthStatus;
  reason: string;
  signals: HealthSignals;
} {
  if (isProgramPaused(s)) {
    return {
      status: "Paused",
      reason: "Program paused",
      signals: s.healthSignals ?? ({} as HealthSignals),
    };
  }
  const signals = evaluateSignals(s);
  const { status, reason } = rollupHealth(signals);
  return { status, reason, signals };
}

/**
 * Set a manual signal (sentiment or delivery) with a reason.
 * Returns the updated HealthSignals object.
 */
export function setManualSignal(
  current: HealthSignals | undefined,
  key: "sentiment" | "delivery",
  level: Exclude<SignalLevel, "not_tracked">,
  reason: string,
): HealthSignals {
  const base = current ?? ({} as HealthSignals);
  return {
    ...base,
    [key]: { level, reason, at: NOW() },
  };
}

/** Whether a signal is currently "not tracked yet". */
export function isUntracked(signal: HealthSignal | undefined): boolean {
  return !signal || signal.level === "not_tracked";
}
