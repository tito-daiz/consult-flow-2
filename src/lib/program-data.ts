import type { WeekContent } from "./types";
import { publicConfig } from "./config";

export const PROGRAM_NAME = "Khallek Msaytar";

/** Default total weeks — the Khallek Msaytar program. Kept as a constant for
 *  callers that don't yet pass a programKey (they resolve to the default
 *  program, which is 12 weeks). */
export const TOTAL_WEEKS = 12;

// Placeholder lesson video — set to "" so the week page shows "Video coming
// soon" instead of embedding a dead YouTube placeholder. Replace with real
// lesson video URLs per week before go-live.
const YT = "";

/** The official weekly program PDFs (stored in cloud storage). */
const WEEK_PDFS: string[] = [
  "https://vibe.filesafe.space/1794555656230256332/assets/50d1a8c8-f280-4cd8-ac83-e679424742c4.png",
  "https://vibe.filesafe.space/1794555656230256332/assets/0e446c76-34a2-425b-b181-836ee678814e.png",
  "https://vibe.filesafe.space/1794555656230256332/assets/7732ef27-1f6a-4778-919f-8acd37b0fe8f.png",
  "https://vibe.filesafe.space/1794555656230256332/assets/be09d6f3-3993-4950-aa35-c855b461b7ae.png",
  "https://vibe.filesafe.space/1794555656230256332/assets/51913f5c-224b-4c0c-8fd0-956ebd22bb2d.png",
  "https://vibe.filesafe.space/1794555656230256332/assets/1cfd18ea-d936-4c93-9b08-4edba8c74891.png",
  "https://vibe.filesafe.space/1794555656230256332/assets/b43aef7b-848f-4c53-a41b-db3963127b86.png",
  "https://vibe.filesafe.space/1794555656230256332/assets/a77112a0-9385-4310-a7fc-5009c4161803.png",
  "https://vibe.filesafe.space/1794555656230256332/assets/79e0f7ee-c8d5-4270-90f8-dda8431d5b09.png",
  "https://vibe.filesafe.space/1794555656230256332/assets/46d34b2d-eb4d-4b73-94be-670fdb47f9eb.png",
  "https://vibe.filesafe.space/1794555656230256332/assets/f88119ed-d71b-4e82-a8c4-503f90169ac7.png",
  "https://vibe.filesafe.space/1794555656230256332/assets/57822d86-758b-448f-acdb-22f6b5b14f82.png",
];

/** The raw cloud-storage URL for a given week (1-indexed), or "#" if none. */
export function getWeekPdfSourceUrl(week: number): string {
  return WEEK_PDFS[week - 1] ?? "#";
}

/** Get the official PDF URL for a given week (1-indexed).
 *  Returns the app-proxied path so the browser only talks to the app
 *  origin — avoids third-party file-storage domains being blocked by
 *  ad blockers / privacy extensions. The proxy reads the real source. */
export function getWeekPdf(week: number): string {
  if (week < 1 || week > TOTAL_WEEKS) return "#";
  return `/api/week-pdf/${week}`;
}

/**
 * Khallek Msaytar Program — Student Roadmap (aligned to the official manual).
 * Four phases: Be Clear (1–3) · Be Visible (4–7) · Be Decisive (8–11) · Be in Control (12).
 * Each week: one deliverable, one success criterion, one numeric target.
 */
