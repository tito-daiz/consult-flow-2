export interface HeadSeed {
  name: string;
  email: string;
  role: "head_coach" | "head_csm";
  appId: string;
}

export const HEAD_SEEDS: HeadSeed[] = [
  { name: "Hammad", email: "hammad@northouse.co", role: "head_coach", appId: "head-coach-1" },
  { name: "Farah", email: "farah@northouse.co", role: "head_csm", appId: "head-csm-1" },
  { name: "Ahmed", email: "ahmed@northouse.co", role: "head_csm", appId: "head-csm-2" },
];
