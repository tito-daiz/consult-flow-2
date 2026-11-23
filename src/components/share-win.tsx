import { useState } from "react";
import { Sparkles } from "lucide-react";
import { useStore } from "@/lib/store";

/**
 * Level 3: "Share a win" — replaces the weekly reflection.
 * Optional, collapsed after submission. Saves to the wins log with full
 * history (the same wins log the CSM-side reads), not a single field.
 * Coaches and CSMs see wins on the student profile page.
 */
export function ShareWin({
  studentId,
  week,
  existing,
}: {
  studentId: string;
  week: number;
  existing?: string | undefined;
}) {
  const { addWin } = useStore();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");

  if (!open) {
    return (
      <div className="rounded-md border border-border bg-background p-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-[18px] w-[18px] text-muted-foreground" strokeWidth={1.75} />
          <span className="text-[14px] font-medium text-foreground">Any win this week? (optional)</span>
        </div>
        <button
          onClick={() => setOpen(true)}
          className="mt-3 text-[14px] font-medium text-foreground underline underline-offset-2 transition-colors hover:text-muted-foreground"
        >
          Share a win
        </button>
        {existing && (
          <p className="mt-2 text-[13px] text-muted-foreground">
            Last win: {existing}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-md border border-border bg-background p-4">
      <div className="section-label">SHARE A WIN</div>
      <p className="mt-1 text-[14px] text-muted-foreground">
        A one-line note on what you accomplished this week. We keep every win.
      </p>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={2}
        placeholder="e.g. Sent 5 outreach messages and got 2 replies."
        className="mt-3 w-full rounded-md border border-input bg-card px-3 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
      />
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => {
            if (text.trim()) {
              addWin(studentId, week, text.trim());
              setText("");
              setOpen(false);
            } else {
              setOpen(false);
            }
          }}
          className="btn-primary"
        >
          Save win
        </button>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setText("");
          }}
          className="rounded-[6px] border border-border px-4 py-2.5 text-[14px] font-medium text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
