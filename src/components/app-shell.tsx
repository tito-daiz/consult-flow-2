import { Link, useNavigate, useRouter } from "@tanstack/react-router";
import { LogOut, Compass, BarChart3, MessageCircle } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { PROGRAM_NAME } from "@/lib/program-data";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const initials = (name: string) =>
  name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const { reset } = useStore();
  const navigate = useNavigate();
  const router = useRouter();

  if (!user) {
    return <div className="min-h-screen bg-background">{children}</div>;
  }

  const isStudent = user.role === "student";

  const handleLogout = () => {
    logout();
    void navigate({ to: "/auth" });
  };

  if (isStudent) {
    return (
      <div className="portal flex min-h-screen flex-col bg-background">
        <header className="sticky top-0 z-30 border-b border-border bg-card">
          <div className="mx-auto flex h-[72px] w-full max-w-[1120px] items-center justify-between px-5 sm:px-6">
            <Link to="/" className="flex items-center gap-2.5">
              <Compass className="h-[20px] w-[20px] text-foreground" strokeWidth={1.75} />
              <span className="font-display text-xl font-extrabold tracking-tight text-foreground">
                {PROGRAM_NAME.replace(" Coaching Program", "")}
              </span>
            </Link>
            <div className="flex items-center gap-3">
              <span className="hidden text-[15px] font-medium text-foreground sm:inline">
                {user.name}
              </span>
              <div
                className="portal-avatar flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold"
                aria-hidden
              >
                {initials(user.name)}
              </div>
              <button
                onClick={handleLogout}
                className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Sign out
              </button>
            </div>
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-border bg-background py-6">
          <div className="mx-auto flex w-full max-w-[1120px] items-center justify-between px-5 text-[13px] text-muted-foreground sm:px-6">
            <span>{PROGRAM_NAME}</span>
            <span>© 2026</span>
          </div>
        </footer>
      </div>
    );
  }

  /* ---------- Operations shell (unchanged visual language) ---------- */
  const isOps = user.role === "leadership" || user.role === "coach" || user.role === "csm";

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground"
              aria-hidden
            >
              <Compass className="h-5 w-5" />
            </div>
            <div className="leading-none">
              <div className="font-display text-lg font-semibold tracking-tight text-foreground">
                Ascend
              </div>
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
                {isOps ? "Operations" : "Student Portal"}
              </div>
            </div>
          </Link>

          <nav className="flex items-center gap-1">
            {isOps && (
              <>
                {user.role === "leadership" && (
                  <NavLink
                    to="/ops"
                    label="Command Center"
                    icon={<BarChart3 className="h-4 w-4" />}
                  />
                )}
                {(user.role === "coach" || user.role === "csm") && (
                  <NavLink
                    to="/ops"
                    label="My Students"
                    icon={<MessageCircle className="h-4 w-4" />}
                  />
                )}
              </>
            )}
            <div className="ml-2 flex items-center gap-3 border-l border-border pl-3">
              <div className="hidden text-right sm:block">
                <div className="text-xs font-medium text-foreground">{user.name}</div>
                <div className="text-[10px] capitalize text-muted-foreground">{user.role}</div>
              </div>
              <div
                className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground"
                aria-hidden
              >
                {user.name.slice(0, 1)}
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </div>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8">{children}</main>
      <footer className="border-t border-border py-4">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 text-[11px] text-muted-foreground">
          <span>Ascend Coaching · 12-week student portal</span>
          <button
            onClick={() => {
              reset();
              router.invalidate();
            }}
            className="rounded px-2 py-0.5 transition-colors hover:text-foreground"
          >
            Reset demo data
          </button>
        </div>
      </footer>
    </div>
  );
}

function NavLink({ to, label, icon }: { to: string; label: string; icon: ReactNode }) {
  return (
    <Link
      to={to}
      className={cn(
        "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground",
        "data-[status=active]:bg-secondary data-[status=active]:text-foreground",
      )}
      activeProps={{ "data-status": "active" }}
    >
      {icon}
      {label}
    </Link>
  );
}
