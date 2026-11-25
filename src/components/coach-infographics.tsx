import { cn } from "@/lib/utils";
import { healthCounts } from "@/lib/metrics";
import { TOTAL_WEEKS } from "@/lib/program-data";
import type { Student } from "@/lib/types";
import type { ReviewItem } from "./coach-workspace";

function Empty({ text }: { text: string }) {
  return <div className="py-6 text-center text-sm text-muted-foreground">{text}</div>;
}

/* ---- Roster health strip ---- */

export function HealthStrip({ students }: { students: Student[] }) {
  const hc = healthCounts(students);
  const paused = students.filter((s) => s.programStatus === "paused").length;
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
      <StripItem dot="filled" color="var(--signal)" label="Green" value={hc.green} />
      <StripItem dot="hollow" label="Yellow" value={hc.yellow} />
      <StripItem dot="filled" color="var(--danger)" label="Red" value={hc.red} bold />
      {paused > 0 && <StripItem dot="hollow" label="Paused" value={paused} muted />}
    </div>
  );
}

function StripItem({
  dot,
  color,
  label,
  value,
  bold,
  muted,
}: {
  dot: "filled" | "hollow";
  color?: string;
  label: string;
  value: number;
  bold?: boolean;
  muted?: boolean;
}) {
  return (
    <div className="inline-flex items-center gap-2 text-[13px]">
      <span
        className="h-2 w-2 rounded-full"
        style={
          dot === "filled"
            ? { backgroundColor: color }
            : { border: "2px solid var(--muted-foreground)" }
        }
        aria-hidden
      />
      <span
        className={cn(
          "tabular-nums",
          bold ? "font-bold uppercase" : "font-medium",
          muted ? "text-muted-foreground" : "text-foreground",
        )}
      >
        {value} {label}
      </span>
    </div>
  );
}

/* ---- Weeks distribution mini-bar ---- */

export function WeeksDistribution({ students }: { students: Student[] }) {
  const counts = Array.from({ length: TOTAL_WEEKS }, () => 0);
  for (const s of students) {
    if (s.programStatus !== "paused" && s.currentWeek >= 1 && s.currentWeek <= TOTAL_WEEKS) {
      const idx = s.currentWeek - 1;
      if (counts[idx] !== undefined) counts[idx]++;
    }
  }
  const max = Math.max(...counts, 1);
  const maxH = 56;
  return (
    <div className="flex items-end gap-1">
      {counts.map((c: number, i: number) => (
        <div key={i} className="flex flex-1 flex-col items-center gap-1">
          <span className="text-[12px] leading-none tabular-nums text-muted-foreground">
            {c > 0 ? c : ""}
          </span>
          <div
            className="w-full rounded-[2px] bg-foreground"
            style={{
              height: c > 0 ? Math.max((c / max) * maxH, 6) : 2,
              opacity: c > 0 ? 1 : 0.15,
            }}
            aria-hidden
          />
          <span className="text-[12px] leading-none tabular-nums text-muted-foreground">
            {i + 1}
          </span>
        </div>
      ))}
    </div>
  );
}

/* ---- Feedback turnaround gauge ---- */

export function FeedbackGauge({ review }: { review: ReviewItem[] }) {
  const normal = review.filter((r) => r.due.state === "normal").length;
  const urgent = review.filter((r) => r.due.state === "urgent").length;
  const overdue = review.filter((r) => r.due.state === "overdue").length;
  const total = review.length;

  if (total === 0) {
    return <Empty text="All reviews within the 48-hour promise." />;
  }

  return (
    <div className="space-y-3">
      <div className="flex h-2.5 w-full overflow-hidden rounded-[2px] bg-secondary">
        {normal > 0 && (
          <div
            className="h-full"
            style={{ width: `${(normal / total) * 100}%`, backgroundColor: "var(--signal)" }}
          />
        )}
        {urgent > 0 && (
          <div className="h-full bg-foreground" style={{ width: `${(urgent / total) * 100}%` }} />
        )}
        {overdue > 0 && (
          <div
            className="h-full"
            style={{ width: `${(overdue / total) * 100}%`, backgroundColor: "var(--danger)" }}
          />
        )}
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        <GaugeLegend color="var(--signal)" label="On time" value={normal} />
        <GaugeLegend color="var(--foreground)" label="Due soon" value={urgent} />
        <GaugeLegend color="var(--danger)" label="Overdue" value={overdue} />
      </div>
    </div>
  );
}

function GaugeLegend({ color, label, value }: { color: string; label: string; value: number }) {
  const isOverdue = color === "var(--danger)";
  return (
    <div className="inline-flex items-center gap-1.5 text-[13px]">
      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} aria-hidden />
      <span
        className={cn(
          "tabular-nums",
          isOverdue ? "font-semibold text-[var(--danger)]" : "font-medium text-muted-foreground",
        )}
      >
        {value} {label}
      </span>
    </div>
  );
}
