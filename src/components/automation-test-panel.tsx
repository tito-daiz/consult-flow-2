/**
 * Automation test panel — admin-only, clearly labelled as a test.
 *
 * Two staging-only tools:
 * 1. Simulate enrolment — runs the same onboarding logic the CRM webhook
 *    will call in production.
 * 2. Advance date — shifts a student's weekStartedDate by N days so a
 *    rehearsal can simulate "a week passed", a 48-hour gap, or a 10-day
 *    stall without waiting in real time.
 *
 * Both hidden in production (VITE_ENV=production).
 */

import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { X, FlaskConical, ArrowRight, Check, CalendarClock } from "lucide-react";
import { useStore } from "@/lib/store";
import { advanceStudentDateFn } from "@/lib/data-write.functions";
import { toast } from "sonner";
import type { OnboardingResult } from "@/lib/onboarding";

export function AutomationTestPanel({ onClose }: { onClose: () => void }) {
  const { simulateEnrollment, state, invalidateAll } = useStore();
  const [result, setResult] = useState<OnboardingResult | null>(null);
  const [dateStudentId, setDateStudentId] = useState("");
  const [dateDays, setDateDays] = useState(7);
  const advanceDate = useServerFn(advanceStudentDateFn);

  const handleRun = async (): Promise<void> => {
    const res = await simulateEnrollment();
    setResult(res);
  };

  const handleAdvance = async (): Promise<void> => {
    if (!dateStudentId) {
      toast.error("Pick a student first.");
      return;
    }
    try {
      await advanceDate({ data: { studentId: dateStudentId, days: dateDays } });
      toast.success(`Week start moved by ${dateDays > 0 ? "+" : ""}${dateDays} day(s).`);
      void invalidateAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not advance date.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-foreground/40 p-5 py-10">
      <div className="card-shadow w-full max-w-[560px] rounded-[14px] border border-border bg-card p-6 sm:p-8">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              <FlaskConical
                className="h-[18px] w-[18px] text-muted-foreground"
                strokeWidth={1.75}
              />
              <span className="section-label">STAGING TOOLS</span>
            </div>
            <h2 className="mt-1 font-display text-[24px] font-extrabold leading-tight text-foreground">
              Rehearsal tools
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-[6px] border border-border p-2 text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
            aria-label="Close"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* Tool 1: Simulate enrolment */}
        <div className="mt-5">
          <div className="flex items-center gap-2">
            <FlaskConical className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
            <h3 className="text-[15px] font-semibold text-foreground">Simulate enrolment</h3>
          </div>
          <p className="mt-1.5 text-[14px] text-muted-foreground">
            Runs the same onboarding logic the CRM webhook will call: coach assignment by capacity,
            Week 1 start date (next Monday), onboarding status, and the CRM event.
          </p>
          <button onClick={handleRun} className="btn-primary mt-3 w-full">
            Run simulation
            <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </button>
          {result && (
            <div className="mt-3 rounded-[8px] border border-border bg-card p-4">
              <div className="flex items-center gap-2">
                <Check
                  className="h-[18px] w-[18px]"
                  strokeWidth={1.75}
                  style={{ color: "var(--signal)" }}
                />
                <span className="text-[15px] font-semibold text-foreground">
                  {result.duplicate
                    ? "Student already exists (dedup — no action taken)"
                    : result.waiting
                      ? "Student created — waiting for coach"
                      : "Student created"}
                </span>
              </div>
              <div className="mt-2 space-y-1 text-[14px] text-muted-foreground">
                {result.coachName && (
                  <div>
                    <span className="font-medium text-foreground">Coach:</span> {result.coachName}
                  </div>
                )}
                {result.csmName && (
                  <div>
                    <span className="font-medium text-foreground">CSM:</span> {result.csmName}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <hr className="my-5 border-border" />

        {/* Tool 2: Advance date */}
        <div>
          <div className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
            <h3 className="text-[15px] font-semibold text-foreground">Advance student date</h3>
          </div>
          <p className="mt-1.5 text-[14px] text-muted-foreground">
            Shift a student&apos;s week-start date by N days. Use +7 to simulate a week passing, +10
            to trigger the &ldquo;behind&rdquo; message, or -3 to rewind. This drives the
            stalled-stage, no-activity, and &ldquo;behind&rdquo; alerts without waiting in real
            time.
          </p>
          <div className="mt-3 flex flex-col gap-2">
            <select
              value={dateStudentId}
              onChange={(e) => setDateStudentId(e.target.value)}
              className="rounded-[6px] border border-border bg-card px-3 py-2 text-[14px] text-foreground"
            >
              <option value="">Pick a student…</option>
              {state.students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={dateDays}
                onChange={(e) => setDateDays(Number(e.target.value))}
                className="w-24 rounded-[6px] border border-border bg-card px-3 py-2 text-[14px] text-foreground"
              />
              <span className="text-[14px] text-muted-foreground">days (+ or −)</span>
              <button onClick={handleAdvance} className="btn-secondary ml-auto">
                Apply
              </button>
            </div>
          </div>
        </div>

        <p className="mt-5 text-[13px] text-muted-foreground">
          These tools are for staging only. In production they are hidden and the CRM automation
          handles enrolment and scheduling automatically.
        </p>
      </div>
    </div>
  );
}
