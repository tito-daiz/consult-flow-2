/**
 * Automation test panel — admin-only, clearly labelled as a test.
 *
 * Runs the exact same `onboardFromGhl()` logic that the CRM webhook will
 * call in production, using a sample payload. Lets leadership test the
 * full onboarding flow (coach assignment by capacity, Week 1 start date,
 * onboarding status, CRM event firing) without a real enrolment.
 *
 * Hidden in production behind an admin flag.
 */

import { useState } from "react";
import { X, FlaskConical, ArrowRight, Check } from "lucide-react";
import { useStore } from "@/lib/store";
import type { OnboardingResult } from "@/lib/onboarding";

export function AutomationTestPanel({ onClose }: { onClose: () => void }) {
  const { simulateEnrollment } = useStore();
  const [result, setResult] = useState<OnboardingResult | null>(null);

  const handleRun = () => {
    const res = simulateEnrollment();
    setResult(res);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-foreground/40 p-5 py-10">
      <div className="card-shadow w-full max-w-[520px] rounded-[14px] border border-border bg-card p-6 sm:p-8">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              <FlaskConical
                className="h-[18px] w-[18px] text-muted-foreground"
                strokeWidth={1.75}
              />
              <span className="section-label">AUTOMATION TEST</span>
            </div>
            <h2 className="mt-1 font-display text-[24px] font-extrabold leading-tight text-foreground">
              Simulate enrolment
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

        <p className="mt-3 text-[15px] text-muted-foreground">
          Runs the same onboarding logic the CRM webhook will call in production:
          coach assignment by capacity, Week 1 start date (next Monday),
          onboarding status, and the <code className="text-foreground">student_onboarded</code>{" "}
          CRM event.
        </p>

        <div className="mt-5 rounded-[8px] border border-border bg-secondary/30 p-4">
          <div className="section-label mb-2">SAMPLE PAYLOAD</div>
          <pre className="overflow-x-auto text-[13px] leading-relaxed text-muted-foreground">
{`{
  "contactId": "con_sim_…",
  "name": "Sim Student N",
  "email": "simN@student.com",
  "phone": "+1 555-0200",
  "program": "Khallek Msaytar",
  "assignedCsmId": "csm-1",
  "whatsappConsent": true,
  "goal": "Land a senior marketing role…"
}`}
          </pre>
        </div>

        <button onClick={handleRun} className="btn-primary mt-5 w-full">
          Run simulation
          <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
        </button>

        {result && (
          <div className="mt-5 rounded-[8px] border border-border bg-card p-4">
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
            <div className="mt-3 space-y-1.5 text-[14px] text-muted-foreground">
              {result.coachName && (
                <div>
                  <span className="font-medium text-foreground">Coach:</span>{" "}
                  {result.coachName}
                </div>
              )}
              {result.csmName && (
                <div>
                  <span className="font-medium text-foreground">CSM:</span>{" "}
                  {result.csmName}
                </div>
              )}
              {result.waiting && (
                <div>
                  <span className="font-medium text-foreground">Status:</span>{" "}
                  Ops lead alerted — all coaches at capacity.
                </div>
              )}
              {!result.duplicate && (
                <div>
                  <span className="font-medium text-foreground">Week 1 start:</span>{" "}
                  Next Monday · onboarding status: Account created
                </div>
              )}
            </div>
          </div>
        )}

        <p className="mt-4 text-[13px] text-muted-foreground">
          This panel is for testing only. In production, the CRM onboarding
          workflow sends the webhook automatically when a student signs their
          contract and makes their payment.
        </p>
      </div>
    </div>
  );
}