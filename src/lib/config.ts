/**
 * Central, environment-driven configuration for the app.
 *
 * Every sub-account-specific value lives here and is read from environment
 * variables, so pointing the app at a new sub-account is a config change —
 * never a code change. See `.env.example` and `SETUP-GUIDE.md` for where to
 * find each value inside a sub-account.
 *
 * SECURITY SPLIT
 * --------------
 * - `VITE_`-prefixed vars are bundled into the browser. Only publishable,
 *   non-secret values belong here: location ID, calendar IDs, the public
 *   tracking endpoint, the video-link domain, program display name.
 * - Unprefixed vars (process.env.*) are server-only. The tracking ID is
 *   borderline — it is a publishable tracking identifier, NOT an API key or
 *   token — but it is only ever used server-side (in crm.functions.ts), so
 *   it stays server-only to keep it out of the client bundle entirely.
 *   No API key, token, OAuth secret, or service-role credential ever uses
 *   a `VITE_` prefix or appears in client code.
 */

/** Read a required env var, throwing a clear error if it is missing. */
function requireEnv(name: string, fallback?: string): string {
  // Client-safe vars arrive via import.meta.env; server vars via process.env.
  const value =
    (import.meta.env as Record<string, string | undefined>)[name] ??
    (typeof process !== "undefined"
      ? (process.env as Record<string, string | undefined>)[name]
      : undefined) ??
    fallback;
  if (!value) {
    throw new Error(
      `[config] Missing required environment variable "${name}". ` +
        `Copy .env.example to .env and fill it in. See SETUP-GUIDE.md.`,
    );
  }
  return value;
}

/** Read an optional env var, returning the fallback when absent. */
function optionalEnv(name: string, fallback: string): string {
  return (
    (import.meta.env as Record<string, string | undefined>)[name] ??
    (typeof process !== "undefined"
      ? (process.env as Record<string, string | undefined>)[name]
      : undefined) ??
    fallback
  );
}

/**
 * Public, browser-safe config. Safe to import anywhere — client or server.
 * Contains ONLY publishable values; no secrets, tokens, or API keys.
 */
