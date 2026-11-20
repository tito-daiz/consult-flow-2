import type { Student, Staff, Session, Announcement } from "./types";
import { TOTAL_WEEKS } from "./program-data";

const now = Date.now();
const day = 86400000;
const iso = (offsetDays: number) => new Date(now + offsetDays * day).toISOString();

export const DEMO_STAFF: Staff[] = [
  {
    id: "coach-1",
    name: "Maya Chen",
    email: "maya@northouse.co",
    role: "coach",
    color: "oklch(0.6 0.13 162)",
  },
  {
    id: "coach-2",
    name: "Diego Rivera",
    email: "diego@northouse.co",
    role: "coach",
    color: "oklch(0.65 0.15 250)",
  },
  {
    id: "csm-1",
    name: "Priya Patel",
    email: "priya@northouse.co",
    role: "csm",
    color: "oklch(0.7 0.15 75)",
  },
  {
    id: "csm-2",
    name: "Jordan Lee",
    email: "jordan@northouse.co",
    role: "csm",
    color: "oklch(0.6 0.18 330)",
  },
];

const base = (
  over: Partial<Student> & Pick<Student, "id" | "name" | "email" | "phone" | "coachId" | "csmId">,
): Student => ({
  program: "Khallek Msaytar",
  startDate: iso(-30),
  goal: "Land a senior marketing role by June.",
  currentWeek: 1,
  weekStatus: "Ready to Book",
  weekStartedDate: iso(-30),
  lastActivityDate: iso(-1),
  lastLoginDate: iso(0),
  weeksCompleted: 0,
  noShowCount: 0,
  lateHomeworkCount: 0,
  lastSessionRating: 0,
  avgSessionRating: 0,
  healthStatus: "Green",
  healthReason: "",
  atRiskSince: null,
  recoveredCount: 0,
  whatsappLink: "https://chat.whatsapp.com/demo-group-link",
  pipelineStage: "Week 1",
  homework: {},
  sessionNotes: [],
  interventions: [],
  feedbackRatings: [],
  bookedCall: null,
  programStatus: "active",
  timeRequest: null,
  manualUnlock: null,
  pauseRequest: null,
  onboarded: true,
  ...over,
});