const RAW_WEEKS: Omit<WeekContent, "week">[] = [
  {
    title: "LinkedIn — The Front",
    goal: "Build the front trio — headline, photo, cover — so recruiters stop at you in 15 seconds.",
    intro:
      "Recruiters scan; they don't read. Only three elements show at first glance: the headline, the photo, and the cover — your silent interview. The headline formula that works in the Gulf: role + vertical specialization + a measurable signal.",
    lesson: {
      type: "video",
      embedUrl: YT,
      body: "Write your new headline (up to 220 characters) using the formula: role + vertical specialization + a measurable signal. Choose a photo that meets the five criteria, design a cover that carries your value statement, and update your location.",
    },
    materials: [
      { label: "Headline Formula Worksheet", url: "" },
      { label: "Photo Criteria Checklist", url: "" },
    ],
    homeworkPrompt:
      "Submit your front trio: a new headline (max 220 characters), a photo meeting the five criteria, a cover with your value statement, and an updated location.",
    resources: [
      { label: "Headline Formula Worksheet", type: "PDF" },
      { label: "The 15-second test", type: "Video" },
    ],
  },
  {
    title: "LinkedIn — Depth",
    goal: "Rewrite your About section, experience and skills so recruiters find you in search.",
    intro:
      "After the front comes the depth: an About section in the Hook · Story · Results · CTA format, experience rewritten using STAR, and skills organized 3×3×3×2. The keywords here are what put you in recruiters' search results.",
    lesson: {
      type: "video",
      embedUrl: YT,
      body: "Write your About section (up to 2,000 characters) in Hook · Story · Results · CTA format. Rewrite every role in STAR with numerical results. Organize 11 skills (3×3×3×2), request 3 recommendations, and add 2 accredited certifications.",
    },
    materials: [
      { label: "About Section Template", url: "" },
      { label: "STAR Experience Guide", url: "" },
    ],
    homeworkPrompt:
      "Submit your new About section (max 2,000 characters), every role rewritten in STAR with numbers, 11 skills, 3 recommendations requested, and 2 accredited certifications.",
    resources: [
      { label: "About Section Template", type: "PDF" },
      { label: "Skills 3×3×3×2", type: "Video" },
    ],
  },
  {
    title: "The CV",
    goal: "Produce a two-page CV that passes the 45-second test and beats the ATS.",
    intro:
      'A CV is an advertisement, not a record. The 45-second rule: the first page carries 80% of the "should I call?" decision. Every line of experience follows STAR, and every "responsible for" becomes a number. It must be ATS-compatible (one font, no colored templates, a PDF with a standard file name).',
    lesson: {
      type: "video",
      embedUrl: YT,
      body: "Build a two-page CV in one font. Condense your summary from your About section, write every experience line in STAR, and save it as a PDF named FirstName_LastName_Role_CV.pdf.",
    },
    materials: [
      { label: "CV Template (ATS-safe)", url: "" },
      { label: "45-Second Test Checklist", url: "" },
    ],
    homeworkPrompt:
      "Submit your two-page CV: one font, condensed summary from your About section, STAR experience, saved as FirstName_LastName_Role_CV.pdf.",
    resources: [
      { label: "CV Template (ATS-safe)", type: "PDF" },
      { label: "Why CVs get rejected", type: "Video" },
    ],
  },
  {
    title: "Target Companies",
    goal: "Map 15 precisely targeted companies (5/5/5) plus a blacklist — stop applying on hope.",
    intro:
      "15 precisely targeted companies beat 200 companies chosen on hope. There are four layers in the market: Public Investment Fund (PIF) companies, semi-autonomous government entities, multinationals, and large local companies. For each company you know: why you chose it, what you offer it, and who in your network knows someone there.",
    lesson: {
      type: "video",
      embedUrl: YT,
      body: "Build your ranked list: 5 Stretch + 5 Target + 5 Safe companies. For each, note why you chose it, what you offer it, and a recruiter's name. Then blacklist 3–5 toxic companies you will not apply to.",
    },
    materials: [
      { label: "Company Map Template (5/5/5)", url: "" },
      { label: "Market Layers Guide", url: "" },
    ],
    homeworkPrompt:
      "Submit your list of 15 companies (5 Stretch / 5 Target / 5 Safe), a blacklist of 3–5 companies, and a recruiter's name for each.",
    resources: [
      { label: "Company Map Template", type: "PDF" },
      { label: "The four market layers", type: "Video" },
    ],
  },
  {
    title: "Outreach",
    goal: "Send 20 thoughtful messages — a smart question first, never your CV.",
    intro:
      "The golden rule: don't send your CV in the first message — send a smart question that makes them ask for it. Three channels: company recruiters, hiring managers (your next boss), and former colleagues (the strongest channel).",
    lesson: {
      type: "video",
      embedUrl: YT,
      body: "Draft 20 messages: 10 to recruiters, 5 to hiring managers, 5 to former colleagues. Zero CVs in the first message. Build a follow-up table so no conversation goes cold.",
    },
    materials: [
      { label: "Outreach Message Scripts", url: "" },
      { label: "Follow-Up Table", url: "" },
    ],
    homeworkPrompt:
      "Submit 20 outreach messages (10 recruiters / 5 hiring managers / 5 alumni) plus your follow-up table — with zero CVs in the first message.",
    resources: [
      { label: "Outreach Message Scripts", type: "PDF" },
      { label: "The smart question", type: "Video" },
    ],
  },
  {
    title: "The Dormant Network",
    goal: "Reopen 10 conversations and secure 3 internal introductions.",
    intro:
      "An internal referral makes an interview 15 times more likely and cuts the time to an offer by a third. Take stock of your network, classify each relationship (strong / medium / superficial), reopen the conversation, then ask clearly for the introduction.",
    lesson: {
      type: "video",
      embedUrl: YT,
      body: "Build a classified network inventory (strong / medium / superficial). Reopen 10 conversations, then ask clearly for 3 internal introductions — with a ready introduction message for each.",
    },
    materials: [
      { label: "Network Inventory Template", url: "" },
      { label: "Introduction Message Scripts", url: "" },
    ],
    homeworkPrompt:
      "Submit your classified network inventory, 10 reopened conversations, and 3 internal introductions requested — each with a ready introduction message.",
    resources: [
      { label: "Network Inventory Template", type: "PDF" },
      { label: "Why referrals win", type: "Video" },
    ],
  },
  {
    title: "Personal Brand",
    goal: "Position yourself in one sentence and start publishing — 3 posts now, then one every 14 days.",
    intro:
      "A 24-month investment that pays off for 10 years. You don't need a million followers — you need 1,000 people in your sector who trust your opinion. Positioning in one sentence, 4 types of posts, and a plan for attending conferences and hosting.",
    lesson: {
      type: "video",
      embedUrl: YT,
      body: "Write your positioning sentence. Publish 3 posts this week using the 4 post types. Book 2 of 3 conferences you'll attend, and commit to a rhythm of one post every 14 days.",
    },
    materials: [
      { label: "Positioning Worksheet", url: "" },
      { label: "4 Post Types Guide", url: "" },
    ],
    homeworkPrompt:
      "Submit your positioning sentence, 3 posts published this week, your 3-conference plan (2 tickets booked), and your one-post-every-14-days rhythm.",
    resources: [
      { label: "Positioning Worksheet", type: "PDF" },
      { label: "1,000 true readers", type: "Video" },
    ],
  },
  {
    title: "Interview I: The Foundation",
    goal: "Write and record 5 STAR answers, 90–120 seconds each, closed with a number.",
    intro:
      "STAR is the foundation of every strong answer: rehearsed, written before the interview, delivered in 90–120 seconds, and closed with a quantified result. 10 expected classic questions + 3 questions you ask at the end.",
    lesson: {
      type: "video",
      embedUrl: YT,
      body: 'Write 5 STAR answers and record 3 voice recordings of each. Prepare a "Why this company" sheet and the 3 questions you\'ll ask at the end of any interview.',
    },
    materials: [
      { label: "STAR Answer Builder", url: "" },
      { label: "10 Classic Questions", url: "" },
    ],
    homeworkPrompt:
      'Submit 5 written STAR answers, 3 voice recordings of each, your "Why this company" sheet, and the 3 questions you\'ll ask.',
    resources: [
      { label: "STAR Answer Builder", type: "PDF" },
      { label: "90–120 second delivery", type: "Video" },
    ],
  },
  {
    title: "Interview II — The Mock",
    goal: "Run a live 45-minute mock interview with your coach and fix your 3 weaknesses.",
    intro:
      'A live mock interview with your coach: 45 minutes, 8 questions, and 30 minutes of evaluation across 6 dimensions. You learn to handle four tough types: case questions, behavioral deep-dives, unexpected questions, and "Why you?"',
    lesson: {
      type: "video",
      embedUrl: YT,
      body: "Book your mock interview with your coach. After the 45-minute session and 6-dimension evaluation, identify your 3 weaknesses and write a fix plan before any real interview.",
    },
    materials: [
      { label: "Mock Interview Booking", url: "" },
      { label: "6-Dimension Evaluation Sheet", url: "" },
    ],
    homeworkPrompt:
      "Complete your mock interview, then submit the 6-dimension evaluation sheet, your 3 weaknesses, and a written fix plan.",
    resources: [
      { label: "6-Dimension Evaluation Sheet", type: "PDF" },
      { label: "Handling the four tough types", type: "Video" },
    ],
  },
  {
    title: "Salary Negotiation",
    goal: "Build your negotiation document: current salary, market salary, golden number, 5 scenarios.",
    intro:
      "95% of offers can absorb a 15–20% adjustment without risk. The 25% rule (government entities), the salary grid (Max/Mid/Min), the difference between base salary and the total package, and 4 variables you can move.",
    lesson: {
      type: "video",
      embedUrl: YT,
      body: "Write your negotiation document: your current salary in detail, the market salary, your golden number, and 5 scenarios for responding to offers. Remember the 25% rule for government entities.",
    },
    materials: [
      { label: "Negotiation Document Template", url: "" },
      { label: "Salary Grid (Max/Mid/Min)", url: "" },
    ],
    homeworkPrompt:
      "Submit your negotiation document: current salary in detail, market salary, your golden number, and 5 scenarios for responding to offers.",
    resources: [
      { label: "Negotiation Document Template", type: "PDF" },
      { label: "The 25% rule", type: "Video" },
    ],
  },
  {
    title: "Offer Evaluation",
    goal: "Evaluate any offer on 8 dimensions and reply within 24 hours with a ready draft.",
    intro:
      "The offer is not the salary. An 8-dimension framework, financial and non-financial: base salary, bonus, equity and its vesting schedule, non-compete, flexibility, and more. You can say no to the highest offer if its other dimensions are weak.",
    lesson: {
      type: "video",
      embedUrl: YT,
      body: 'Complete the 8-dimension table. Prepare 20 questions to ask when any offer arrives, and draft 3 replies: accept, smart decline, and further negotiation. Always answer: "Thank you — I\'ll get back to you in detail within 24 hours."',
    },
    materials: [
      { label: "8-Dimension Offer Table", url: "" },
      { label: "20 Offer Questions", url: "" },
    ],
    homeworkPrompt:
      "Submit your completed 8-dimension table, 20 questions for when an offer arrives, and 3 reply drafts (accept / smart decline / further negotiation).",
    resources: [
      { label: "8-Dimension Offer Table", type: "PDF" },
      { label: "Reading the whole package", type: "Video" },
    ],
  },
  {
    title: "The Transition + the 90-Day Plan",
    goal: "Exit clean, enter smart, and map your first 90 days and next two years.",
    intro:
      "The program's final deliverable isn't \"a job offer\" but a plan that makes you indispensable within 90 days, plus a two-year promotion map. The difference between the one in control and the spectator: the spectator waits for whatever happens; the one in control plans what they'll create.",
    lesson: {
      type: "video",
      embedUrl: YT,
      body: "Three moves: (1) A clean exit — written resignation, 30 days' notice, an orderly handover. (2) A smart entry — your first 30 days: observe, ask, listen; don't propose changes in week one. (3) Building impact — days 31–60, a short visible project; days 61–90, a results presentation, two proposed projects, and a 90-day report.",
    },
    materials: [
      { label: "Handover Document Template", url: "" },
      { label: "30/60/90 Plan Template", url: "" },
    ],
    homeworkPrompt:
      "Submit your handover document, your written 30/60/90 plan, and your two-year map (expected promotion, target roles, competencies you'll build).",
    resources: [
      { label: "30/60/90 Plan Template", type: "PDF" },
      { label: "The two-year promotion map", type: "Video" },
    ],
  },
];

