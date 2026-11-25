import { useState } from "react";
import { ArrowRight, Briefcase, CheckCircle2, ExternalLink, Plus, ShieldCheck } from "lucide-react";
import { useStore } from "@/lib/store";
import {
  OUTCOME_TYPE_LABELS,
  type OutcomeType,
  type Outcome,
  type Student,
  type Staff,
} from "@/lib/types";
import { daysSince } from "@/lib/demo-store";
import { cn } from "@/lib/utils";

const inputCls =
  "block w-full rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2";

const OUTCOME_TYPES: OutcomeType[] = [
  "application",
  "recruiter_response",
  "interview",
  "offer",
  "promotion",
];

/* ---------- CSM / leadership view (student profile) ---------- */

/**
 * Outcomes and evidence log (guidebook section 06, item 15).
 * Job applications, recruiter responses, interviews, offers and promotions —
 * each with company, role, date, stage, and outcome. Verification status is
 * Verified or Unverified (never "dishonest"). Students log outcomes from the
 * portal; the CSM verifies them.
 */
export function OutcomesLogSection({
  student,
  staff,
  currentStaffId,
}: {
  student: Student;
  staff: Staff[];
  currentStaffId: string;
}) {
  const { verifyOutcome } = useStore();
  const outcomes = student.outcomes ?? [];
  const sorted = [...outcomes].sort((a, b) => b.date.localeCompare(a.date));
  const unverified = sorted.filter((o) => o.verification === "unverified");
  const verified = sorted.filter((o) => o.verification === "verified");
  const first = student.name.split(" ")[0] ?? student.name;

  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="section-label mb-1">Outcomes &amp; evidence</div>
      <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
        Career outcomes
      </h2>
      <p className="mt-1 text-[13px] text-muted-foreground">
        Applications, interviews, offers and promotions logged by {first}. Verify outcomes with
        evidence to confirm them for the graduation report.
      </p>

      {sorted.length === 0 ? (
        <p className="mt-4 text-[13px] text-muted-foreground">
          No outcomes logged yet. {first} can log applications, interviews, and offers from their
          portal.
        </p>
      ) : (
        <div className="mt-5 space-y-4">
          {unverified.length > 0 && (
            <div className="space-y-3">
              <div className="text-[12px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
                Awaiting verification ({unverified.length})
              </div>
              {unverified.map((o) => (
                <OutcomeRow
                  key={o.id}
                  outcome={o}
                  staff={staff}
                  onVerify={() => verifyOutcome(student.id, o.id, currentStaffId)}
                />
              ))}
            </div>
          )}

          {verified.length > 0 && (
            <div className="space-y-3">
              <div className="text-[12px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
                Verified ({verified.length})
              </div>
              {verified.map((o) => (
                <OutcomeRow key={o.id} outcome={o} staff={staff} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function OutcomeRow({
  outcome,
  staff,
  onVerify,
}: {
  outcome: Outcome;
  staff: Staff[];
  onVerify?: () => void;
}) {
  const verifier = outcome.verifiedBy ? staff.find((s) => s.id === outcome.verifiedBy) : undefined;
  const isVerified = outcome.verification === "verified";

  return (
    <div
      className={cn(
        "rounded-[8px] border p-4",
        isVerified ? "border-border" : "border-foreground/20 bg-secondary/20",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <Briefcase className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
          <span className="text-[13px] font-semibold text-foreground">
            {OUTCOME_TYPE_LABELS[outcome.type]}
          </span>
        </div>
        <span
          className={cn(
            "rounded-[4px] px-2 py-0.5 text-[11px] font-medium uppercase tracking-[0.04em]",
            isVerified
              ? "bg-[var(--signal)]/15 text-[var(--signal)]"
              : "bg-secondary text-muted-foreground",
          )}
        >
          {outcome.verification}
        </span>
      </div>

      <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-[14px] sm:grid-cols-4">
        <div>
          <span className="text-[12px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
            Company
          </span>
          <div className="text-foreground">{outcome.company || "—"}</div>
        </div>
        <div>
          <span className="text-[12px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
            Role
          </span>
          <div className="text-foreground">{outcome.role || "—"}</div>
        </div>
        <div>
          <span className="text-[12px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
            Date
          </span>
          <div className="text-foreground tabular-nums">
            {outcome.date
              ? new Date(outcome.date).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })
              : "—"}
          </div>
        </div>
        <div>
          <span className="text-[12px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
            Stage
          </span>
          <div className="text-foreground">{outcome.stage || "—"}</div>
        </div>
      </div>

      <div className="mt-2">
        <span className="text-[12px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
          Outcome
        </span>
        <div className="text-foreground">{outcome.outcome || "—"}</div>
      </div>

      {outcome.note && <p className="mt-2 text-[13px] text-muted-foreground">{outcome.note}</p>}

      {outcome.evidenceUrl && (
        <div className="mt-2 flex items-center gap-2">
          <a
            href={outcome.evidenceUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-[13px] text-foreground underline underline-offset-2 transition-colors hover:text-muted-foreground"
          >
            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
            Evidence{outcome.evidenceFileName ? `: ${outcome.evidenceFileName}` : ""}
          </a>
          {outcome.evidenceRedacted && (
            <span className="text-[11px] text-muted-foreground">(redacted by student)</span>
          )}
        </div>
      )}

      {isVerified && verifier && (
        <div className="mt-2 flex items-center gap-1.5 text-[11px] tabular-nums text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
          Verified by {verifier.name}
          {outcome.verifiedAt ? ` · ${daysSince(outcome.verifiedAt)}d ago` : ""}
        </div>
      )}

      {!isVerified && onVerify && (
        <button
          onClick={onVerify}
          className="mt-3 inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-card px-3.5 py-2 text-[13px] font-medium text-foreground transition-colors hover:border-foreground"
        >
          <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
          Verify
        </button>
      )}
    </div>
  );
}

/* ---------- Student portal card ---------- */

/**
 * Student-facing outcomes card on the portal dashboard. Students log
 * applications, recruiter responses, interviews, offers and promotions
 * with an optional evidence link. The CSM verifies them.
 */
export function StudentOutcomesCard({ studentId }: { studentId: string }) {
  const { getStudent, addOutcome } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [type, setType] = useState<OutcomeType>("application");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [date, setDate] = useState("");
  const [stage, setStage] = useState("");
  const [outcomeText, setOutcomeText] = useState("");
  const [note, setNote] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");

  const student = getStudent(studentId);
  if (!student) return null;

  const outcomes = student.outcomes ?? [];
  const sorted = [...outcomes].sort((a, b) => b.date.localeCompare(a.date));

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !role.trim()) return;
    addOutcome(studentId, {
      type,
      company: company.trim(),
      role: role.trim(),
      date: date || new Date().toISOString().slice(0, 10),
      stage: stage.trim(),
      outcome: outcomeText.trim(),
      ...(note.trim() ? { note: note.trim() } : {}),
      ...(evidenceUrl.trim() ? { evidenceUrl: evidenceUrl.trim() } : {}),
      ...(evidenceUrl.trim() ? { evidenceRedacted: true } : {}),
      loggedBy: "student",
    });
    setCompany("");
    setRole("");
    setDate("");
    setStage("");
    setOutcomeText("");
    setNote("");
    setEvidenceUrl("");
    setType("application");
    setShowForm(false);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 3000);
  };

  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="section-label">CAREER OUTCOMES</div>
          <h2 className="mt-1 font-display text-[18px] font-bold leading-tight text-foreground">
            Track your outcomes
          </h2>
          <p className="mt-1 text-[14px] text-muted-foreground">
            Log every application, interview, and offer. Your CSM verifies them for your graduation
            report.
          </p>
        </div>
        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="flex-none rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[13px] font-medium text-foreground transition-colors hover:border-foreground"
          >
            <Plus className="mr-1.5 inline h-[16px] w-[16px]" strokeWidth={1.75} />
            Add outcome
          </button>
        )}
      </div>

      {justAdded && (
        <div className="mt-3 flex items-center gap-2 text-[13px] text-foreground">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: "var(--signal)" }}
            aria-hidden
          />
          Outcome logged. Your CSM will verify it.
        </div>
      )}

      {showForm && (
        <form onSubmit={handleAdd} className="mt-4 space-y-3" noValidate>
          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-foreground">Type</label>
            <div className="flex flex-wrap gap-2">
              {OUTCOME_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={cn(
                    "rounded-[6px] border px-3 py-2 text-[13px] font-medium transition-colors",
                    type === t
                      ? "border-foreground bg-secondary text-foreground"
                      : "border-border text-muted-foreground hover:border-foreground",
                  )}
                >
                  {OUTCOME_TYPE_LABELS[t]}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[13px] font-medium text-foreground">
                Company <span className="text-muted-foreground">(required)</span>
              </label>
              <input
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. Aramco"
                className={inputCls}
                required
                autoFocus
              />
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-medium text-foreground">
                Role <span className="text-muted-foreground">(required)</span>
              </label>
              <input
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Senior Product Manager"
                className={inputCls}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-medium text-foreground">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-medium text-foreground">Stage</label>
              <input
                value={stage}
                onChange={(e) => setStage(e.target.value)}
                placeholder="e.g. Applied, Phone screen, Onsite"
                className={inputCls}
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-[13px] font-medium text-foreground">Outcome</label>
            <input
              value={outcomeText}
              onChange={(e) => setOutcomeText(e.target.value)}
              placeholder="e.g. Pending, Rejected, Offer received, Accepted"
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-[13px] font-medium text-foreground">
              Note <span className="text-muted-foreground">(optional)</span>
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder="Anything your CSM should know?"
              className={cn(inputCls, "resize-none")}
            />
          </div>
          <div>
            <label className="mb-1 block text-[13px] font-medium text-foreground">
              Evidence link <span className="text-muted-foreground">(optional)</span>
            </label>
            <input
              value={evidenceUrl}
              onChange={(e) => setEvidenceUrl(e.target.value)}
              placeholder="https://..."
              className={inputCls}
            />
            <p className="mt-1.5 text-[12px] text-muted-foreground">
              You can hide confidential details (like salary) before uploading.
            </p>
          </div>
          <div className="flex gap-2">
            <button type="submit" className="btn-primary">
              Log outcome
              <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-[6px] border border-border px-4 py-2.5 text-[14px] font-medium text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {sorted.length > 0 && (
        <div className="mt-5 space-y-2">
          <div className="text-[12px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
            Logged ({sorted.length})
          </div>
          {sorted.slice(0, 5).map((o) => (
            <div
              key={o.id}
              className="flex items-center justify-between rounded-[8px] border border-border px-3 py-2.5"
            >
              <div className="flex items-center gap-2.5">
                <Briefcase className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                <div>
                  <div className="text-[14px] font-medium text-foreground">
                    {o.role} · {o.company}
                  </div>
                  <div className="text-[12px] text-muted-foreground">
                    {OUTCOME_TYPE_LABELS[o.type]}
                    {o.stage ? ` · ${o.stage}` : ""}
                    {o.outcome ? ` · ${o.outcome}` : ""}
                  </div>
                </div>
              </div>
              <span
                className={cn(
                  "rounded-[4px] px-2 py-0.5 text-[11px] font-medium uppercase tracking-[0.04em]",
                  o.verification === "verified"
                    ? "bg-[var(--signal)]/15 text-[var(--signal)]"
                    : "bg-secondary text-muted-foreground",
                )}
              >
                {o.verification}
              </span>
            </div>
          ))}
          {sorted.length > 5 && (
            <p className="text-[12px] text-muted-foreground">+{sorted.length - 5} more logged</p>
          )}
        </div>
      )}
    </div>
  );
}