export const publicConfig = {
  /** GHL location/sub-account ID. Publishable — it is already in every
   *  tracking payload and public calendar embed. */
  locationId: optionalEnv("VITE_LOCATION_ID", "5peUKqIL4Glpwmzguio7"),

  /** Public external-tracking endpoint (same for every sub-account). */
  trackingEndpoint: optionalEnv(
    "VITE_TRACKING_ENDPOINT",
    "https://backend.leadconnectorhq.com/external-tracking/events",
  ),

  /** Coaching calendar ID — the team calendar that routes a booking to the
   *  student's assigned coach. Publishable (calendar embeds are public). */
  coachingCalendarId: optionalEnv("VITE_COACHING_CALENDAR_ID", "HV4E9V3dpLBVMu43n57V"),

  /** Round-robin coaching calendar — distributes Week 1 (intro) bookings
   *  across all available coaches. Publishable (calendar embeds are public).
   *  Used for real availability + booking in the student portal. */
  roundRobinCalendarId: optionalEnv("VITE_ROUND_ROBIN_CALENDAR_ID", "f3lqIyvq28lTPnnQpktD"),

  /** Per-CSM calendar mapping. Each CSM has their own support-call calendar;
   *  routing is by CSM id (csm-1, csm-2, …). Adding a CSM = one config line.
   *
   *  Set via a single env var as `csm-1=ID1,csm-2=ID2`. Falls back to the
   *  coaching calendar when a CSM has no dedicated calendar configured. */
  csmCalendars: parseCsmCalendarMap(optionalEnv("VITE_CSM_CALENDARS", "")),

  /** Per-coach calendar mapping. Each coach has their own coaching calendar;
   *  routing is by coach app_id (coach-1, coach-2, …). Adding a coach = one
   *  config line. Falls back to the round-robin calendar when a coach has no
   *  dedicated calendar configured.
   *
   *  Set via a single env var as `coach-1=ID1,coach-2=ID2`. PILOT BLOCKER when
   *  there's more than one coach and this is empty — bookings would all land
   *  on the round-robin calendar with whichever coach is free, not the
   *  student's assigned coach. */
  coachCalendars: parseCsmCalendarMap(optionalEnv("VITE_COACH_CALENDARS", "")),

  /** Domain used to generate per-appointment video links. Publishable. */
  videoLinkDomain: optionalEnv("VITE_VIDEO_LINK_DOMAIN", "meet.northouse.co"),

  /** Which recording platform the app is wired to ("google" | "manual").
   *  When "google", booking creates real Google Calendar events and the
   *  /api/recording webhook ingests Drive-published recordings. Publishable. */
  recordingPlatform: optionalEnv("VITE_RECORDING_PLATFORM", "manual"),

  /** Program display name shown in headers, the login screen, and meta. */
  programName: optionalEnv("VITE_PROGRAM_NAME", "Khallek Msaytar"),

  /** Weekly check-in form/survey ID (production). Used by the check-in
   *  workflow to write ratings to the contact record. Publishable (form
   *  embeds are public). Empty in the prototype. */
  checkinFormId: optionalEnv("VITE_CHECKIN_FORM_ID", ""),

  /** Level 3: results-tracking metric labels shown in the weekly check-in
   *  and the trend display. Config-driven so they can change per program.
   *  Defaults reflect career outcomes, not leads. */
  resultsMetric1Label: optionalEnv("VITE_RESULTS_METRIC_1_LABEL", "Applications sent"),
  resultsMetric2Label: optionalEnv("VITE_RESULTS_METRIC_2_LABEL", "Interviews"),

  /** Pipeline stage for "Enrolled – Ready for onboarding" (the CRM
   *  workflow fires the webhook when a contact enters this stage). */
  enrolledStageId: optionalEnv("VITE_ENROLLED_STAGE_ID", ""),

  /** WhatsApp community group invite link (sent in the CRM welcome message
   *  and shown on the Support page). Publishable (group invite links are
   *  public). Empty by default so unset values aren't shipped as real-looking
   *  demo links — the UI hides the link until a real one is configured. */
  communityGroupLink: optionalEnv("VITE_COMMUNITY_GROUP_LINK", ""),

  /** WhatsApp Business number for 1:1 support (wa.me deep links). Empty by
   *  default so the UI hides the WhatsApp button until a real number is set. */
  whatsappBusinessNumber: optionalEnv("VITE_WHATSAPP_BUSINESS_NUMBER", ""),

  /** Bank transfer details for the student Payments page (audit item A5).
   *  The IBAN and account holder are shown alongside a QR code the student
   *  can scan from their bank app. Publishable — these are on every invoice.
   *  Empty by default so unset values aren't shipped as real-looking demo
   *  bank details; the UI hides the bank-transfer section until they're set. */
  paymentIban: optionalEnv("VITE_PAYMENT_IBAN", ""),
  paymentIbanHolder: optionalEnv("VITE_PAYMENT_IBAN_HOLDER", ""),
  paymentBankName: optionalEnv("VITE_PAYMENT_BANK_NAME", ""),
  paymentAccountNo: optionalEnv("VITE_PAYMENT_ACCOUNT_NO", ""),
  paymentSwiftCode: optionalEnv("VITE_PAYMENT_SWIFT_CODE", ""),
  /** Tamara checkout link (per-student links come from the CRM; this is the
   *  generic landing page shown when no per-student link is available). Empty
   *  by default; the UI hides the Tamara option until a real link is set. */
  tamaraLink: optionalEnv("VITE_TAMARA_LINK", ""),

  /** Portal login page URL — the full URL used in the CRM welcome email so
   *  the student can click straight to the login page. Set to your published
   *  portal domain + /auth (e.g. https://portal.northouse.co/auth). Empty in
   *  the prototype; falls back to the relative "/auth" path. */
  portalLoginUrl: optionalEnv("VITE_PORTAL_LOGIN_URL", ""),

  /** Default max students per coach (overridable per coach via Staff.maxStudents). */
  defaultMaxStudents: Number(optionalEnv("VITE_DEFAULT_MAX_STUDENTS", "15")),

  /** Whether the app is running in a staging/preview environment (not production).
   *  Controls visibility of pilot-only tooling: the demo-account seeding panel
   *  on the login page and the automation test panel. Defaults to true so the
   *  pilot tooling stays visible in preview; set VITE_IS_STAGING=false (or
   *  VITE_ENV=production) to hide it in production. */
  isStaging:
    optionalEnv("VITE_ENV", "staging") !== "production" &&
    optionalEnv("VITE_IS_STAGING", "true") === "true",

  /** Whether the 80% attendance threshold counts group sessions alongside
   *  individual coaching. "individual" (default) or "individual_and_group".
   *  Configurable until management confirms the contractual scope. */
  attendanceScope:
    optionalEnv("VITE_ATTENDANCE_SCOPE", "individual") === "individual_and_group"
      ? "individual_and_group"
      : "individual",

  /** Whether the payment booking gate is active (audit item A4). When true,
   *  a student cannot book the next coaching session if a payment is failed
   *  or an instalment is 7+ days overdue (the guidebook's Day-7 escalation
   *  threshold). Set VITE_PAYMENT_BOOKING_GATE=false to disable entirely.
   *  Default OFF for the pilot (instalments aren't mirrored yet). When the
   *  gate is ON, it should block only after the Head of CSMs has approved a
   *  payment pause (status paused_payment), not automatically at Day 7. */
  paymentBookingGate: optionalEnv("VITE_PAYMENT_BOOKING_GATE", "false") === "true",

  /** Multi-program support (audit item A23): a comma-separated list of
   *  program keys with display names, e.g.
   *  `khallek_msaytar=Khallek Msaytar,career_boost=Career Boost`.
   *  The first entry is the default program. When only one program is
   *  configured (the default), the program switcher is hidden. */
  programs: parseProgramMap(optionalEnv("VITE_PROGRAMS", "khallek_msaytar=Khallek Msaytar")),

  /** The default program key (first in the list). New students without an
   *  explicit program are assigned to this one. */
  defaultProgramKey:
    parseProgramMap(optionalEnv("VITE_PROGRAMS", "khallek_msaytar=Khallek Msaytar"))[0]?.key ??
    "khallek_msaytar",

  /** --- Automatic alert thresholds (Step 6) ---
   *  Configurable by Operations so the head dashboards surface the right
   *  students at the right time. Each is a number of days unless noted. */
  alertThresholds: {
    /** A student stuck in the same week/stage for this many days → alert. */
    stuckStageDays: Number(optionalEnv("VITE_ALERT_STUCK_DAYS", "2")),
    /** A student with no activity (lastActivityDate) for this many days → "unresponsive". */
    noActivityDays: Number(optionalEnv("VITE_ALERT_NO_ACTIVITY_DAYS", "3")),
    /** A homework submission unreviewed past this many hours → alert. */
    homeworkOverdueHours: Number(optionalEnv("VITE_ALERT_HOMEWORK_OVERDUE_HOURS", "48")),
    /** A student evaluation rating at or below this score → "low evaluation". */
    lowEvaluationMax: Number(optionalEnv("VITE_ALERT_LOW_EVAL_MAX", "3")),
  },
} as const;

