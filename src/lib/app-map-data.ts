import {
  Compass,
  GraduationCap,
  Users,
  Headphones,
  ShieldCheck,
  CalendarClock,
  MessageSquareText,
  ClipboardList,
  PhoneCall,
  ListChecks,
  HandCoins,
  FileCheck2,
  BadgeCheck,
  Sparkles,
  ScrollText,
  ShieldAlert,
  RotateCcw,
  HeartHandshake,
  DoorOpen,
  Megaphone,
  Filter,
  Layers,
  BarChart3,
  CalendarDays,
  type LucideIcon,
} from "lucide-react";

export type Priority = "p1" | "p2" | "p3" | "oversight";

export interface Feature {
  id: string;
  label: string;
  icon: LucideIcon;
  priority: Priority;
  blurb: string;
}

export interface Workspace {
  id: string;
  name: string;
  icon: LucideIcon;
  accent: string;
  who: string;
  blurb: string;
  features: Feature[];
}

export const PRIORITY_META: Record<
  Priority,
  { label: string; sub: string; chip: string; dot: string }
> = {
  p1: {
    label: "Priority 1",
    sub: "Needed before the pilot",
    chip: "bg-[var(--signal)]/15 text-[var(--ink)] border-[var(--signal)]/40",
    dot: "var(--signal)",
  },
  p2: {
    label: "Priority 2",
    sub: "Soon after the pilot starts",
    chip: "bg-[var(--accent)]/20 text-[var(--ink)] border-[var(--accent)]/40",
    dot: "var(--accent)",
  },
  p3: {
    label: "Priority 3",
    sub: "Before the first students graduate",
    chip: "bg-[var(--secondary)] text-[var(--ink)] border-[var(--border)]",
    dot: "var(--muted-foreground)",
  },
  oversight: {
    label: "Oversight",
    sub: "Productivity & team-wide visibility",
    chip: "bg-[var(--ink)]/8 text-[var(--ink)] border-[var(--ink)]/20",
    dot: "var(--ink)",
  },
};

