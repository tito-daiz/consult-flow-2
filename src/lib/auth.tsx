import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type AuthRole = "student" | "coach" | "csm" | "leadership";

export interface AuthUser {
  id: string;
  name: string;
  role: AuthRole;
  email: string;
  studentId?: string | undefined;
  staffId?: string | undefined;
}

export const DEMO_PERSONAS: {
  id: string;
  name: string;
  email: string;
  role: AuthRole;
  studentId?: string | undefined;
  staffId?: string | undefined;
  blurb: string;
}[] = [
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
    id: "leadership",
    name: "Ops Lead",
    email: "ops@northouse.co",
    role: "leadership",
    blurb: "Leadership — full Command Center",
  },
];

const KEY = "ascend-auth-user";

interface AuthCtx {
  user: AuthUser | null;
  ready: boolean;
  login: (persona: (typeof DEMO_PERSONAS)[number]) => void;
  logout: () => void;
}

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setUser(JSON.parse(raw));
    } catch {
      // ignore
    }
    setReady(true);
  }, []);

  const login = (persona: (typeof DEMO_PERSONAS)[number]) => {
    const u: AuthUser = {
      id: persona.id,
      name: persona.name,
      email: persona.email,
      role: persona.role,
      studentId: persona.studentId,
      staffId: persona.staffId,
    };
    setUser(u);
    try {
      localStorage.setItem(KEY, JSON.stringify(u));
    } catch {
      // ignore
    }
  };

  const logout = () => {
    setUser(null);
    try {
      localStorage.removeItem(KEY);
    } catch {
      // ignore
    }
  };

  return <Ctx.Provider value={{ user, ready, login, logout }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