export const DEMO_STUDENTS: Student[] = [
  // Green — on track, week 4
  base({
    id: "stu-1",
    name: "Alex Rivera",
    email: "alex@student.com",
    phone: "+1 555-0101",
    coachId: "coach-1",
    csmId: "csm-1",
    goal: "Land a senior marketing role by June.",
    currentWeek: 4,
    weekStatus: "Homework Open",
    weekStartedDate: iso(-3),
    lastActivityDate: iso(0),
    lastLoginDate: iso(0),
    weeksCompleted: 3,
    lastSessionRating: 5,
    avgSessionRating: 4.8,
    feedbackRatings: [
      { rating: 5, source: "session", at: iso(-21) },
      { rating: 5, source: "session", at: iso(-14) },
      { rating: 4, source: "weekly_checkin", at: iso(-14) },
      { rating: 5, source: "session", at: iso(-7) },
      { rating: 5, source: "weekly_checkin", at: iso(-7) },
    ],
    pipelineStage: "Week 4",
    sessionNotes: [
      {
        id: "n1",
        week: 3,
        outcome: "Showed",
        progress: "On Track",
        notes: "Strong momentum, implementing well.",
        coachId: "coach-1",
        at: iso(-7),
      },
    ],
    homework: {
      3: {
        week: 3,
        written:
          "Built my vision board and identified 3 target companies. Drafted outreach messages for each.",
        link: "",
        stuckOn: "Not sure how to tailor my resume for each company.",
        submittedAt: iso(-1),
        reviewStatus: "Submitted",
      },
    },
    milestones: [
      {
        id: "ms-1",
        label: "Identify 5 target companies",
        done: true,
        completedAt: iso(-20),
        createdAt: iso(-28),
      },
      {
        id: "ms-2",
        label: "Send 10 outreach messages",
        done: true,
        completedAt: iso(-14),
        createdAt: iso(-20),
      },
      { id: "ms-3", label: "Get 3 informational interviews", done: false, createdAt: iso(-14) },
      { id: "ms-4", label: "Land a senior marketing role", done: false, createdAt: iso(-28) },
    ],
  }),
  // Green — week 7
  base({
    id: "stu-2",
    name: "Sam Okafor",
    email: "sam@student.com",
    phone: "+1 555-0102",
    coachId: "coach-2",
    csmId: "csm-2",
    goal: "Grow my consulting revenue to $20k/month.",
    currentWeek: 7,
    weekStatus: "Call Booked",
    weekStartedDate: iso(-2),
    lastActivityDate: iso(0),
    weeksCompleted: 6,
    lastSessionRating: 4,
    avgSessionRating: 4.5,
    feedbackRatings: [
      { rating: 4, source: "session", at: iso(-42) },
      { rating: 5, source: "weekly_checkin", at: iso(-35) },
      { rating: 4, source: "session", at: iso(-35) },
      { rating: 5, source: "session", at: iso(-28) },
      { rating: 4, source: "weekly_checkin", at: iso(-21) },
      { rating: 5, source: "session", at: iso(-14) },
      { rating: 4, source: "weekly_checkin", at: iso(-7) },
    ],
    pipelineStage: "Week 7",
    bookedCall: {
      week: 7,
      slot: "Tomorrow · 1:00 PM",
      videoLink: "https://meet.northouse.co/room/stu-2-w7-demo01",
      at: iso(1),
    },
  }),
  // Yellow — stalled 8 days, week 3
  base({
    id: "stu-3",
    name: "Jamie Park",
    email: "jamie@student.com",
    phone: "+1 555-0103",
    coachId: "coach-1",
    csmId: "csm-1",
    goal: "Launch my first online course by month 4.",
    currentWeek: 3,
    weekStatus: "Homework Open",
    weekStartedDate: iso(-8),
    lastActivityDate: iso(-8),
    weeksCompleted: 2,
    noShowCount: 1,
    lateHomeworkCount: 1,
    lastSessionRating: 3,
    avgSessionRating: 3.5,
    feedbackRatings: [
      { rating: 4, source: "session", at: iso(-21) },
      { rating: 3, source: "weekly_checkin", at: iso(-14) },
      { rating: 3, source: "session", at: iso(-14) },
      { rating: 4, source: "weekly_checkin", at: iso(-10) },
      { rating: 3, source: "session", at: iso(-9) },
    ],
    healthStatus: "Yellow",
    healthReason: "Stalled 8+ days, 1 no-show",
    pipelineStage: "Week 3",
    pauseRequest: {
      status: "request",
      requestedAt: iso(-1),
      reason: "Unexpected travel for a family matter — need to push my program back a week.",
      resumeDate: iso(7),
      csmId: "csm-1",
    },
  }),
  // Red — stalled 15 days, week 2
  base({
    id: "stu-4",
    name: "Taylor Kim",
    email: "taylor@student.com",
    phone: "+1 555-0104",
    coachId: "coach-2",
    csmId: "csm-1",
    goal: "Transition from freelance to a full agency model.",
    currentWeek: 2,
    weekStatus: "Call Booked",
    weekStartedDate: iso(-15),
    lastActivityDate: iso(-15),
    weeksCompleted: 1,
    noShowCount: 2,
    lateHomeworkCount: 2,
    lastSessionRating: 2,
    avgSessionRating: 2.5,
    feedbackRatings: [
      { rating: 3, source: "session", at: iso(-18) },
      { rating: 2, source: "weekly_checkin", at: iso(-16) },
      { rating: 2, source: "session", at: iso(-16) },
      { rating: 2, source: "weekly_checkin", at: iso(-15) },
    ],
    healthStatus: "Red",
    healthReason: "Stalled 15+ days, 2 no-shows, rating 2",
    atRiskSince: iso(-3),
    pipelineStage: "Week 2",
    bookedCall: {
      week: 2,
      slot: "Friday · 10:30 AM",
      videoLink: "https://meet.northouse.co/room/stu-4-w2-demo02",
      at: iso(-15),
    },
  }),
  // Red — off track, week 5
  base({
    id: "stu-5",
    name: "Morgan Bell",
    email: "morgan@student.com",
    phone: "+1 555-0105",
    coachId: "coach-1",
    csmId: "csm-2",
    goal: "Double my client roster without doubling my hours.",
    currentWeek: 5,
    weekStatus: "Homework Open",
    weekStartedDate: iso(-9),
    lastActivityDate: iso(-9),
    weeksCompleted: 4,
    noShowCount: 0,
    lateHomeworkCount: 1,
    lastSessionRating: 2,
    avgSessionRating: 2.8,
    feedbackRatings: [
      { rating: 5, source: "session", at: iso(-35) },
      { rating: 4, source: "weekly_checkin", at: iso(-28) },
      { rating: 4, source: "session", at: iso(-21) },
      { rating: 3, source: "weekly_checkin", at: iso(-14) },
      { rating: 2, source: "session", at: iso(-9) },
    ],
    healthStatus: "Red",
    healthReason: "Coach marked Off Track, rating 2",
    atRiskSince: iso(-1),
    pipelineStage: "Week 5",
    sessionNotes: [
      {
        id: "n2",
        week: 5,
        outcome: "Showed",
        progress: "Off Track",
        notes: "Disengaged, not implementing. Needs CSM intervention.",
        coachId: "coach-1",
        at: iso(-9),
      },
    ],
    coachFlag: {
      note: "Alex seems discouraged — missed the last two homework submissions and went quiet on WhatsApp. Worth a warm check-in.",
      flaggedAt: iso(-1),
      flaggedBy: "coach-1",
    },
  }),
  // Green — just completed week, week 9
  base({
    id: "stu-6",
    name: "Casey Nguyen",
    email: "casey@student.com",
    phone: "+1 555-0106",
    coachId: "coach-2",
    csmId: "csm-1",
    goal: "Build a personal brand that drives inbound leads.",
    currentWeek: 9,
    weekStatus: "Ready to Book",
    weekStartedDate: iso(-1),
    lastActivityDate: iso(0),
    weeksCompleted: 8,
    lastSessionRating: 5,
    avgSessionRating: 4.7,
    feedbackRatings: [
      { rating: 5, source: "session", at: iso(-56) },
      { rating: 5, source: "weekly_checkin", at: iso(-49) },
      { rating: 4, source: "session", at: iso(-42) },
      { rating: 5, source: "weekly_checkin", at: iso(-35) },
      { rating: 5, source: "session", at: iso(-28) },
      { rating: 4, source: "weekly_checkin", at: iso(-21) },
      { rating: 5, source: "session", at: iso(-14) },
      { rating: 5, source: "weekly_checkin", at: iso(-7) },
      { rating: 5, source: "session", at: iso(-1) },
    ],
    pipelineStage: "Week 9",
    healthStatus: "Green",
    recoveredCount: 1,
    homework: {
      8: {
        week: 8,
        written: "Documented our delivery flow and found 2 bottlenecks.",
        link: "",
        stuckOn: "",
        submittedAt: iso(-1),
        reviewStatus: "Feedback ready",
        coachFeedback:
          "Great detail on the bottlenecks. Let's tackle the onboarding handoff first — that's your highest-leverage fix.",
        feedbackAt: iso(0),
        weeklyReflection:
          "I realised I was the bottleneck in onboarding — delegating that frees up 4 hours a week.",
      },
    },
    milestones: [
      {
        id: "ms-c1",
        label: "Define my personal brand statement",
        done: true,
        completedAt: iso(-56),
        createdAt: iso(-63),
      },
      {
        id: "ms-c2",
        label: "Publish 4 thought-leadership posts",
        done: true,
        completedAt: iso(-42),
        createdAt: iso(-49),
      },
      {
        id: "ms-c3",
        label: "Get 10 inbound leads from content",
        done: true,
        completedAt: iso(-21),
        createdAt: iso(-35),
      },
      {
        id: "ms-c4",
        label: "Build a content system that runs weekly",
        done: false,
        createdAt: iso(-14),
      },
    ],
  }),
  // Green — week 1, just onboarded
  base({
    id: "stu-7",
    name: "Riley Adams",
    email: "riley@student.com",
    phone: "+1 555-0107",
    coachId: "coach-1",
    csmId: "csm-2",
    goal: "Get my first 3 paying clients this quarter.",
    currentWeek: 1,
    weekStatus: "Ready to Book",
    weekStartedDate: iso(-1),
    lastActivityDate: iso(0),
    weeksCompleted: 0,
    startDate: iso(-1),
    pipelineStage: "Week 1",
    onboarded: false,
  }),
  // Yellow — week 10, rating 3
  base({
    id: "stu-8",
    name: "Quinn Foster",
    email: "quinn@student.com",
    phone: "+1 555-0108",
    coachId: "coach-2",
    csmId: "csm-2",
    goal: "Systemise my sales process to close 40% of calls.",
    currentWeek: 10,
    weekStatus: "Homework Open",
    weekStartedDate: iso(-6),
    lastActivityDate: iso(-2),
    weeksCompleted: 9,
    noShowCount: 1,
    lastSessionRating: 3,
    avgSessionRating: 3.6,
    feedbackRatings: [
      { rating: 5, source: "session", at: iso(-63) },
      { rating: 4, source: "weekly_checkin", at: iso(-56) },
      { rating: 5, source: "session", at: iso(-49) },
      { rating: 4, source: "weekly_checkin", at: iso(-42) },
      { rating: 4, source: "session", at: iso(-35) },
      { rating: 3, source: "weekly_checkin", at: iso(-28) },
      { rating: 4, source: "session", at: iso(-21) },
      { rating: 3, source: "weekly_checkin", at: iso(-14) },
      { rating: 3, source: "session", at: iso(-6) },
      { rating: 3, source: "weekly_checkin", at: iso(-2) },
    ],
    healthStatus: "Yellow",
    healthReason: "Rating dropped to 3, 1 no-show",
    pipelineStage: "Week 10",
  }),
];

