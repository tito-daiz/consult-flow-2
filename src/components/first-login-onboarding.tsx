import { useState } from "react";
import { Compass, ArrowRight, ArrowLeft, Check, Globe } from "lucide-react";
import { useStore } from "@/lib/store";
import { TOTAL_WEEKS } from "@/lib/program-data";
import { getBrowserTimezone } from "@/lib/booking";
import type { Student, Staff } from "@/lib/types";

const initials = (name: string) =>
  name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");

/** Common IANA time zones for the picker. The browser's detected zone is
 *  preselected; the student can change it before finishing. */
const TIMEZONES = [
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Toronto",
  "America/Mexico_City",
  "Europe/London",
  "Europe/Dublin",
  "Europe/Paris",
  "Europe/Berlin",
  "Europe/Madrid",
  "Africa/Lagos",
  "Africa/Johannesburg",
  "Asia/Dubai",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Australia/Sydney",
  "Pacific/Auckland",
];

const inputCls =
  "block w-full rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2";

/**
 * Full first-login onboarding — three steps:
 *   1. How it works (what the 12 weeks look like)
 *   2. Meet your team (coach + CSM)
 *   3. Set your goal + confirm your time zone
 *
 * Shown full-screen when student.onboarded === false. Finishing marks the
 * student onboarded (completeOnboarding) and saves the chosen time zone.
 */
export function FirstLoginOnboarding({ student }: { student: Student }) {
  const { state, completeOnboarding, setTimezone } = useStore();
  const coach = state.staff.find((s) => s.id === student.coachId);
  const csm = state.staff.find((s) => s.id === student.csmId);
  const firstName = student.name.split(" ")[0] ?? student.name;

  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState(student.goal ?? "");
  const [timezone, setTimezoneState] = useState(
    student.timezone ?? getBrowserTimezone(),
  );
  const [saving, setSaving] = useState(false);

  const finish = async () => {
    setSaving(true);
    try {
      if (timezone && timezone !== student.timezone) {
        await setTimezone(student.id, timezone);
      }
      await completeOnboarding(student.id);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-[70vh]">
      {/* Step indicator */}
      <div className="mb-8 flex items-center gap-2">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className={
              "h-1.5 flex-1 rounded-[2px] transition-colors " +
              (i < step ? "bg-foreground" : i === step ? "bg-foreground/60" : "bg-foreground/15")
            }
          />
        ))}
      </div>

      {step === 0 && <StepHowItWorks firstName={firstName} onNext={() => setStep(1)} />}
      {step === 1 && (
        <StepMeetTeam
          coach={coach}
          csm={csm}
          onBack={() => setStep(0)}
          onNext={() => setStep(2)}
        />
      )}
      {step === 2 && (
        <StepGoalTimezone
          firstName={firstName}
          goal={goal}
          setGoal={setGoal}
          timezone={timezone}
          setTimezone={setTimezoneState}
          saving={saving}
          onBack={() => setStep(1)}
          onFinish={finish}
        />
      )}
    </div>
  );
}

/* ---------------- Step 1: How it works ---------------- */

function StepHowItWorks({ firstName, onNext }: { firstName: string; onNext: () => void }) {
  return (
    <div className="mx-auto max-w-[560px]">
      <Compass className="h-9 w-9 text-foreground" strokeWidth={1.75} />
      <h1 className="mt-4 font-display text-[32px] font-extrabold leading-[1.05] text-foreground sm:text-[40px]">
        Welcome, {firstName}
      </h1>
      <p className="mt-3 text-[16px] leading-relaxed text-muted-foreground">
        Here's how the next {TOTAL_WEEKS} weeks work — and how to get the most out of them.
      </p>

      <div className="mt-8 space-y-5">
        <HowRow
          n="1"
          title="Watch the lesson"
          body="Each week unlocks a new lesson with a short video and materials."
        />
        <HowRow
          n="2"
          title="Book your coaching call"
          body="Pick a time that suits you. The call unlocks that week's homework."
        />
        <HowRow
          n="3"
          title="Do the homework"
          body="Submit it after your call. Your coach reviews it within 48 hours."
        />
        <HowRow
          n="4"
          title="Check in each week"
          body="A quick rating and your numbers — so we always know how you're doing."
        />
      </div>

      <button onClick={onNext} className="btn-primary mt-10 w-full sm:w-auto">
        Meet your team
        <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
      </button>
    </div>
  );
}

