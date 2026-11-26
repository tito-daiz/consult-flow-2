import { useState } from "react";
import { X, Check, Lock, ArrowRight, UserPlus } from "lucide-react";
import { useStore } from "@/lib/store";
import type { Staff } from "@/lib/types";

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

const initials = (name: string) =>
  name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");

const ROLE_LABELS: Record<"coach" | "head_coach" | "csm" | "head_csm" | "va", string> = {
  coach: "Coach",
  head_coach: "Head Coach",
  csm: "CSM",
  head_csm: "Head of CSMs",
  va: "VA",
};

export function TeamModal({ staff, onClose }: { staff: Staff[]; onClose: () => void }) {
  const { onboardStaff } = useStore();
  const coaches = staff.filter((s) => s.role === "coach" || s.role === "head_coach");
  const csms = staff.filter((s) => s.role === "csm" || s.role === "head_csm");
  const vas = staff.filter((s) => s.role === "va");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"coach" | "head_coach" | "csm" | "head_csm" | "va">("coach");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) return setError("Enter the team member's name.");
    if (!email.trim()) return setError("Enter the team member's email.");
    setBusy(true);
    try {
      await onboardStaff({ name: name.trim(), email: email.trim(), role });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add team member.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-foreground/40 p-5 py-10">
      <div className="card-shadow w-full max-w-[520px] rounded-[14px] border border-border bg-card p-6 sm:p-8">
        <div className="flex items-start justify-between">
          <div>
            <div className="section-label">Manage team</div>
            <h2 className="mt-1 font-display text-[24px] font-extrabold leading-tight text-foreground">
              Add team member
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

        {/* Current roster */}
        <div className="mt-5 space-y-4">
          <RosterList title="Coaches" members={coaches} />
          <RosterList title="Customer Success Managers" members={csms} />
        </div>

        <div className="my-6 border-t border-border" />

        {done ? (
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent text-foreground">
              <Check className="h-6 w-6" strokeWidth={1.75} />
            </div>
            <h3 className="mt-4 font-display text-[20px] font-extrabold leading-tight text-foreground">
              Team member added
            </h3>
            <p className="mt-2 text-[15px] text-muted-foreground">
              {name} is now in the roster as a {ROLE_LABELS[role]} and can be assigned to students.
            </p>
            <div className="mt-5 flex items-start gap-2 rounded-[8px] border border-border bg-secondary/50 px-4 py-3 text-left text-[13px] text-muted-foreground">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              <span>
                A real team member account has been created. A "set your password" link has been
                sent to them by email and WhatsApp — they choose their own password to sign in.
              </span>
            </div>
            <button onClick={onClose} className="btn-primary mt-6 w-full">
              Done
              <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Full name">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Maya Chen"
                  className={inputCls}
                />
              </Field>
              <Field label="Email">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@northouse.co"
                  className={inputCls}
                />
              </Field>
            </div>
            <Field label="Role">
              <div className="grid grid-cols-3 gap-3">
                {(
                  [
                    ["coach", "Coach"],
                    ["head_coach", "Head Coach"],
                    ["csm", "CSM"],
                    ["head_csm", "Head of CSMs"],
                    ["va", "VA"],
                  ] as const
                ).map(([r, label]) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={
                      "rounded-[6px] border px-4 py-2.5 text-[15px] font-medium transition-colors " +
                      (role === r
                        ? "border-foreground bg-secondary text-foreground"
                        : "border-border bg-card text-muted-foreground hover:border-foreground")
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
            </Field>

            {error && (
              <p className="rounded-[6px] border border-border bg-secondary px-3.5 py-2.5 text-[13px] text-foreground">
                {error}
              </p>
            )}

            <button type="submit" className="btn-primary w-full">
              <UserPlus className="h-[18px] w-[18px]" strokeWidth={1.75} />
              Add {ROLE_LABELS[role]}
            </button>
          </form>
        )}

        <p className="mt-4 flex items-start gap-2 text-[13px] text-muted-foreground">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
          <span>
            Real login accounts are created in the database — coaches see only their students, CSMs
            only theirs. Each person gets a "set your password" link by email and WhatsApp.
          </span>
        </p>
      </div>
    </div>
  );
}

function RosterList({ title, members }: { title: string; members: Staff[] }) {
  return (
    <div>
      <div className="section-label mb-2">{title}</div>
      <div className="overflow-hidden rounded-[8px] border border-border">
        {members.length === 0 ? (
          <div className="px-4 py-3 text-[13px] text-muted-foreground">None yet.</div>
        ) : (
          members.map((m, i) => (
            <div
              key={m.id}
              className={
                "flex items-center gap-3 px-4 py-3 " + (i > 0 ? "border-t border-border" : "")
              }
            >
              <div
                className="portal-avatar flex h-9 w-9 items-center justify-center rounded-full text-[13px] font-semibold"
                aria-hidden
              >
                {initials(m.name)}
              </div>
              <div className="min-w-0">
                <div className="truncate text-[15px] font-medium text-foreground">{m.name}</div>
                <div className="truncate text-[13px] text-muted-foreground">{m.email}</div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
