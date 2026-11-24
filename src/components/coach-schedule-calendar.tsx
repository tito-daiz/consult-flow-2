import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, List, Calendar } from "lucide-react";
import { cn } from "@/lib/utils";
import { coachUpcomingCalls, callPrep } from "@/lib/coach-queue";

/**
 * List/Calendar toggle + month-grid calendar view for the coach Schedule tab.
 * Kept in its own module so coach-workspace.tsx stays focused.
 */

export function ViewToggle({
  viewMode,
  setViewMode,
}: {
  viewMode: "list" | "calendar";
  setViewMode: (v: "list" | "calendar") => void;
}) {
  return (
    <div className="flex items-center gap-1 rounded-[6px] border border-border p-1">
      <button
        onClick={() => setViewMode("list")}
        className={cn(
          "flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 text-[12px] font-medium transition-colors",
          viewMode === "list"
            ? "bg-secondary text-foreground"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        <List className="h-3.5 w-3.5" strokeWidth={1.75} />
        List
      </button>
      <button
        onClick={() => setViewMode("calendar")}
        className={cn(
          "flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 text-[12px] font-medium transition-colors",
          viewMode === "calendar"
            ? "bg-secondary text-foreground"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        <Calendar className="h-3.5 w-3.5" strokeWidth={1.75} />
        Calendar
      </button>
    </div>
  );
}

export function CalendarView({
  upcoming,
  openStudent,
  renderCallCard,
}: {
  upcoming: ReturnType<typeof coachUpcomingCalls>;
  openStudent: (id: string) => void;
  renderCallCard: (c: (typeof upcoming)[number]) => React.ReactNode;
}) {
  const [month, setMonth] = useState(() => {
    const first = upcoming[0];
    if (first) {
      const d = new Date(first.at);
      return new Date(d.getFullYear(), d.getMonth(), 1);
    }
    return new Date();
  });
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const callsByDate = useMemo(() => {
    const map: Record<string, typeof upcoming> = {};
    for (const c of upcoming) {
      const d = new Date(c.at);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      (map[key] ??= []).push(c);
    }
    return map;
  }, [upcoming]);

  const year = month.getFullYear();
  const m = month.getMonth();
  const firstDay = new Date(year, m, 1);
  const daysInMonth = new Date(year, m + 1, 0).getDate();
  const startOffset = firstDay.getDay();
  const now = new Date();
  const todayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;

  const monthLabel = month.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });

  const selectedCalls = selectedKey ? callsByDate[selectedKey] : null;
  const selectedDay = selectedKey
    ? new Date(year, m, parseInt(selectedKey.split("-")[2] ?? "1"))
    : null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-[18px] font-bold text-foreground">{monthLabel}</h2>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setMonth(new Date(year, m - 1, 1))}
            className="rounded-[6px] border border-border p-1.5 text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
          </button>
          <button
            onClick={() => setMonth(new Date(year, m + 1, 1))}
            className="rounded-[6px] border border-border p-1.5 text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
          <div key={i} className="pb-1 text-center text-[12px] font-medium text-muted-foreground">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {Array.from({ length: startOffset }).map((_, i) => (
          <div key={`pad-${i}`} className="aspect-square" />
        ))}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1;
          const key = `${year}-${m}-${day}`;
          const calls = callsByDate[key];
          const isToday = key === todayKey;
          const isSelected = key === selectedKey;
          return (
            <button
              key={day}
              onClick={() => (calls?.length ? setSelectedKey(isSelected ? null : key) : null)}
              disabled={!calls?.length}
              className={cn(
                "flex aspect-square flex-col items-center justify-center rounded-[8px] border text-[13px] tabular-nums transition-colors",
                calls?.length
                  ? "cursor-pointer border-primary/40 bg-primary/10 hover:bg-primary/20"
                  : "cursor-default border-border/60 text-muted-foreground/50",
                isToday && "ring-1 ring-primary",
                isSelected && "border-primary bg-primary/25",
              )}
            >
              <span className={cn("font-medium", calls?.length ? "text-foreground" : "")}>
                {day}
              </span>
              {calls?.length ? (
                <span className="mt-1 flex gap-0.5">
                  {Array.from({ length: Math.min(calls.length, 3) }).map((_, dot) => (
                    <span key={dot} className="h-1 w-1 rounded-full bg-primary" />
                  ))}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {upcoming.length === 0 && (
        <p className="pt-2 text-sm text-muted-foreground">No upcoming coaching calls scheduled.</p>
      )}

      {selectedCalls && selectedDay ? (
        <div className="space-y-3 pt-2">
          <h3 className="font-display text-[16px] font-bold text-foreground">
            {selectedDay.toLocaleDateString(undefined, {
              weekday: "long",
              month: "short",
              day: "numeric",
            })}
          </h3>
          <div className="space-y-3">{selectedCalls.map((c) => renderCallCard(c))}</div>
        </div>
      ) : null}
    </div>
  );
}

// Re-export for type convenience
export type { callPrep };