function HowRow({ n, title, body }: { n: string; title: string; body: string }) {
  return (
    <div className="flex gap-4">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent font-display text-[15px] font-bold text-foreground">
        {n}
      </div>
      <div>
        <div className="text-[15px] font-semibold text-foreground">{title}</div>
        <div className="mt-0.5 text-[14px] leading-relaxed text-muted-foreground">{body}</div>
      </div>
    </div>
  );
}

/* ---------------- Step 2: Meet your team ---------------- */

function StepMeetTeam({
  coach,
  csm,
  onBack,
  onNext,
}: {
  coach: Staff | undefined;
  csm: Staff | undefined;
  onBack: () => void;
  onNext: () => void;
}) {
  return (
    <div className="mx-auto max-w-[560px]">
      <h1 className="font-display text-[32px] font-extrabold leading-[1.05] text-foreground sm:text-[40px]">
        Meet your team
      </h1>
      <p className="mt-3 text-[16px] leading-relaxed text-muted-foreground">
        Two people are with you every week. You can message either of them any time.
      </p>

      <div className="mt-8 space-y-4">
        {coach && <TeamCard name={coach.name} role="Your coach" email={coach.email} />}
        {csm && (
          <TeamCard name={csm.name} role="Your support manager" email={csm.email} />
        )}
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <button onClick={onBack} className="btn-secondary">
          <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={1.75} />
          Back
        </button>
        <button onClick={onNext} className="btn-primary">
          Set your goal
          <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
        </button>
      </div>
    </div>
  );
}

function TeamCard({ name, role, email }: { name: string; role: string; email: string }) {
  return (
    <div className="rounded-[14px] border border-border bg-card p-5">
      <div className="flex items-center gap-3">
        <div className="portal-avatar flex h-11 w-11 items-center justify-center rounded-full text-sm font-semibold">
          {initials(name)}
        </div>
        <div>
          <div className="font-display text-lg font-bold leading-tight text-foreground">{name}</div>
          <div className="text-[13px] text-muted-foreground">{role}</div>
        </div>
      </div>
      <a
        href={`mailto:${email}`}
        className="mt-3 inline-block text-[14px] text-foreground underline underline-offset-2 transition-colors hover:text-muted-foreground"
      >
        {email}
      </a>
    </div>
  );
}

/* ---------------- Step 3: Goal + time zone ---------------- */

function StepGoalTimezone({
  firstName,
  goal,
  setGoal,
  timezone,
  setTimezone,
  saving,
  onBack,
  onFinish,
}: {
  firstName: string;
  goal: string;
  setGoal: (v: string) => void;
  timezone: string;
  setTimezone: (v: string) => void;
  saving: boolean;
  onBack: () => void;
  onFinish: () => void;
}) {
  return (
    <div className="mx-auto max-w-[560px]">
      <h1 className="font-display text-[32px] font-extrabold leading-[1.05] text-foreground sm:text-[40px]">
        Set your goal
      </h1>
      <p className="mt-3 text-[16px] leading-relaxed text-muted-foreground">
        In your own words, {firstName} — what do you want to have achieved by the end of the
        program? Your coach sees this every week.
      </p>

      <label className="mt-8 block">
        <span className="mb-1.5 block text-[13px] font-medium text-foreground">Your goal</span>
        <textarea
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          rows={3}
          placeholder="e.g. Land a senior marketing role by June"
          className={inputCls}
        />
      </label>

      <label className="mt-6 block">
        <span className="mb-1.5 flex items-center gap-1.5 text-[13px] font-medium text-foreground">
          <Globe className="h-3.5 w-3.5" strokeWidth={1.75} />
          Your time zone
        </span>
        <select
          value={timezone}
          onChange={(e) => setTimezone(e.target.value)}
          className={inputCls}
        >
          {TIMEZONES.includes(timezone) ? null : (
            <option value={timezone}>{timezone} (detected)</option>
          )}
          {TIMEZONES.map((tz) => (
            <option key={tz} value={tz}>
              {tz.replace(/_/g, " ")}
            </option>
          ))}
        </select>
        <span className="mt-1.5 block text-[12px] text-muted-foreground">
          We detected this from your device. Call times will show in this zone.
        </span>
      </label>

      <div className="mt-10 flex flex-wrap gap-3">
        <button onClick={onBack} className="btn-secondary" disabled={saving}>
          <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={1.75} />
          Back
        </button>
        <button onClick={onFinish} className="btn-primary" disabled={saving}>
          {saving ? (
            "Saving…"
          ) : (
            <>
              <Check className="h-[18px] w-[18px]" strokeWidth={1.75} />
              Start Week 1
            </>
          )}
        </button>
      </div>
    </div>
  );
}
