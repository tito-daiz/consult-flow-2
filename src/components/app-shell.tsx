import { Link, useNavigate } from "@tanstack/react-router";
import { Compass, BarChart3, MessageCircle, Languages } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { PROGRAM_NAME } from "@/lib/program-data";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { countUnreadFor } from "@/lib/messages";

const initials = (name: string) =>
  name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const { getStudent } = useStore();

  // Unread in-portal messages for the signed-in student.
  const unreadCount =
    user?.role === "student" && user.studentId
      ? countUnreadFor(getStudent(user.studentId)?.messages, user.id)
      : 0;

  if (!user) {
    return <div className="min-h-screen bg-background">{children}</div>;
  }

  const isStudent = user.role === "student";
  const isOps = user.role === "leadership" || user.role === "coach" || user.role === "csm";

  const handleLogout = () => {
    logout();
    void navigate({ to: "/auth" });
  };

  if (isStudent) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <header className="sticky top-0 z-30 border-b border-border bg-card">
          <div className="mx-auto flex h-[72px] w-full max-w-[1120px] items-center justify-between px-5 sm:px-6">
            <Link to="/" className="flex items-center gap-2.5">
              <Compass className="h-[20px] w-[20px] text-foreground" strokeWidth={1.75} />
              <span className="font-display text-xl font-extrabold tracking-tight text-foreground">
                {PROGRAM_NAME}
              </span>
            </Link>
            <nav className="hidden items-center gap-1 sm:flex">
              <StudentNavLink to="/portal" label={t("nav.home")} />
              <StudentNavLink to="/portal/program" label={t("nav.program")} />
              <StudentNavLink to="/portal/sessions" label={t("nav.sessions")} />
              <StudentNavLink
                to="/portal/support"
                label={t("nav.support")}
                badge={unreadCount > 0 ? unreadCount : undefined}
              />
            </nav>
            <div className="flex items-center gap-3">
              <LanguageToggle variant="desktop" />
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
                className="text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {t("common.signOut")}
              </button>
            </div>
          </div>
        </header>
        <main className="flex-1 pb-20 sm:pb-0">{children}</main>
        <footer className="hidden border-t border-border bg-background py-6 sm:block">
          <div className="mx-auto flex w-full max-w-[1120px] items-center justify-between px-5 text-[13px] text-muted-foreground sm:px-6">
            <span>{PROGRAM_NAME}</span>
            <span>© 2026</span>
          </div>
        </footer>
        {/* Mobile bottom nav */}
        <nav className="fixed bottom-0 left-0 right-0 z-30 flex items-center border-t border-border bg-card sm:hidden">
          <StudentNavLink to="/portal" label={t("nav.home")} />
          <StudentNavLink to="/portal/program" label={t("nav.program")} />
          <StudentNavLink to="/portal/sessions" label={t("nav.sessions")} />
          <StudentNavLink
            to="/portal/support"
            label={t("nav.support")}
            badge={unreadCount > 0 ? unreadCount : undefined}
          />
          <LanguageToggle variant="mobile" />
        </nav>
      </div>
    );
  }

  /* ---------- Operations shell ---------- */
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-card">
        <div className="mx-auto flex h-[72px] w-full max-w-[1120px] items-center justify-between px-5 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <Compass className="h-[20px] w-[20px] text-foreground" strokeWidth={1.75} />
            <span className="font-display text-xl font-extrabold tracking-tight text-foreground">
              {PROGRAM_NAME}
            </span>
            <span className="ml-1 hidden text-[12px] font-medium uppercase tracking-[0.08em] text-muted-foreground sm:inline">
              {t("common.operations")}
            </span>
          </Link>

          <nav className="flex items-center gap-1">
            {user.role === "leadership" && (
              <NavLink
                to="/ops"
                label={t("common.operations")}
                icon={<BarChart3 className="h-4 w-4" strokeWidth={1.75} />}
              />
            )}
            {(user.role === "coach" || user.role === "csm") && (
              <NavLink
                to="/ops"
                label={t("nav.home")}
                icon={<MessageCircle className="h-4 w-4" strokeWidth={1.75} />}
              />
            )}
            <div className="ml-2 flex items-center gap-3 border-l border-border pl-3">
              <div className="hidden text-right sm:block">
                <div className="text-[13px] font-medium text-foreground">{user.name}</div>
                <div className="text-[11px] capitalize text-muted-foreground">{user.role}</div>
              </div>
              <div
                className="portal-avatar flex h-9 w-9 items-center justify-center rounded-full text-[13px] font-semibold"
                aria-hidden
              >
                {initials(user.name)}
              </div>
              <button
                onClick={handleLogout}
                className="text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {t("common.signOut")}
              </button>
            </div>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1120px] flex-1 px-5 py-8 sm:px-6">{children}</main>
      <footer className="border-t border-border bg-background py-6">
        <div className="mx-auto flex w-full max-w-[1120px] items-center justify-between px-5 text-[13px] text-muted-foreground sm:px-6">
          <span>{PROGRAM_NAME}</span>
          <span>© 2026</span>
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
        "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
        "data-[status=active]:bg-secondary data-[status=active]:text-foreground",
      )}
      activeProps={{ "data-status": "active" }}
    >
      {icon}
      {label}
    </Link>
  );
}

function StudentNavLink({
  to,
  label,
  badge,
}: {
  to: string;
  label: string;
  badge?: number | undefined;
}) {
  return (
    <Link
      to={to}
      className={cn(
        "relative flex flex-1 items-center justify-center px-2 py-3 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground",
        "data-[status=active]:text-foreground data-[status=active]:bg-secondary/60",
      )}
      activeProps={{ "data-status": "active" }}
    >
      {label}
      {badge !== undefined && badge > 0 && (
        <span className="absolute right-2 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-foreground sm:right-1 sm:top-1">
          {badge > 9 ? "9+" : badge}
        </span>
      )}
    </Link>
  );
}

function LanguageToggle({ variant }: { variant: "desktop" | "mobile" }) {
  const { toggle, lang } = useI18n();
  if (variant === "mobile") {
    return (
      <button
        onClick={toggle}
        className="flex flex-1 flex-col items-center justify-center gap-0.5 py-3 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
        aria-label={lang === "en" ? "العربية" : "English"}
      >
        <Languages className="h-5 w-5" strokeWidth={1.75} />
        {lang === "en" ? "ع" : "EN"}
      </button>
    );
  }
  return (
    <button
      onClick={toggle}
      className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      aria-label={lang === "en" ? "العربية" : "English"}
    >
      <Languages className="h-4 w-4" strokeWidth={1.75} />
      {lang === "en" ? "العربية" : "English"}
    </button>
  );
}