export const WEEK_CONTENT: WeekContent[] = RAW_WEEKS.map((w, i) => {
  const pdfUrl = WEEK_PDFS[i] ?? "#";
  // Replace placeholder "#" material URLs with the official weekly PDF,
  // and prepend the official PDF as the first material if none references it.
  const materials = (w.materials ?? []).map((m, idx) =>
    idx === 0 && m.url === "#" ? { ...m, url: pdfUrl } : m,
  );
  return {
    week: i + 1,
    ...w,
    materials,
  };
});

/** The four phases of the Khallek Msaytar journey. */
export const PHASES = [
  {
    key: "clear",
    label: "Be Clear",
    weeks: [1, 2, 3],
    what: "Your professional asset: a LinkedIn profile (front and depth) + a two-page CV that can be read in 45 seconds.",
  },
  {
    key: "visible",
    label: "Be Visible",
    weeks: [4, 5, 6, 7],
    what: "Market and reach: 15 target companies, smart outreach, your dormant network, and your personal brand.",
  },
  {
    key: "decisive",
    label: "Be Decisive",
    weeks: [8, 9, 10, 11],
    what: "Interview and negotiation: STAR answers, a live mock interview, the 25% rule, and evaluating an offer on 8 dimensions.",
  },
  {
    key: "control",
    label: "Be in Control",
    weeks: [12],
    what: "The transition and beyond: a clean exit, a 90-day plan, and a two-year promotion map.",
  },
] as const;

