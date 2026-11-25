import { useState } from "react";
import { ChevronRight, PauseCircle } from "lucide-react";
import type { Student } from "@/lib/types";

/**
 * Pause-request card — the student's self-service pause request flow.
 *
 * Extracted from support-page.tsx so it can be shared between the Support
 * page and the Account settings page (audit item A7 moved it to Account
 * settings). Shows the current pause state (paused / requested / denied) or
 * the request form.
 */
export function PauseRequestCard({
  student,
  csmFirst,
  onRequest,
}: {
  student: Student;
  csmFirst: string;
  onRequest: (id: string, reason: string, resumeDate: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [resumeDate, setResumeDate] = useState("");
  const [sent, setSent] = useState(false);
  const s = student;

  // Already paused (approved)
  if (s.programStatus === "paused" || s.programStatus === "paused_payment") {
    const until = s.pausedUntil
      ? new Date(s.pausedUntil).toLocaleDateString(undefined, { month: "short", day: "numeric" })
      : "a later date";
    return (
      <div className="rounded-[14px] border border-border bg-card p-6">
        <div className="flex items-center gap-2">
          <PauseCircle className="h-[18px] w-[18px] text-foreground" strokeWidth={1.75} />
          <div className="section-label">PROGRAM PAUSED</div>
        </div>
        <p className="mt-3 text-[15px] text-foreground">
          Your program is paused until {until}. {csmFirst} will check in before you restart.
        </p>
      </div>
    );
  }

  // Request sent (awaiting decision)
  if (s.pauseRequest?.status === "request") {
    const resume = new Date(s.pauseRequest.resumeDate).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
    return (
      <div className="rounded-[14px] border border-border bg-card p-6">
        <div className="flex items-center gap-2">
          <PauseCircle className="h-[18px] w-[18px] text-muted-foreground" strokeWidth={1.75} />
          <div className="section-label">PAUSE REQUESTED</div>
        </div>
        <p className="mt-3 text-[15px] text-muted-foreground">
          Request sent. {csmFirst} will review it and get back to you within 1 business day.
        </p>
        <p className="mt-1 text-[13px] tabular-nums text-muted-foreground">
          Requested resume: {resume}
        </p>
      </div>
    );
  }

  // Denied
  if (s.pauseRequest?.status === "denied") {
    return (
      <div className="rounded-[14px] border border-border bg-card p-6">
        <div className="section-label">PAUSE REQUEST</div>
        <p className="mt-3 text-[15px] text-muted-foreground">
          Your pause request wasn't approved this time. {csmFirst} is here to help you keep moving —
          reach out if something's getting in the way.
        </p>
      </div>
    );
  }

  if (sent) {
    return (
      <div className="rounded-[14px] border border-border bg-card p-6">
        <div className="flex items-center gap-2">
          <PauseCircle className="h-[18px] w-[18px] text-muted-foreground" strokeWidth={1.75} />
          <div className="section-label">REQUEST SENT</div>
        </div>
        <p className="mt-3 text-[15px] text-muted-foreground">
          Request sent. {csmFirst} will get back to you within 1 business day.
        </p>
      </div>
    );
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-3 rounded-[14px] border border-border bg-card p-6 text-left transition-colors hover:border-foreground"
      >
        <PauseCircle className="h-[20px] w-[20px] text-muted-foreground" strokeWidth={1.75} />
        <div className="flex-1">
          <div className="text-[15px] font-semibold text-foreground">Pause my program</div>
          <div className="text-[13px] text-muted-foreground">
            Need to step away for a bit? Request a pause here.
          </div>
        </div>
        <ChevronRight className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
      </button>
    );
  }

  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!reason.trim() || !resumeDate) return;
          onRequest(s.id, reason.trim(), resumeDate);
          setSent(true);
        }}
        className="space-y-4"
        noValidate
      >
        <div className="flex items-center gap-2">
          <PauseCircle className="h-[18px] w-[18px] text-foreground" strokeWidth={1.75} />
          <div className="section-label">REQUEST A PAUSE</div>
        </div>
        <p className="text-[15px] text-muted-foreground">
          Tell {csmFirst} why and when you'd like to resume. They'll review it within 1 business
          day.
        </p>
        <div>
          <label className="mb-1 block text-[13px] font-medium text-foreground">Reason</label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Travel for a week, or a busy stretch at work."
            rows={3}
            className="w-full rounded-md border border-input bg-background px-3 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            required
          />
        </div>
        <div>
          <label className="mb-1 block text-[13px] font-medium text-foreground">
            When would you like to resume?
          </label>
          <input
            type="date"
            value={resumeDate}
            onChange={(e) => setResumeDate(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-3 py-2.5 text-[15px] text-foreground focus:border-primary focus:outline-none"
            required
          />
        </div>
        <div className="flex gap-2">
          <button type="submit" className="btn-primary">
            Send request
            <ChevronRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-[6px] border border-border px-4 py-2.5 text-[14px] font-medium text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
