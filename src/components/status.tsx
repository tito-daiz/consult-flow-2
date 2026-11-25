import { cn } from "@/lib/utils";
import { Pause } from "lucide-react";
import type { WeekStatus, HealthStatus } from "@/lib/types";

const WEEK_STATUS_DOT: Record<WeekStatus, string> = {
  "Ready to Book": "bg-foreground",
  "Call Booked": "bg-foreground",
  "Homework Open": "",
  "Homework Submitted": "bg-foreground",
  Complete: "bg-success",
};

const WEEK_STATUS_LABEL: Record<WeekStatus, string> = {
  "Ready to Book": "Book your call",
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

/**
 * Health status badge — dot + label + reason.
 * Green: filled Signal dot + "Green"
 * Amber: hollow circle (2px secondary border) + "Amber"
 * Red: filled var(--danger) dot + "RED" bold uppercase (internal-only alert colour)
 * Status never relies on colour alone: the label + reason always follow.
 */
export function HealthBadge({
  status,
  reason,
  size = "md",
}: {
  status: HealthStatus;
  reason?: string;
  size?: "sm" | "md";
}) {
  if (status === "Green") {
    return (
      <span className="inline-flex items-center gap-2 text-[13px] font-medium text-foreground">
        <span
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: "var(--signal)" }}
          aria-hidden
        />
        {size === "md" ? "Green" : "G"}
        {reason && <span className="font-normal text-muted-foreground">— {reason}</span>}
      </span>
    );
  }
  if (status === "Yellow") {
    return (
      <span className="inline-flex items-center gap-2 text-[13px] font-medium text-foreground">
        <span
          className="h-2 w-2 rounded-full"
          style={{ border: "2px solid var(--muted-foreground)" }}
          aria-hidden
        />
        {size === "md" ? "Yellow" : "Y"}
        {reason && <span className="font-normal text-muted-foreground">— {reason}</span>}
      </span>
    );
  }
  if (status === "Paused") {
    return (
      <span className="inline-flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
        <Pause
          className="h-3.5 w-3.5"
          strokeWidth={2}
          style={{ color: "var(--muted-foreground)" }}
          aria-hidden
        />
        {size === "md" ? "Paused" : "P"}
        {reason && <span className="font-normal">— {reason}</span>}
      </span>
    );
  }
  // Red
  return (
    <span className="inline-flex items-center gap-2 text-[13px] font-bold uppercase text-foreground">
      <span
        className="h-2 w-2 rounded-full"
        style={{ backgroundColor: "var(--danger)" }}
        aria-hidden
      />
      {size === "md" ? "RED" : "R"}
      {reason && <span className="font-normal normal-case text-muted-foreground">— {reason}</span>}
    </span>
  );
}
