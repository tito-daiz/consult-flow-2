// Server-only helpers for onboarding. The demo/staging seeding code has
// been removed for production. The functions below are used by the
// authenticated onboarding server function (never by a public endpoint).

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
