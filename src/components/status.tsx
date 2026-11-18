import { cn } from "@/lib/utils";
import type { WeekStatus, HealthStatus } from "@/lib/types";

const WEEK_STATUS_DOT: Record<WeekStatus, string> = {
  "Ready to Book": "bg-foreground",
  "Call Booked": "bg-foreground",
  "Homework Open": "",
  "Homework Submitted": "bg-foreground",
  Complete: "bg-success",
};

const WEEK_STATUS_LABEL: Record<WeekStatus, string> = {
  "Ready to Book": "Ready to book",
  "Call Booked": "Call booked",
  "Homework Open": "Homework open",
  "Homework Submitted": "Submitted",
  Complete: "Complete",
};

export function WeekStatusBadge({ status }: { status: WeekStatus }) {
  return (
    <span className="inline-flex items-center gap-2 text-[13px] text-muted-foreground">
      <span
        className={cn("h-2 w-2 rounded-full", WEEK_STATUS_DOT[status] || "")}
        style={status === "Homework Open" ? { backgroundColor: "var(--signal)" } : undefined}
        aria-hidden
      />
      {WEEK_STATUS_LABEL[status]}
    </span>
  );
}

const HEALTH_DOT: Record<HealthStatus, string> = {
  Green: "bg-success",
  Yellow: "bg-warning",
  Red: "bg-danger",
};

export function HealthBadge({ status, size = "md" }: { status: HealthStatus; size?: "sm" | "md" }) {
  return (
    <span className="inline-flex items-center gap-2 text-[13px] font-medium text-foreground">
      <span className={cn("h-2 w-2 rounded-full", HEALTH_DOT[status])} aria-hidden />
      {size === "md" ? status : status[0]}
    </span>
  );
}
