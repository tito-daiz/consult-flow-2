/** Dual-role entry: Ahmed is both head_csm and head_coach. The seed function
 *  checks for an existing staff row by email first; if one exists, it skips
 *  creating a new staff row but still ensures the additional user_roles entry
 *  is present. */
export interface HeadSeed {
  name: string;
  email: string;
  role: "head_coach" | "head_csm";
  appId: string;
  /** If true, this is an additional role for an existing user (don't create
   *  a new staff row — just add the user_roles entry). */
  additionalRoleOnly?: boolean;
}

export const HEAD_SEEDS: HeadSeed[] = [
  { name: "Farah", email: "farah@northouse.co", role: "head_csm", appId: "head-csm-1" },
  { name: "Ahmed", email: "ahmed@northouse.co", role: "head_csm", appId: "head-csm-2" },
  {
    name: "Ahmed",
    email: "ahmed@northouse.co",
    role: "head_coach",
    appId: "head-coach-1",
    additionalRoleOnly: true,
  },
];
