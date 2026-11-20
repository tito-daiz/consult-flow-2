import { useState } from "react";
import { MessageSquare } from "lucide-react";

/**
 * Level 3: Weekly reflection component.
 * A short, optional note the student writes after submitting homework,
 * tied to their goal. Stored on the homework entry as `weeklyReflection`.
 */
export function WeeklyReflection({
  existing,
  onSave,
}: {
  existing: string | undefined;
  onSave: (reflection: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(existing ?? "");
  const [saved, setSaved] = useState(!!existing);

  if (saved && existing && !open) {
    return (
      <div className="rounded-md border border-border bg-background p-4">
        <div className="section-label">YOUR REFLECTION</div>
        <p className="mt-2 text-[15px] leading-relaxed text-foreground">{existing}</p>
        <button
          onClick={() => {
            setText(existing);
            setOpen(true);
            setSaved(false);
          }}
          className="mt-3 text-[13px] text-muted-foreground underline underline-offset-2 transition-colors hover:text-foreground"
        >
          Edit your reflection
        </button>
      </div>
    );
  }

  if (!open) {
    return (
      <div className="rounded-md border border-border bg-background p-4">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-[18px] w-[18px] text-muted-foreground" strokeWidth={1.75} />
          <span className="text-[14px] font-medium text-foreground">
            What did you achieve this week toward your goal? (optional)
          </span>
        </div>
        <button
          onClick={() => setOpen(true)}
          className="mt-3 text-[14px] font-medium text-foreground underline underline-offset-2 transition-colors hover:text-muted-foreground"
        >
          Write a reflection
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-md border border-border bg-background p-4">
      <div className="section-label">YOUR REFLECTION</div>
      <p className="mt-1 text-[14px] text-muted-foreground">
        A one-line note on what you accomplished toward your goal this week.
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
              onSave(text);
              setSaved(true);
              setOpen(false);
            } else {
              setOpen(false);
            }
          }}
          className="btn-primary"
        >
          Save reflection
        </button>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setText(existing ?? "");
          }}
          className="rounded-[6px] border border-border px-4 py-2.5 text-[14px] font-medium text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
