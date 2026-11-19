import type { Student, Staff, Session } from "./types";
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
    currentWeek: 4,
    weekStatus: "Homework Open",
    weekStartedDate: iso(-3),
    lastActivityDate: iso(0),
    lastLoginDate: iso(0),
    weeksCompleted: 3,
    lastSessionRating: 5,
    avgSessionRating: 4.8,
    feedbackRatings: [5, 5, 4, 5, 5],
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
  }),
  // Green — week 7
  base({
    id: "stu-2",
    name: "Sam Okafor",
    email: "sam@student.com",
    phone: "+1 555-0102",
    coachId: "coach-2",
    csmId: "csm-2",
    currentWeek: 7,
    weekStatus: "Call Booked",
    weekStartedDate: iso(-2),
    lastActivityDate: iso(0),
    weeksCompleted: 6,
    lastSessionRating: 4,
    avgSessionRating: 4.5,
    feedbackRatings: [4, 5, 4, 5, 4, 5, 4],
    pipelineStage: "Week 7",
    bookedCall: {
      week: 7,
      slot: "Tomorrow · 1:00 PM",
      videoLink: "https://meet.northouse.co/room/stu-2-w7-demo01",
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
    currentWeek: 3,
    weekStatus: "Homework Open",
    weekStartedDate: iso(-8),
    lastActivityDate: iso(-8),
    weeksCompleted: 2,
    noShowCount: 1,
    lateHomeworkCount: 1,
    lastSessionRating: 3,
    avgSessionRating: 3.5,
    feedbackRatings: [4, 3, 3, 4, 3],
    healthStatus: "Yellow",
    healthReason: "Stalled 8+ days, 1 no-show",
    pipelineStage: "Week 3",
  }),
  // Red — stalled 15 days, week 2
  base({
    id: "stu-4",
    name: "Taylor Kim",
    email: "taylor@student.com",
    phone: "+1 555-0104",
    coachId: "coach-2",
    csmId: "csm-1",
    currentWeek: 2,
    weekStatus: "Call Booked",
    weekStartedDate: iso(-15),
    lastActivityDate: iso(-15),
    weeksCompleted: 1,
    noShowCount: 2,
    lateHomeworkCount: 2,
    lastSessionRating: 2,
    avgSessionRating: 2.5,
    feedbackRatings: [3, 2, 2, 2],
    healthStatus: "Red",
    healthReason: "Stalled 15+ days, 2 no-shows, rating 2",
    atRiskSince: iso(-3),
    pipelineStage: "Week 2",
    bookedCall: {
      week: 2,
      slot: "Friday · 10:30 AM",
      videoLink: "https://meet.northouse.co/room/stu-4-w2-demo02",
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
    currentWeek: 5,
    weekStatus: "Homework Open",
    weekStartedDate: iso(-9),
    lastActivityDate: iso(-9),
    weeksCompleted: 4,
    noShowCount: 0,
    lateHomeworkCount: 1,
    lastSessionRating: 2,
    avgSessionRating: 2.8,
    feedbackRatings: [5, 4, 4, 3, 2],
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
  }),
  // Green — just completed week, week 9
  base({
    id: "stu-6",
    name: "Casey Nguyen",
    email: "casey@student.com",
    phone: "+1 555-0106",
    coachId: "coach-2",
    csmId: "csm-1",
    currentWeek: 9,
    weekStatus: "Ready to Book",
    weekStartedDate: iso(-1),
    lastActivityDate: iso(0),
    weeksCompleted: 8,
    lastSessionRating: 5,
    avgSessionRating: 4.7,
    feedbackRatings: [5, 5, 4, 5, 5, 4, 5, 5, 5],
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
      },
    },
  }),
  // Green — week 1, just onboarded
  base({
    id: "stu-7",
    name: "Riley Adams",
    email: "riley@student.com",
    phone: "+1 555-0107",
    coachId: "coach-1",
    csmId: "csm-2",
    currentWeek: 1,
    weekStatus: "Ready to Book",
    weekStartedDate: iso(-1),
    lastActivityDate: iso(0),
    weeksCompleted: 0,
    startDate: iso(-1),
    pipelineStage: "Week 1",
  }),
  // Yellow — week 10, rating 3
  base({
    id: "stu-8",
    name: "Quinn Foster",
    email: "quinn@student.com",
    phone: "+1 555-0108",
    coachId: "coach-2",
    csmId: "csm-2",
    currentWeek: 10,
    weekStatus: "Homework Open",
    weekStartedDate: iso(-6),
    lastActivityDate: iso(-2),
    weeksCompleted: 9,
    noShowCount: 1,
    lastSessionRating: 3,
    avgSessionRating: 3.6,
    feedbackRatings: [5, 4, 5, 4, 4, 3, 4, 3, 3, 3],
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

const STORAGE_KEY = "ascend-demo-data-v4";

export interface DemoState {
  students: Student[];
  staff: Staff[];
  sessions: Session[];
}

export function freshDemoState(): DemoState {
  return {
    students: structuredClone(DEMO_STUDENTS),
    staff: structuredClone(DEMO_STAFF),
    sessions: structuredClone(DEMO_SESSIONS),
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

export { TOTAL_WEEKS };
