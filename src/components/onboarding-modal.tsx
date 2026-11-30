import { useState } from "react";
import { X, Check, Lock, ArrowRight } from "lucide-react";
import { useStore } from "@/lib/store";
import { publicConfig } from "@/lib/config";
import type { Staff } from "@/lib/types";
import type { AuthRole } from "@/lib/auth";

const inputCls =
  "block w-full rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2 disabled:opacity-60";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium text-foreground">{label}</span>
      {children}
    </label>
  );
}

export function OnboardingModal({
  role,
  staffId,
  staff,
  onClose,
}: {
  role: AuthRole;
  staffId?: string | undefined;
  staff: Staff[];
  onClose: () => void;
}) {
  const { onboardStudent } = useStore();
  const coaches = staff.filter((s) => s.role === "coach");
  const csms = staff.filter((s) => s.role === "csm");
  const today = new Date().toISOString().slice(0, 10);
  const lockedCsm = role === "csm" ? (staffId ?? "") : "";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [program, setProgram] = useState(publicConfig.defaultProgramKey);
  const [startDate, setStartDate] = useState(today);
  const [goal, setGoal] = useState("");
  const [coachId, setCoachId] = useState(coaches[0]?.id ?? "");
  const [csmId, setCsmId] = useState((lockedCsm || csms[0]?.id) ?? "");
  const [whatsappLink, setWhatsappLink] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) return setError("Enter the student's name.");
    if (!email.trim()) return setError("Enter the student's email.");
    if (!coachId) return setError("Assign a coach.");
    if (!csmId) return setError("Assign a CSM.");
    setBusy(true);
    try {
      await onboardStudent({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || "+1 555-0000",
        program,
        startDate: new Date(startDate).toISOString(),
        goal: goal.trim(),
        coachId,
        csmId,
        whatsappLink: whatsappLink.trim() || `https://wa.me/${publicConfig.whatsappBusinessNumber}`,
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to onboard student.");
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-5">
        <div className="card-shadow w-full max-w-[480px] rounded-[14px] border border-border bg-card p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent text-foreground">
            <Check className="h-6 w-6" strokeWidth={1.75} />
          </div>
          <h2 className="mt-4 font-display text-[24px] font-extrabold leading-tight text-foreground">
            Student onboarded
          </h2>
          <p className="mt-2 text-[15px] text-muted-foreground">
            {name} starts Week 1 today and appears in your dashboards.
          </p>
          <div className="mt-5 flex items-start gap-2 rounded-[8px] border border-border bg-secondary/50 px-4 py-3 text-left text-[13px] text-muted-foreground">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
            <span>
              A real student account has been created. A "set your password" link has been sent to
              them by email and WhatsApp — they choose their own password, so you never need to
              share one.
            </span>
          </div>
          <button onClick={onClose} className="btn-primary mt-6 w-full">
            Done
            <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-foreground/40 p-5 py-10">
      <div className="card-shadow w-full max-w-[520px] rounded-[14px] border border-border bg-card p-6 sm:p-8">
        <div className="flex items-start justify-between">
          <div>
            <div className="section-label">Onboard a student</div>
            <h2 className="mt-1 font-display text-[24px] font-extrabold leading-tight text-foreground">
              New student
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

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Full name">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Rivera"
                className={inputCls}
              />
            </Field>
            <Field label="Email">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={inputCls}
              />
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Phone">
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 555-0000"
                className={inputCls}
              />
            </Field>
            <Field label="Program">
              <select
                value={program}
                onChange={(e) => setProgram(e.target.value)}
                className={inputCls}
              >
                {publicConfig.programs.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Program start date">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className={inputCls}
              />
            </Field>
            <Field label="Assigned coach">
              <select
                value={coachId}
                onChange={(e) => setCoachId(e.target.value)}
                className={inputCls}
              >
                {coaches.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Assigned CSM">
            <select
              value={csmId}
              onChange={(e) => setCsmId(e.target.value)}
              disabled={!!lockedCsm}
              className={inputCls}
            >
              {csms.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Onboarding goal (their own words)">
            <input
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="e.g. Land a senior marketing role by June"
              className={inputCls}
            />
          </Field>
          <Field label="WhatsApp 1:1 link (optional — defaults to business number)">
            <input
              value={whatsappLink}
              onChange={(e) => setWhatsappLink(e.target.value)}
              placeholder="https://wa.me/15550000000"
              className={inputCls}
            />
          </Field>

          <div className="rounded-[8px] border border-border bg-secondary/50 px-4 py-3 text-[13px] text-muted-foreground">
            <strong className="text-foreground">Important:</strong> The email must{" "}
            <strong>exactly match</strong> the student's CRM contact email (same spelling, same
            case). The CRM uses this email to identify the right contact for welcome and
            set-password messages. If the email doesn't match, the student won't receive their login
            link.
          </div>

          {error && (
            <p className="rounded-[6px] border border-border bg-secondary px-3.5 py-2.5 text-[13px] text-foreground">
              {error}
            </p>
          )}

          <button type="submit" className="btn-primary w-full">
            Onboard student
            <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </button>
        </form>

        <p className="mt-4 flex items-start gap-2 text-[13px] text-muted-foreground">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
          <span>
            A real account is created in the database. The student receives a "set your password"
            link by email and WhatsApp — they choose their own password to sign in.
          </span>
        </p>
      </div>
    </div>
  );
}