export const DEMO_SESSIONS: Session[] = [
  {
    id: "s1",
    studentId: "stu-1",
    coachId: "coach-1",
    week: 4,
    type: "coaching",
    at: iso(-3),
    outcome: "Upcoming",
  },
  {
    id: "s2",
    studentId: "stu-2",
    coachId: "coach-2",
    week: 7,
    type: "coaching",
    at: iso(-2),
    outcome: "Upcoming",
  },
  {
    id: "s3",
    studentId: "stu-4",
    coachId: "coach-2",
    week: 2,
    type: "coaching",
    at: iso(-15),
    outcome: "No-Show",
  },
  {
    id: "s4",
    studentId: "stu-5",
    coachId: "coach-1",
    week: 5,
    type: "coaching",
    at: iso(-9),
    outcome: "Showed",
  },
  {
    id: "s5",
    studentId: "stu-8",
    coachId: "coach-2",
    week: 10,
    type: "coaching",
    at: iso(-6),
    outcome: "Showed",
  },
];

const STORAGE_KEY = "ascend-demo-data-v10";

export const DEMO_ANNOUNCEMENTS: Announcement[] = [
  {
    id: "ann-1",
    text: "No group call this Thursday — enjoy the long weekend.",
    activeUntil: new Date(now + 5 * 86400000).toISOString(),
  },
];