// ---------------------------------------------------------------------------
// Multi-program registry (audit item A23)
// ---------------------------------------------------------------------------
// A ProgramDefinition bundles everything that varies per program: the weekly
// content, the phase structure, the pipeline stages, and the PDF source URLs.
// Adding a second program is a data change here (plus a VITE_PROGRAMS env
// entry) — never a code change in the consuming components.
//
// Callers that don't pass a programKey resolve to the default program
// (publicConfig.defaultProgramKey), so all existing no-arg call sites keep
// working unchanged.

export interface ProgramPhase {
  key: string;
  label: string;
  weeks: number[];
  what: string;
}

export interface ProgramDefinition {
  key: string;
  name: string;
  totalWeeks: number;
  weeks: WeekContent[];
  phases: ProgramPhase[];
  pipelineStages: string[];
  /** Raw cloud-storage PDF URL for a given week (1-indexed). */
  weekPdfSourceUrl: (week: number) => string;
}

/** The Khallek Msaytar program definition. */
const KHALLEK_MSAYTAR: ProgramDefinition = {
  key: "khallek_msaytar",
  name: "Khallek Msaytar",
  totalWeeks: TOTAL_WEEKS,
  weeks: WEEK_CONTENT,
  phases: PHASES as unknown as ProgramPhase[],
  pipelineStages: [
    "Onboarded",
    ...Array.from({ length: TOTAL_WEEKS }, (_, i) => `Week ${i + 1}`),
    "Completed",
    "Dropped / Paused",
  ],
  weekPdfSourceUrl: getWeekPdfSourceUrl,
};

