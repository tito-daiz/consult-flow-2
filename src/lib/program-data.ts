import type { WeekContent } from "./types";

export const PROGRAM_NAME = "Khallek Msaytar";
export const TOTAL_WEEKS = 12;

const YT = "https://www.youtube.com/embed/M7lc1UVf-VE";

const RAW_WEEKS: Omit<WeekContent, "week">[] = [
  {
    title: "Foundations & Vision",
    goal: "Clarify your north star and what success looks like at week 12.",
    intro:
      "Before anything else, we need to know where you're going. This week is about getting crystal clear on your vision — not a vague wish, but a specific, measurable outcome you can point to at the end of 12 weeks.",
    lesson: {
      type: "video",
      embedUrl: YT,
      body: "Watch the lesson, then use the Vision Canvas to write your 12-week vision in three sentences. Be specific — what exactly changes by the end?",
    },
    materials: [
      { label: "Vision Canvas Template", url: "#" },
      { label: "Week 1 Workbook", url: "#" },
    ],
    homeworkPrompt: "Write your 12-week vision in 3 sentences. What changes by the end?",
    resources: [
      { label: "Vision Canvas Template", type: "PDF" },
      { label: "Why goals fail", type: "Video" },
    ],
  },
  {
    title: "Audience & Positioning",
    goal: "Define exactly who you serve and how you're different.",
    intro:
      "You can't serve everyone. This week you'll narrow to your ideal client and articulate what makes your approach different from every alternative they could choose instead.",
    lesson: {
      type: "video",
      embedUrl: YT,
      body: "Use the Positioning Worksheet to describe your ideal client's before and after beliefs. The clearer this is, the easier every future decision becomes.",
    },
    materials: [
      { label: "Positioning Worksheet", url: "#" },
      { label: "Audience Persona Template", url: "#" },
    ],
    homeworkPrompt:
      "Describe your ideal client in detail. What do they believe before you, and after you?",
    resources: [{ label: "Positioning Worksheet", type: "PDF" }],
  },
  {
    title: "Offer Architecture",
    goal: "Build an offer that's easy to say yes to.",
    intro:
      "Your offer is the bridge between your client's problem and your solution. This week you'll structure it so the value is obvious and the decision feels easy.",
    lesson: {
      type: "video",
      embedUrl: YT,
      body: "Map out your offer using the four-part structure: outcome, timeline, mechanism, and price. Watch the pricing psychology video before you set your number.",
    },
    materials: [
      { label: "Offer Stack Guide", url: "#" },
      { label: "Pricing Calculator", url: "#" },
    ],
    homeworkPrompt: "Write out your offer: outcome, timeline, mechanism, and price.",
    resources: [
      { label: "Offer Stack Guide", type: "PDF" },
      { label: "Pricing psychology", type: "Video" },
    ],
  },
  {
    title: "Lead Generation Engine",
    goal: "Pick one channel and a repeatable daily action.",
    intro:
      "Too many channels means no momentum. This week you'll choose one primary lead channel and commit to a daily action that fills your pipeline predictably.",
    lesson: {
      type: "video",
      embedUrl: YT,
      body: "Use the Channel Selector to evaluate your options, then commit to one. List five daily actions you can take to generate leads on that channel.",
    },
    materials: [
      { label: "Channel Selector", url: "#" },
      { label: "Daily Action Tracker", url: "#" },
    ],
    homeworkPrompt: "Choose your primary lead channel and list 5 daily actions to generate leads.",
    resources: [{ label: "Channel Selector", type: "Tool" }],
  },
  {
    title: "Sales Conversation",
    goal: "Run a discovery call that converts.",
    intro:
      "Leads don't close themselves. This week you'll script your discovery call so you can guide a conversation from opener to close with confidence.",
    lesson: {
      type: "video",
      embedUrl: YT,
      body: "Write your opener, three qualifying questions, and your close. Practice them out loud before our coaching call.",
    },
    materials: [
      { label: "Discovery Script", url: "#" },
      { label: "Objection Handler", url: "#" },
    ],
    homeworkPrompt: "Script your discovery call opener, 3 qualifying questions, and close.",
    resources: [{ label: "Discovery Script", type: "PDF" }],
  },
  {
    title: "Midpoint Review",
    goal: "Audit progress and recalibrate the plan.",
    intro:
      "You're halfway. This week is a checkpoint — what's working, what isn't, and what's the one change that will make the biggest difference in the next six weeks?",
    lesson: {
      type: "video",
      embedUrl: YT,
      body: "Complete the Midpoint Audit honestly. We'll review it together on your coaching call and adjust the plan for the second half.",
    },
    materials: [
      { label: "Midpoint Audit", url: "#" },
      { label: "Progress Dashboard", url: "#" },
    ],
    homeworkPrompt: "What's working, what's not, and what's the one change for the next 6 weeks?",
    resources: [{ label: "Midpoint Audit", type: "PDF" }],
  },
  {
    title: "Fulfillment & Delivery",
    goal: "Deliver results consistently without burning out.",
    intro:
      "Selling is only half the job. This week you'll document how you deliver so results are consistent and you're not the bottleneck in your own business.",
    lesson: {
      type: "video",
      embedUrl: YT,
      body: "Map your delivery process end-to-end. Where are the bottlenecks? What can you systematise or delegate?",
    },
    materials: [
      { label: "Delivery Checklist", url: "#" },
      { label: "SOP Template", url: "#" },
    ],
    homeworkPrompt: "Document your delivery process end-to-end. Where are the bottlenecks?",
    resources: [{ label: "Delivery Checklist", type: "PDF" }],
  },
  {
    title: "Systems & Automation",
    goal: "Remove yourself from low-leverage tasks.",
    intro:
      "Your time should go to the things only you can do. This week you'll identify three tasks to automate or delegate and choose the right tool for each.",
    lesson: {
      type: "video",
      embedUrl: YT,
      body: "List every recurring task you do. Mark which ones can be automated, delegated, or eliminated. Pick three to act on this week.",
    },
    materials: [
      { label: "Automation Map", url: "#" },
      { label: "Task Audit Template", url: "#" },
    ],
    homeworkPrompt: "List 3 tasks to automate or delegate this week and the tool for each.",
    resources: [{ label: "Automation Map", type: "PDF" }],
  },
  {
    title: "Retention & Referrals",
    goal: "Turn clients into advocates.",
    intro:
      "A happy client is your best marketing channel. This week you'll design a referral ask and a retention cadence that keeps clients around and brings in new ones.",
    lesson: {
      type: "video",
      embedUrl: YT,
      body: "Write your referral script and map out a retention touchpoint cadence. When and how will you ask for referrals?",
    },
    materials: [
      { label: "Referral Script", url: "#" },
      { label: "Retention Cadence Template", url: "#" },
    ],
    homeworkPrompt: "Design a referral ask and a retention touchpoint cadence.",
    resources: [{ label: "Referral Script", type: "PDF" }],
  },
  {
    title: "Scaling the Model",
    goal: "Identify the constraint to 2x growth.",
    intro:
      "Every business has one constraint that limits growth. Find yours and you unlock the next level. This week you'll identify it and outline a plan to remove it.",
    lesson: {
      type: "video",
      embedUrl: YT,
      body: "Use the Constraint Finder to identify your single biggest bottleneck. Then outline a plan to address it over the next two weeks.",
    },
    materials: [
      { label: "Constraint Finder", url: "#" },
      { label: "Growth Plan Template", url: "#" },
    ],
    homeworkPrompt: "What is the single biggest constraint to doubling revenue? Outline a plan.",
    resources: [{ label: "Constraint Finder", type: "PDF" }],
  },
  {
    title: "Leadership & Team",
    goal: "Build the team to run the machine.",
    intro:
      "You can't scale alone. This week you'll define the first two roles you'd hire and the outcome each one owns, so the business can run without you in every seat.",
    lesson: {
      type: "video",
      embedUrl: YT,
      body: "Draft the first two roles you'd hire. For each, define the outcome they own — not the tasks, the outcome.",
    },
    materials: [
      { label: "Org Chart Template", url: "#" },
      { label: "Role Description Template", url: "#" },
    ],
    homeworkPrompt: "Draft the first 2 roles you'd hire and the outcome each owns.",
    resources: [{ label: "Org Chart Template", type: "PDF" }],
  },
  {
    title: "Graduation & Next Steps",
    goal: "Lock in momentum beyond the program.",
    intro:
      "You've built the machine. This final week is about locking in momentum — your 90-day post-program plan and the one habit you'll carry forward.",
    lesson: {
      type: "video",
      embedUrl: YT,
      body: "Write your 90-day plan and pick the one habit from this program you'll keep no matter what. We'll review both on your final call.",
    },
    materials: [
      { label: "Graduation Plan", url: "#" },
      { label: "Habit Tracker", url: "#" },
    ],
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
