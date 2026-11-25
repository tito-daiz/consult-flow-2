import { Link, useRouterState } from "@tanstack/react-router";
import { Home, BookOpen, Calendar, CreditCard, LifeBuoy, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/portal", label: "Home", icon: Home },
  { to: "/portal/program", label: "Program", icon: BookOpen },
  { to: "/portal/sessions", label: "Sessions", icon: Calendar },
  { to: "/portal/payments", label: "Payments", icon: CreditCard },
  { to: "/portal/support", label: "Support", icon: LifeBuoy },
  { to: "/portal/account", label: "Settings", icon: Settings },
] as const;

export function PortalNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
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
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function PortalNavDesktop() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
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
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
