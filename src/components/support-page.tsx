import { useState } from "react";
import { MessageSquare, Mail, ChevronRight, FileText, Download, PauseCircle } from "lucide-react";
import { useStore } from "@/lib/store";
import { WEEK_CONTENT } from "@/lib/program-data";
import { weekLocked } from "@/lib/metrics";
import { publicConfig } from "@/lib/config";
import { cn } from "@/lib/utils";

const initials = (name: string) =>
  name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");

export function SupportPage({ studentId }: { studentId: string }) {
  const { getStudent, state, requestPause } = useStore();
  const student = getStudent(studentId);
  if (!student) return <div className="text-muted-foreground">Student not found.</div>;

  const coach = state.staff.find((s) => s.id === student.coachId);
  const csm = state.staff.find((s) => s.id === student.csmId);
  const csmFirst = csm?.name.split(" ")[0] ?? "your CSM";

  // Resources library — derived from WEEK_CONTENT, grouped by week, unlocked weeks only
  const resources = WEEK_CONTENT.filter((w) => !weekLocked(student, w.week)).flatMap((w) => {
    const items: { week: number; label: string; type: string }[] = [];
    for (const m of w.materials ?? [])
      items.push({ week: w.week, label: m.label, type: "Download" });
    for (const r of w.resources) items.push({ week: w.week, label: r.label, type: r.type });
    return items;
  });

  return (
    <div className="mx-auto w-full max-w-[1120px] px-5 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="font-display text-[28px] font-extrabold leading-tight text-foreground sm:text-[32px]">
          Support
        </h1>
        <p className="mt-1.5 text-[15px] text-muted-foreground">
          Your coach, your CSM, and your resources — all in one place.
        </p>
      </div>

      <div className="space-y-6">
        {/* Coach */}
        <div className="rounded-[14px] border border-border bg-card p-6">
          <div className="section-label">YOUR COACH</div>
          <div className="mt-4 flex items-center gap-3">
            <div className="portal-avatar flex h-11 w-11 items-center justify-center rounded-full text-sm font-semibold">
              {coach ? initials(coach.name) : "—"}
            </div>
            <div>
              <div className="font-display text-lg font-bold leading-tight text-foreground">
                {coach?.name}
              </div>
              <div className="text-[13px] text-muted-foreground">Coach</div>
            </div>
          </div>
          {coach && (
            <a
              href={`mailto:${coach.email}`}
              className="mt-3 inline-flex items-center gap-1.5 text-[14px] text-foreground underline underline-offset-2 hover:text-muted-foreground"
            >
              <Mail className="h-3.5 w-3.5" strokeWidth={1.75} />
              {coach.email}
            </a>
          )}
        </div>

        {/* CSM */}
        <div className="rounded-[14px] border border-border bg-card p-6">
          <div className="section-label">YOUR CUSTOMER SUCCESS MANAGER</div>
          <div className="mt-4 flex items-center gap-3">
            <div className="portal-avatar flex h-11 w-11 items-center justify-center rounded-full text-sm font-semibold">
              {csm ? initials(csm.name) : "—"}
            </div>
            <div>
              <div className="font-display text-lg font-bold leading-tight text-foreground">
                {csm?.name}
              </div>
              <div className="text-[13px] text-muted-foreground">Customer Success Manager</div>
            </div>
          </div>
          {csm && (
            <a
              href={`mailto:${csm.email}`}
              className="mt-3 inline-flex items-center gap-1.5 text-[14px] text-foreground underline underline-offset-2 hover:text-muted-foreground"
            >
              <Mail className="h-3.5 w-3.5" strokeWidth={1.75} />
              {csm.email}
            </a>
          )}
          <p className="mt-3 text-[15px] text-muted-foreground">
            Book a support call any time, whatever week you're on.
          </p>
        </div>

        {/* WhatsApp 1:1 + community group */}
        <a
          href={student.whatsappLink}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-4 rounded-[14px] border border-border bg-card p-6 transition-colors hover:border-foreground"
        >
          <MessageSquare className="h-5 w-5 text-muted-foreground" strokeWidth={1.75} />
          <div className="flex-1">
            <div className="text-[15px] font-semibold text-foreground">
              Message your support team
            </div>
            <div className="text-[13px] text-muted-foreground">1:1 chat with your CSM</div>
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
        </a>
        <a
          href={publicConfig.communityGroupLink}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-4 rounded-[14px] border border-border bg-card p-6 transition-colors hover:border-foreground"
        >
          <MessageSquare className="h-5 w-5 text-muted-foreground" strokeWidth={1.75} />
          <div className="flex-1">
            <div className="text-[15px] font-semibold text-foreground">
              Join the community group
            </div>
            <div className="text-[13px] text-muted-foreground">Your private support channel</div>
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
        </a>

        {/* Pause my program (Level 2) */}
        <PauseRequestCard student={student} csmFirst={csmFirst} onRequest={requestPause} />

        {/* Resources library */}
        <div className="rounded-[14px] border border-border bg-card p-6">
          <div className="section-label">RESOURCES LIBRARY</div>
          {resources.length === 0 ? (
            <p className="mt-4 text-[15px] text-muted-foreground">
              Resources unlock as you progress through the program.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-border">
              {resources.map((r, i) => (
                <div key={`${r.week}-${r.label}-${i}`} className="flex items-center gap-3 py-3">
                  {r.type === "Download" ? (
                    <Download className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                  ) : (
                    <FileText className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                  )}
                  <span className="flex-1 text-[15px] text-foreground">{r.label}</span>
                  <span className="text-[13px] tabular-nums text-muted-foreground">
                    Week {String(r.week).padStart(2, "0")} · {r.type}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function PauseRequestCard({
  student,
  csmFirst,
  onRequest,
}: {
  student: ReturnType<ReturnType<typeof useStore>["getStudent"]>;
  csmFirst: string;
  onRequest: (id: string, reason: string, resumeDate: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [resumeDate, setResumeDate] = useState("");
  const [sent, setSent] = useState(false);
  const s = student!;

  // Already paused (approved)
  if (s.programStatus === "paused") {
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
