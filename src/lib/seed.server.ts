// Server-only seeding helpers for the pilot demo accounts.
// Creates real Cloud auth users + staff/student rows + user_roles.
// Guarded by emptiness: refuses to run once any staff row exists, so it can
// only seed a fresh database. Remove/disable before production launch.

export const SEED_PASSWORD = "DemoAcc2026";

export interface SeedStaff {
  name: string;
  email: string;
  role: "coach" | "head_coach" | "csm" | "head_csm" | "va" | "admin";
  appId: string;
}
export interface SeedStudent {
  name: string;
  email: string;
  coachAppId: string;
  csmAppId: string;
  program: string;
}

export const SEED_STAFF: SeedStaff[] = [
  { name: "Maya Chen", email: "maya@northouse.co", role: "coach", appId: "coach-1" },
  { name: "Priya Patel", email: "priya@northouse.co", role: "csm", appId: "csm-1" },
  { name: "Farah", email: "farah@northouse.co", role: "head_csm", appId: "head-csm-1" },
  { name: "Ahmed", email: "ahmed@northouse.co", role: "head_csm", appId: "head-csm-2" },
  { name: "Ahmed", email: "ahmed@northouse.co", role: "head_coach", appId: "head-coach-1" },
  { name: "Rana", email: "ops@northouse.co", role: "admin", appId: "leadership" },
];

export const SEED_STUDENTS: SeedStudent[] = [
  {
    name: "Alex Rivera",
    email: "alex@student.com",
    coachAppId: "coach-1",
    csmAppId: "csm-1",
    program: "Khallek Msaytar",
  },
  {
    name: "Taylor Kim",
    email: "taylor@student.com",
    coachAppId: "coach-1",
    csmAppId: "csm-1",
    program: "Khallek Msaytar",
  },
  {
    name: "Casey Nguyen",
    email: "casey@student.com",
    coachAppId: "coach-1",
    csmAppId: "csm-1",
    program: "Khallek Msaytar",
  },
];

/** Find an existing auth user by email, paging through all users so it
 *  works beyond the first 1,000. Returns the user id or null. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function findUserByEmail(admin: any, email: string): Promise<string | null> {
  const target = email.toLowerCase();
  let page = 1;
  while (true) {
    const { data: list } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (!list?.users || list.users.length === 0) return null;
    const found = list.users.find(
      (u: { email?: string; id: string }) => u.email?.toLowerCase() === target,
    );
    if (found) return found.id;
    if (list.users.length < 1000) return null; // last page
    page++;
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function getOrCreateAuthUser(
  admin: any,
  email: string,
  name: string,
  password: string,
): Promise<string> {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name },
  });
  if (!error && data.user) return data.user.id;
  // Likely already exists from a partial run — look it up by email (pages
  // through all users so it works beyond the first 1,000).
  const existingId = await findUserByEmail(admin, email);
  if (existingId) return existingId;
  throw new Error(`Could not create or find user ${email}: ${error?.message ?? "unknown"}`);
}

/** Generate a strong random password the user never sees. The account is
 *  created with this password so it exists, but nobody knows it — the user
 *  sets their own password via the recovery link. Safe on Cloudflare Workers
 *  (crypto.getRandomValues is a Web API).
 *
 *  Cloud's auth password policy requires at least one lowercase, one
 *  uppercase, and one digit, so we guarantee one of each and pad the rest
 *  with random base-36 characters. */
function randomPassword(): string {
  const lower = "abcdefghijklmnopqrstuvwxyz";
  const upper = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const digit = "0123456789";
  const rand = new Uint8Array(32);
  crypto.getRandomValues(rand);
  const guarantee = [
    upper.charAt(rand[0]! % upper.length),
    lower.charAt(rand[1]! % lower.length),
    digit.charAt(rand[2]! % digit.length),
  ].join("");
  const body = Array.from(rand.slice(3), (b) => b.toString(36).padStart(2, "0")).join("");
  return `${guarantee}${body}`;
}

