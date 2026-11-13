import { cn } from "@/lib/utils";
import type { WeekStatus, HealthStatus } from "@/lib/types";

const WEEK_STATUS_STYLE: Record<WeekStatus, { label: string; cls: string }> = {
  "Ready to Book": {
    label: "Ready to book",
    cls: "bg-primary/10 text-primary border-primary/20",
  },
  "Call Booked": {
    label: "Call booked",
    cls: "bg-accent/20 text-accent-foreground border-accent/30",
  },
  "Homework Open": {
    label: "Homework open",
    cls: "bg-warning/15 text-warning-foreground border-warning/25",
  },
  "Homework Submitted": {
    label: "Submitted",
    cls: "bg-secondary text-secondary-foreground border-border",
  },
  Complete: {
    label: "Complete",
    cls: "bg-success/10 text-success border-success/25",
  },
};

export function WeekStatusBadge({ status }: { status: WeekStatus }) {
  const s = WEEK_STATUS_STYLE[status];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
        s.cls,
      )}
    >
      {s.label}
    </span>
  );
}

const HEALTH_STYLE: Record<HealthStatus, { dot: string; cls: string }> = {
  Green: { dot: "bg-success", cls: "text-success" },
  Yellow: { dot: "bg-warning", cls: "text-warning-foreground" },
  Red: { dot: "bg-danger", cls: "text-danger" },
};

export function HealthBadge({ status, size = "md" }: { status: HealthStatus; size?: "sm" | "md" }) {
  const h = HEALTH_STYLE[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full bg-secondary/60 px-2.5 py-0.5 text-[11px] font-semibold",
        h.cls,
      )}
    >
      <span className={cn("h-2 w-2 rounded-full", h.dot)} aria-hidden />
      {size === "md" ? status : status[0]}
    </span>
  );
}
