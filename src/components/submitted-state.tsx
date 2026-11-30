import { useEffect, useState } from "react";
import { MessageSquare, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { HomeworkSubmission } from "@/lib/types";
import { ShareWin } from "@/components/share-win";
import { resultsMetric1Label, resultsMetric2Label } from "@/lib/results";

/**
 * Level 3: the "submitted" state shown on a week page after homework is
 * submitted. Extracted from week-page.tsx to keep that file focused.
 */
export function SubmittedState({
  studentId,
  week,
  hw,
  lastWin,
  onSubmitCheckin,
}: {
  studentId: string;
  week: number;
  hw: HomeworkSubmission | undefined;
  lastWin: string | undefined;
  onSubmitCheckin: (rating: number, m1: number | undefined, m2: number | undefined) => void;
}) {
  const feedbackReady = hw?.reviewStatus === "Feedback ready";
  return (
    <div className="mt-4 space-y-4">
      <div className="flex items-center gap-2 rounded-md border border-border border-l-[3px] border-l-primary bg-card px-4 py-3 text-sm font-medium text-foreground">
        <span
          className="h-2 w-2 shrink-0 rounded-full"
          style={{ backgroundColor: "var(--signal)" }}
          aria-hidden
        />
        Submitted. Your coach will review it within 48 hours.
      </div>

      {feedbackReady ? (
        <div className="rounded-md border border-border bg-background p-4">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: "var(--signal)" }} />
            <span className="text-[13px] font-semibold text-foreground">Feedback ready</span>
          </div>
          {hw?.coachFeedback && (
            <>
              <p className="mt-3 text-[15px] leading-relaxed text-foreground">{hw.coachFeedback}</p>
              {hw.feedbackEditedByName && (
                <p className="mt-1 text-[11px] italic text-muted-foreground">
                  Edited by {hw.feedbackEditedByName}
                </p>
              )}
            </>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
          <span className="h-2 w-2 rounded-full bg-foreground" />
          Submitted — awaiting coach feedback
        </div>
      )}

      {/* Level 3: Share a win — replaces the weekly reflection */}
      <ShareWin studentId={studentId} week={week} existing={lastWin} />

      <CheckIn week={week} onSubmit={onSubmitCheckin} />
    </div>
  );
}

function CheckIn({
  week,
  onSubmit,
}: {
  week: number;
  onSubmit: (rating: number, m1: number | undefined, m2: number | undefined) => void;
}) {
  const [done, setDone] = useState(false);
  const [rating, setRating] = useState<number | null>(null);
  const [metric1, setMetric1] = useState<string>("");
  const [metric2, setMetric2] = useState<string>("");
  const storageKey = `checkin-${week}`;
  const m1Label = resultsMetric1Label();
  const m2Label = resultsMetric2Label();

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      if (localStorage.getItem(storageKey)) setDone(true);
    } catch {
      // ignore
    }
  }, [storageKey]);

  if (done) {
    return (
      <div className="flex items-center gap-2 rounded-md border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
        <span
          className="h-2 w-2 shrink-0 rounded-full"
          style={{ backgroundColor: "var(--signal)" }}
          aria-hidden
        />
        Thanks — your check-in is recorded.
      </div>
    );
  }

  return (
    <div className="rounded-md border border-border bg-background p-4">
      <div className="flex items-center gap-2">
        <MessageSquare className="h-[18px] w-[18px] text-muted-foreground" strokeWidth={1.75} />
        <span className="text-[14px] font-medium text-foreground">
          How did this week go? (optional)
        </span>
      </div>
      <div className="mt-3 flex items-center gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setRating(n)}
            className={cn(
              "h-10 w-10 rounded-[6px] border text-[15px] font-semibold tabular-nums transition-colors",
              rating === n
                ? "border-foreground bg-secondary text-foreground"
                : "border-border text-muted-foreground hover:border-foreground",
            )}
            aria-label={`${n} out of 5`}
          >
            {n}
          </button>
        ))}
      </div>

      {/* Level 3: results numbers (optional, skippable) */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-[13px] text-muted-foreground">{m1Label}</span>
          <input
            type="number"
            min={0}
            inputMode="numeric"
            value={metric1}
            onChange={(e) => setMetric1(e.target.value)}
            placeholder="0"
            className="w-full rounded-md border border-input bg-card px-3 py-2.5 text-[15px] tabular-nums text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[13px] text-muted-foreground">{m2Label} (optional)</span>
          <input
            type="number"
            min={0}
            inputMode="numeric"
            value={metric2}
            onChange={(e) => setMetric2(e.target.value)}
            placeholder="0"
            className="w-full rounded-md border border-input bg-card px-3 py-2.5 text-[15px] tabular-nums text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
          />
        </label>
      </div>

      {rating !== null && (
        <button
          type="button"
          onClick={() => {
            onSubmit(
              rating,
              metric1.trim() === "" ? undefined : Number(metric1),
              metric2.trim() === "" ? undefined : Number(metric2),
            );
            setDone(true);
            try {
              localStorage.setItem(storageKey, String(rating));
            } catch {
              // ignore
            }
          }}
          className="btn-primary mt-4"
        >
          Submit
          <ChevronRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
        </button>
      )}
      <p className="mt-2 text-[13px] text-muted-foreground">
        Skip if you'd rather not — it never blocks your progress.
      </p>
    </div>
  );
}