/**
 * Server-only config. Import ONLY inside server functions / server routes.
 * The tracking ID is a publishable tracking identifier (not a secret token),
 * but it is used solely server-side, so it never ships to the browser.
 */
export function serverConfig() {
  return {
    locationId: requireEnv("LOCATION_ID", publicConfig.locationId),
    trackingId: requireEnv("TRACKING_ID", ""),
    trackingEndpoint: publicConfig.trackingEndpoint,
  };
}

/** Resolve a coach's calendar id (per-coach, falls back to round-robin). */
export function coachCalendarId(coachAppId: string): string {
  return publicConfig.coachCalendars[coachAppId] ?? publicConfig.roundRobinCalendarId;
}

/** Resolve a CSM's calendar id, falling back to the coaching calendar. */
export function csmCalendarId(csmId: string): string {
  return publicConfig.csmCalendars[csmId] ?? publicConfig.coachingCalendarId;
}

/** Resolve the coaching calendar id (alias for clarity at call sites). */
export function coachingCalendarId(): string {
  return publicConfig.coachingCalendarId;
}

/** Build a per-appointment video link from config. */
export function makeVideoLink(studentId: string, week: number): string {
  const token = Math.random().toString(36).slice(2, 8);
  return `https://${publicConfig.videoLinkDomain}/room/${studentId}-w${week}-${token}`;
}

/** Parse `csm-1=ID1,csm-2=ID2` into a record. Empty input → empty record. */
function parseCsmCalendarMap(raw: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!raw) return out;
  for (const pair of raw.split(",")) {
    const [key, val] = pair.split("=");
    if (key && val) out[key.trim()] = val.trim();
  }
  return out;
}

/** Parse `key=Display Name,key2=Name 2` into an ordered program list. */
function parseProgramMap(raw: string): { key: string; name: string }[] {
  if (!raw) return [{ key: "khallek_msaytar", name: "Khallek Msaytar" }];
  return raw
    .split(",")
    .map((pair) => {
      const [key, ...rest] = pair.split("=");
      const k = (key ?? "").trim();
      const name = rest.join("=").trim();
      return { key: k, name: name || k };
    })
    .filter((p) => p.key);
}