/** Registry of all known program definitions, keyed by program key.
 *  To add a program: define a ProgramDefinition above and add it here. */
const PROGRAM_REGISTRY: Record<string, ProgramDefinition> = {
  khallek_msaytar: KHALLEK_MSAYTAR,
};

/** Resolve a ProgramDefinition by key, falling back to the default program. */
export function getProgram(programKey?: string): ProgramDefinition {
  const key = programKey ?? publicConfig.defaultProgramKey;
  return PROGRAM_REGISTRY[key] ?? KHALLEK_MSAYTAR;
}

/** All registered program definitions. */
export function allPrograms(): ProgramDefinition[] {
  return Object.values(PROGRAM_REGISTRY);
}

// ---------------------------------------------------------------------------
// Program-aware accessors. These supersede the no-arg versions below; the
// no-arg versions are kept as thin wrappers for backward compatibility.
// ---------------------------------------------------------------------------

/** Total weeks for a given program (defaults to the default program). */
export function totalWeeksFor(programKey?: string): number {
  return getProgram(programKey).totalWeeks;
}

/** Week content for a given program + week (1-indexed). */
export function getWeekContentFor(week: number, programKey?: string): WeekContent {
  const program = getProgram(programKey);
  return (
    program.weeks[week - 1] ?? {
      week,
      title: `Week ${week}`,
      goal: "Custom week content.",
      homeworkPrompt: "Complete this week's assignment.",
      resources: [],
    }
  );
}

/** Phases for a given program. */
export function phasesFor(programKey?: string): ProgramPhase[] {
  return getProgram(programKey).phases;
}

/** Phase for a given week in a given program. */
export function phaseForWeekFor(week: number, programKey?: string): ProgramPhase {
  const phases = getProgram(programKey).phases;
  return phases.find((p) => p.weeks.includes(week)) ?? phases[0]!;
}

/** Pipeline stages for a given program. */
export function pipelineStagesFor(programKey?: string): string[] {
  return getProgram(programKey).pipelineStages;
}

// ---------------------------------------------------------------------------
// Backward-compatible no-arg wrappers (resolve to the default program).
// New code should prefer the *For variants and pass the student's programKey.
// ---------------------------------------------------------------------------

export function getWeekContent(week: number): WeekContent {
  return getWeekContentFor(week);
}

export function phaseForWeek(week: number): ProgramPhase {
  return phaseForWeekFor(week);
}

export const PIPELINE_STAGES = pipelineStagesFor();