/** Create (or find) an auth user with a random password nobody knows, and
 *  generate a recovery link the user clicks to set their own password.
 *  Returns the user id and the reset link (or null if link generation fails).
 *
 *  This replaces sending a known starter password — the password is never
 *  shared with anyone. The CRM workflow sends the recovery link by email and
 *  WhatsApp. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function getOrCreateAuthUserWithResetLink(
  admin: any,
  email: string,
  name: string,
  redirectTo: string,
): Promise<{ uid: string; resetLink: string | null }> {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: randomPassword(),
    email_confirm: true,
    user_metadata: { name },
  });

  let uid: string;
  if (!error && data.user) {
    uid = data.user.id;
  } else {
    // Already exists from a partial run — look it up by email (pages
    // through all users so it works beyond the first 1,000).
    const existingId = await findUserByEmail(admin, email);
    if (!existingId) {
      throw new Error(`Could not create or find user ${email}: ${error?.message ?? "unknown"}`);
    }
    uid = existingId;
  }

  // Generate a recovery link so the user can set their own password.
  let resetLink: string | null = null;
  try {
    const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
      type: "recovery",
      email,
      options: { redirectTo },
    });
    if (linkError) {
      console.error("[onboarding] generateLink failed:", linkError.message);
    } else {
      resetLink = linkData?.properties?.action_link ?? null;
    }
  } catch (err) {
    console.error("[onboarding] generateLink threw:", err);
  }

  return { uid, resetLink };
}

export async function getSeedStatus(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  admin: any,
): Promise<{ seeded: boolean }> {
  const { count } = await admin.from("staff").select("*", { count: "exact", head: true });
  return { seeded: (count ?? 0) > 0 };
}

export async function seedDemoAccounts(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  admin: any,
): Promise<{
  seeded: boolean;
  alreadySeeded: boolean;
  staff?: number;
  students?: number;
  error?: string;
}> {
  const status = await getSeedStatus(admin);
  if (status.seeded) return { seeded: false, alreadySeeded: true };

  const staffIdByApp: Record<string, string> = {};
  for (const s of SEED_STAFF) {
    const uid = await getOrCreateAuthUser(admin, s.email, s.name, SEED_PASSWORD);
    await admin
      .from("user_roles")
      .upsert({ user_id: uid, role: s.role }, { onConflict: "user_id,role" });
    const { data, error } = await admin
      .from("staff")
      .insert({
        app_id: s.appId,
        user_id: uid,
        name: s.name,
        email: s.email,
        role: s.role,
        is_test: true,
      })
      .select("id")
      .single();
    if (error) throw new Error(`staff insert ${s.email}: ${error.message}`);
    staffIdByApp[s.appId] = data.id;
  }

  let studentsCreated = 0;
  for (const s of SEED_STUDENTS) {
    const uid = await getOrCreateAuthUser(admin, s.email, s.name, SEED_PASSWORD);
    await admin
      .from("user_roles")
      .upsert({ user_id: uid, role: "student" }, { onConflict: "user_id,role" });
    const nowIso = new Date().toISOString();

    // Demo sales handover data for the first student (Alex).
    const isAlex = s.email === "alex@student.com";
    const closerNotes = isAlex
      ? "Strong candidate — 6 years in marketing, wants to move to a senior role. Motivated, good English. Slightly nervous about interviews. Agreed on 3 instalments."
      : null;
    const onboardingFormAnswers = isAlex
      ? {
          currentRole: "Marketing Specialist",
          yearsExperience: "6",
          targetRole: "Senior Marketing Manager",
          timeline: "3 months",
          biggestChallenge: "Interview confidence",
          linkedinUrl: "linkedin.com/in/alexrivera",
        }
      : null;
    const instalments = isAlex
      ? [
          {
            label: "Deposit",
            amount: "SAR 3,000",
            dueDate: new Date(Date.now() - 14 * 86400000).toISOString(),
            status: "paid",
            paidAt: new Date(Date.now() - 14 * 86400000).toISOString(),
          },
          {
            label: "Instalment 1 of 3",
            amount: "SAR 2,500",
            dueDate: new Date(Date.now() + 7 * 86400000).toISOString(),
            status: "pending",
          },
          {
            label: "Instalment 2 of 3",
            amount: "SAR 2,500",
            dueDate: new Date(Date.now() + 35 * 86400000).toISOString(),
            status: "pending",
          },
          {
            label: "Instalment 3 of 3",
            amount: "SAR 2,500",
            dueDate: new Date(Date.now() + 63 * 86400000).toISOString(),
            status: "pending",
          },
        ]
      : null;

    const { error } = await admin.from("students").insert({
      user_id: uid,
      name: s.name,
      email: s.email,
      program: s.program,
      coach_id: staffIdByApp[s.coachAppId],
      csm_id: staffIdByApp[s.csmAppId],
      is_test: true,
      onboarded: false,
      start_date: nowIso,
      week_started_date: nowIso,
      goal: isAlex ? "Land a senior marketing role by the end of the program." : null,
      closer_notes: closerNotes,
      onboarding_form_answers: onboardingFormAnswers,
      instalments,
    });
    if (error) throw new Error(`student insert ${s.email}: ${error.message}`);
    studentsCreated++;
  }

  return {
    seeded: true,
    alreadySeeded: false,
    staff: SEED_STAFF.length,
    students: studentsCreated,
  };
}