export const WORKSPACES: Workspace[] = [
  {
    id: "student",
    name: "Student Workspace",
    icon: GraduationCap,
    accent: "var(--signal)",
    who: "Students",
    blurb: "The portal each student logs into — their roadmap, homework, calls and support.",
    features: [
      {
        id: "onboarding",
        label: "First-login onboarding",
        icon: Sparkles,
        priority: "p1",
        blurb: "Welcome screens that capture the student's goal, time zone and start date.",
      },
      {
        id: "program",
        label: "Program roadmap",
        icon: Compass,
        priority: "p1",
        blurb: "A 12-week timeline with flag icons — the current week stands out as a card.",
      },
      {
        id: "week",
        label: "Week pages",
        icon: CalendarDays,
        priority: "p1",
        blurb: "Lesson, homework, coaching-call booking and feedback, one focused page per week.",
      },
      {
        id: "booking",
        label: "Coaching-call booking",
        icon: CalendarClock,
        priority: "p1",
        blurb:
          "Real availability from the round-robin coach calendar; students book a 60-min slot.",
      },
      {
        id: "outcomes",
        label: "Outcome logging",
        icon: FileCheck2,
        priority: "p2",
        blurb:
          "Students log applications, interviews, offers and promotions with optional evidence.",
      },
      {
        id: "support",
        label: "Support page",
        icon: Headphones,
        priority: "p1",
        blurb: "Direct contacts for the student's coach and CSM, plus the WhatsApp group link.",
      },
    ],
  },
  {
    id: "coach",
    name: "Coach Workspace",
    icon: Users,
    accent: "var(--accent)",
    who: "Coaches",
    blurb: "Where each coach sees only their assigned students and runs their sessions.",
    features: [
      {
        id: "roster",
        label: "Assigned roster",
        icon: Users,
        priority: "p1",
        blurb: "Only the students assigned to this coach, with health badges at a glance.",
      },
      {
        id: "schedule",
        label: "Schedule (list + calendar)",
        icon: CalendarClock,
        priority: "p1",
        blurb: "Toggle between a day-grouped list and a month grid of upcoming calls.",
      },
      {
        id: "notes",
        label: "Session notes",
        icon: ScrollText,
        priority: "p1",
        blurb: "Private notes, a shared summary and action items the student can see.",
      },
      {
        id: "milestones",
        label: "Coach-confirmed milestones",
        icon: BadgeCheck,
        priority: "p2",
        blurb: "Coach confirms CV & LinkedIn completion with a date; CSM sees but can't change it.",
      },
      {
        id: "sentiment",
        label: "Sentiment & quality flags",
        icon: ShieldAlert,
        priority: "p1",
        blurb: "Coach can set sentiment or delivery-quality concerns with a reason — feeds health.",
      },
    ],
  },
  {
    id: "csm",
    name: "CSM Workspace",
    icon: Headphones,
    accent: "var(--ink)",
    who: "Customer Success Managers",
    blurb:
      "The guidebook engine — the six calls, follow-ups, health, payments, approvals and recovery.",
    features: [
      {
        id: "health",
        label: "7-signal health engine",
        icon: ShieldCheck,
        priority: "p1",
        blurb:
          "Green / Yellow / Red across communication, booking, attendance, homework, sentiment, payment & delivery.",
      },
      {
        id: "journey",
        label: "Program journey selector",
        icon: Compass,
        priority: "p1",
        blurb:
          "Active, paused (approved / payment), graduated, additional support, cancelled — with access rules.",
      },
      {
        id: "templates",
        label: "Message template library",
        icon: MessageSquareText,
        priority: "p1",
        blurb: "Saudi Arabic scripts with merge fields and a copy button; admin-editable.",
      },
      {
        id: "sixcalls",
        label: "Six-call scheduler",
        icon: PhoneCall,
        priority: "p1",
        blurb: "Mandatory calls at Weeks 0, 2, 4, 7, 10, 12 as Today items with booking links.",
      },
      {
        id: "followups",
        label: "Follow-up queue + 48-h tracker",
        icon: ListChecks,
        priority: "p1",
        blurb:
          "Twice-weekly 'after session' & 'before next session' items with a 'did they reply?' prompt.",
      },
      {
        id: "callws",
        label: "Call workspace",
        icon: PhoneCall,
        priority: "p1",
        blurb:
          "Per-call screen: prep pack, timed agenda, Arabic questions, warning checklist, doc form, draft follow-up.",
      },
      {
        id: "onboarding-tracker",
        label: "Onboarding tracker",
        icon: ClipboardList,
        priority: "p1",
        blurb:
          "Timers: group created → 5-min welcome → form → 24-h call → 1-h recap → first session booked.",
      },
      {
        id: "handover",
        label: "Sales handover card",
        icon: HandCoins,
        priority: "p1",
        blurb:
          "Closer notes, onboarding answers, goal and the instalment schedule — so nothing is asked twice.",
      },
      {
        id: "payments",
        label: "Payment panel",
        icon: HandCoins,
        priority: "p2",
        blurb:
          "Instalment schedule mirrored from the CRM, daily payments view, health effect. CRM owns the money.",
      },
      {
        id: "escalation",
        label: "Day-7 overdue escalation",
        icon: ShieldAlert,
        priority: "p2",
        blurb:
          "Re-checks the invoice, builds a case summary, routes to the Head of CSMs for approval.",
      },
      {
        id: "approvals",
        label: "Approval requests",
        icon: ClipboardList,
        priority: "p2",
        blurb:
          "One place to request pause, coach change, extra coaching, discount or refund — with status.",
      },
      {
        id: "refund",
        label: "Refund request alert",
        icon: ShieldAlert,
        priority: "p2",
        blurb:
          "Instant alert to the Head of CSMs with a case summary; the student keeps getting support.",
      },
      {
        id: "recovery",
        label: "Recovery plans",
        icon: RotateCcw,
        priority: "p2",
        blurb:
          "Extends interventions with cause, owner, follow-up date & outcome; auto-created on Yellow/Red.",
      },
      {
        id: "outcomes-log",
        label: "Outcomes & evidence log",
        icon: FileCheck2,
        priority: "p2",
        blurb:
          "Applications, interviews, offers & promotions with evidence; Verified / Unverified only.",
      },
      {
        id: "va-tasks",
        label: "VA task board",
        icon: ListChecks,
        priority: "p2",
        blurb:
          "Hand-offs for the VA: create group, remove or restore community access, close the group.",
      },
      {
        id: "guarantee",
        label: "Guarantee compliance panel",
        icon: ShieldCheck,
        priority: "p3",
        blurb:
          "Facts only — attendance vs 80%, gaps, tasks, applications, interviews. Shows 'needs review'.",
      },
      {
        id: "grad-report",
        label: "Graduation report builder",
        icon: ScrollText,
        priority: "p3",
        blurb:
          "A before-and-after summary drafted from verified data; CSM reviews & edits before Week 12.",
      },
      {
        id: "add-support",
        label: "Additional support case",
        icon: HeartHandshake,
        priority: "p3",
        blurb:
          "Eligibility pack for management, then a 3-month tracking mode keeping the group open.",
      },
      {
        id: "offboarding",
        label: "Offboarding checklist",
        icon: DoorOpen,
        priority: "p3",
        blurb:
          "Graduation checklist ending in a final status, next owner and final follow-up date.",
      },
      {
        id: "consent",
        label: "Consent & growth panel",
        icon: Megaphone,
        priority: "p3",
        blurb:
          "Consent records, upsell signals (blocked for Yellow/Red), referrals with the 1.5% reward.",
      },
    ],
  },
  {
    id: "leadership",
    name: "Leadership & Ops",
    icon: ShieldCheck,
    accent: "var(--ink)",
    who: "Ops Lead · Head of CSMs · VA",
    blurb: "The command center — onboarding, team management and team-wide oversight.",
    features: [
      {
        id: "onboard-people",
        label: "Onboard students & team",
        icon: Sparkles,
        priority: "p1",
        blurb:
          "Create real accounts for students, coaches and CSMs; welcome email goes out automatically.",
      },
      {
        id: "saved-views",
        label: "Saved views",
        icon: Filter,
        priority: "oversight",
        blurb:
          "One-click filters: Week 7 calls, Yellow without a recovery plan, payments overdue, no reply in 48h.",
      },
      {
        id: "caseload",
        label: "Caseload by phase",
        icon: Layers,
        priority: "oversight",
        blurb:
          "Students grouped by journey phase: onboarding, CV/LinkedIn, applications, interviews, final stretch.",
      },
      {
        id: "head-csm",
        label: "Head of CSMs dashboard",
        icon: BarChart3,
        priority: "oversight",
        blurb:
          "Team-wide calls on time, follow-ups/week, the 5-min & 24-h standards, open plans, pending approvals.",
      },
      {
        id: "weekly",
        label: "Weekly summary",
        icon: CalendarDays,
        priority: "oversight",
        blurb: "An automatic summary per CSM and a team rollup, with a copy-to-clipboard button.",
      },
    ],
  },
];

export const ALL_FEATURES = WORKSPACES.flatMap((w) => w.features);
export const PRIORITY_FILTERS: Priority[] = ["p1", "p2", "p3", "oversight"];
