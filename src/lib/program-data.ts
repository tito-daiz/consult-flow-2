import type { WeekContent } from "./types";

export const PROGRAM_NAME = "Ascend Coaching Program";
export const TOTAL_WEEKS = 12;

const RAW_WEEKS: Omit<WeekContent, "week">[] = [
  {
    title: "Foundations & Vision",
    goal: "Clarify your north star and what success looks like at week 12.",
    homeworkPrompt: "Write your 12-week vision in 3 sentences. What changes by the end?",
    resources: [
      { label: "Vision Canvas Template", type: "PDF" },
      { label: "Why goals fail", type: "Video" },
    ],
  },
  {
    title: "Audience & Positioning",
    goal: "Define exactly who you serve and how you're different.",
    homeworkPrompt:
      "Describe your ideal client in detail. What do they believe before you, and after you?",
    resources: [{ label: "Positioning Worksheet", type: "PDF" }],
  },
  {
    title: "Offer Architecture",
    goal: "Build an offer that's easy to say yes to.",
    homeworkPrompt: "Write out your offer: outcome, timeline, mechanism, and price.",
    resources: [
      { label: "Offer Stack Guide", type: "PDF" },
      { label: "Pricing psychology", type: "Video" },
    ],
  },
  {
    title: "Lead Generation Engine",
    goal: "Pick one channel and a repeatable daily action.",
    homeworkPrompt: "Choose your primary lead channel and list 5 daily actions to generate leads.",
    resources: [{ label: "Channel Selector", type: "Tool" }],
  },
  {
    title: "Sales Conversation",
    goal: "Run a discovery call that converts.",
    homeworkPrompt: "Script your discovery call opener, 3 qualifying questions, and close.",
    resources: [{ label: "Discovery Script", type: "PDF" }],
  },
  {
    title: "Midpoint Review",
    goal: "Audit progress and recalibrate the plan.",
    homeworkPrompt: "What's working, what's not, and what's the one change for the next 6 weeks?",
    resources: [{ label: "Midpoint Audit", type: "PDF" }],
  },
  {
    title: "Fulfillment & Delivery",
    goal: "Deliver results consistently without burning out.",
    homeworkPrompt: "Document your delivery process end-to-end. Where are the bottlenecks?",
    resources: [{ label: "Delivery Checklist", type: "PDF" }],
  },
  {
    title: "Systems & Automation",
    goal: "Remove yourself from low-leverage tasks.",
    homeworkPrompt: "List 3 tasks to automate or delegate this week and the tool for each.",
    resources: [{ label: "Automation Map", type: "PDF" }],
  },
  {
    title: "Retention & Referrals",
    goal: "Turn clients into advocates.",
    homeworkPrompt: "Design a referral ask and a retention touchpoint cadence.",
    resources: [{ label: "Referral Script", type: "PDF" }],
  },
  {
    title: "Scaling the Model",
    goal: "Identify the constraint to 2x growth.",
    homeworkPrompt: "What is the single biggest constraint to doubling revenue? Outline a plan.",
    resources: [{ label: "Constraint Finder", type: "PDF" }],
  },
  {
    title: "Leadership & Team",
    goal: "Build the team to run the machine.",
    homeworkPrompt: "Draft the first 2 roles you'd hire and the outcome each owns.",
    resources: [{ label: "Org Chart Template", type: "PDF" }],
  },
  {
    title: "Graduation & Next Steps",
    goal: "Lock in momentum beyond the program.",
    homeworkPrompt: "Write your 90-day post-program plan and the one habit you'll keep.",
    resources: [{ label: "Graduation Plan", type: "PDF" }],
  },
];

export const WEEK_CONTENT: WeekContent[] = RAW_WEEKS.map((w, i) => ({
  week: i + 1,
  ...w,
}));

export function getWeekContent(week: number): WeekContent {
  return (
    WEEK_CONTENT[week - 1] ?? {
      week,
      title: `Week ${week}`,
      goal: "Custom week content.",
      homeworkPrompt: "Complete this week's assignment.",
      resources: [],
    }
  );
}

export const PIPELINE_STAGES = [
  "Onboarded",
  ...Array.from({ length: TOTAL_WEEKS }, (_, i) => `Week ${i + 1}`),
  "Completed",
  "Dropped / Paused",
];
