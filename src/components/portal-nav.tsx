import { Link, useRouterState } from "@tanstack/react-router";
import { Home, BookOpen, Calendar, CreditCard, LifeBuoy, Settings, Languages } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";

const NAV = [
  { to: "/portal", labelKey: "nav.home", icon: Home },
  { to: "/portal/program", labelKey: "nav.program", icon: BookOpen },
  { to: "/portal/sessions", labelKey: "nav.sessions", icon: Calendar },
  { to: "/portal/payments", labelKey: "nav.payments", icon: CreditCard },
  { to: "/portal/support", labelKey: "nav.support", icon: LifeBuoy },
  { to: "/portal/account", labelKey: "nav.settings", icon: Settings },
] as const;

export function PortalNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { t, toggle, lang } = useI18n();
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card md:hidden"
      aria-label="Portal navigation"
    >
      <div className="mx-auto flex max-w-[1120px] items-stretch justify-between px-2">
        {NAV.map((item) => {
          const active =
            item.to === "/portal" ? pathname === "/portal" : pathname.startsWith(item.to);
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors",
                active ? "text-foreground" : "text-muted-foreground",
              )}
            >
              <Icon className="h-5 w-5" strokeWidth={1.75} />
              {t(item.labelKey)}
            </Link>
          );
        })}
        <button
          onClick={toggle}
          className="flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          aria-label={t("nav.language")}
        >
          <Languages className="h-5 w-5" strokeWidth={1.75} />
          {lang === "en" ? "ع" : "EN"}
        </button>
      </div>
    </nav>
  );
}

export function PortalNavDesktop() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { t, toggle, lang } = useI18n();
  return (
    <nav className="hidden md:flex md:items-center md:gap-1" aria-label="Portal navigation">
      {NAV.map((item) => {
        const active =
          item.to === "/portal" ? pathname === "/portal" : pathname.startsWith(item.to);
        const Icon = item.icon;
        return (
          <Link
            key={item.to}
            to={item.to}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
              active
                ? "bg-secondary text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="h-4 w-4" strokeWidth={1.75} />
            {t(item.labelKey)}
          </Link>
        );
      })}
      <button
        onClick={toggle}
        className="ml-2 flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        aria-label={t("nav.language")}
      >
        <Languages className="h-4 w-4" strokeWidth={1.75} />
        {lang === "en" ? "العربية" : "English"}
      </button>
    </nav>
  );
}