export interface DemoState {
  students: Student[];
  staff: Staff[];
  sessions: Session[];
  announcements: Announcement[];
}

export function freshDemoState(): DemoState {
  return {
    students: structuredClone(DEMO_STUDENTS),
    staff: structuredClone(DEMO_STAFF),
    sessions: structuredClone(DEMO_SESSIONS),
    announcements: structuredClone(DEMO_ANNOUNCEMENTS),
  };
}

export function loadState(): DemoState {
  if (typeof window === "undefined") return freshDemoState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = freshDemoState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    return JSON.parse(raw) as DemoState;
  } catch {
    return freshDemoState();
  }
}

export function saveState(state: DemoState) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function resetState() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEY);
}

export function daysSince(dateIso: string): number {
  return Math.floor((now - new Date(dateIso).getTime()) / day);
}

/** Derive an ISO datetime from a human-readable slot label (e.g. "Tomorrow · 1:00 PM"). */
export function slotToIso(slot: string): string {
  const d = new Date();
  const lower = slot.toLowerCase();
  let days = 2;
  if (lower.includes("today")) days = 0;
  else if (lower.includes("tomorrow")) days = 1;
  d.setTime(d.getTime() + days * day);
  const m = slot.match(/(\d{1,2}):(\d{2})\s*(am|pm)/i);
  if (m) {
    const hh = m[1] ?? "9";
    const mm = m[2] ?? "00";
    const ap = (m[3] ?? "am").toUpperCase();
    let h = parseInt(hh, 10);
    const min = parseInt(mm, 10);
    if (ap === "PM" && h < 12) h += 12;
    if (ap === "AM" && h === 12) h = 0;
    d.setHours(h, min, 0, 0);
  }
  return d.toISOString();
}

export { TOTAL_WEEKS };
