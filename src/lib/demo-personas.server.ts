// Server-only demo persona data. This never ships to the browser — it's
// imported only by auth.functions.ts (a server function). Keeping the demo
// emails and ids out of the client bundle so they can't be read from the
// published site's source.

export interface DemoPersona {
  id: string;
  name: string;
  email: string;
  role: "student" | "coach" | "head_coach" | "csm" | "head_csm" | "va" | "leadership";
  studentId?: string;
  staffId?: string;
  blurb: string;
}

// Kept as the bridge between a real Cloud login and the demo-data screens:
// the Cloud session is the real auth gate; the email → persona map supplies
// the demo record ids the existing screens read. Removed once screens read
// from Cloud directly.
export const DEMO_PERSONAS: DemoPersona[] = [
  {
    id: "stu-1",
    name: "Alex Rivera",
    email: "alex@student.com",
    role: "student",
    studentId: "stu-1",
    blurb: "Student portal — Week 4, on track",
  },
  {
    id: "stu-4",
    name: "Taylor Kim",
    email: "taylor@student.com",
    role: "student",
    studentId: "stu-4",
    blurb: "Student portal — Week 2, at-risk (Red)",
  },
  {
    id: "stu-6",
    name: "Casey Nguyen",
    email: "casey@student.com",
    role: "student",
    studentId: "stu-6",
    blurb: "Student portal — Week 9, on track (Green)",
  },
  {
    id: "coach-1",
    name: "Maya Chen",
    email: "maya@northouse.co",
    role: "coach",
    staffId: "coach-1",
    blurb: "Coach — sees only assigned students",
  },
  {
    id: "csm-1",
    name: "Priya Patel",
    email: "priya@northouse.co",
    role: "csm",
    staffId: "csm-1",
    blurb: "CSM — monitors at-risk students",
  },
  {
    id: "head-csm-1",
    name: "Farah",
    email: "farah@northouse.co",
    role: "head_csm",
    staffId: "head-csm-1",
    blurb: "Head of CSMs — oversees the CSM team",
  },
  {
    id: "head-csm-2",
    name: "Ahmed",
    email: "ahmed@northouse.co",
    role: "head_csm",
    staffId: "head-csm-2",
    blurb: "Head of CSMs (systems & structure)",
  },
  {
    id: "head-coach-1",
    name: "Ahmed",
    email: "ahmed@northouse.co",
    role: "head_coach",
    staffId: "head-coach-1",
    blurb: "Head Coach — oversees the coaching team",
  },
  {
    id: "leadership",
    name: "Rana",
    email: "ops@northouse.co",
    role: "leadership",
    blurb: "Operations — full Command Center",
  },
];

/** The set of demo email addresses (lowercased) used to block demo logins
 *  in production. */
export const DEMO_EMAILS = new Set(DEMO_PERSONAS.map((p) => p.email.toLowerCase()));
