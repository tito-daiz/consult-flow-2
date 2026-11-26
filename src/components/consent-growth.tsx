/**
 * Consent and growth panel (guidebook item 22) — UI component.
 *
 * Three sections:
 * 1. Consent records — testimonial, LinkedIn feature, Graduates form.
 *    The CSM asks; the student grants or declines.
 * 2. Growth signals — upsell, cross-sell, continuation. Automatically
 *    blocked for Yellow and Red students (held until they return to Green).
 * 3. Referrals — with attribution and the 1.5% reward calculated for
 *    Finance.
 *
 * Visible to CSM and leadership, in the final stretch (Week 10+) or after
 * exit.
 */

import { useState } from "react";
import { Heart, TrendingUp, Users, ArrowRight, Check, X, Lock } from "lucide-react";
import { useConsentGrowth } from "@/lib/consent-growth-hook";
import {
  CONSENT_TYPE_LABELS,
  GROWTH_SIGNAL_TYPE_LABELS,
  type ConsentType,
  type GrowthSignalType,
  type ConsentRecord,
  type Referral,
} from "@/lib/consent-growth";
import { isProgramExited, type Student, type Staff } from "@/lib/types";
import { cn } from "@/lib/utils";

const inputCls =
  "block w-full rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2";

const CONSENT_TYPES: ConsentType[] = ["testimonial", "linkedin_feature", "graduates_form"];
const GROWTH_TYPES: GrowthSignalType[] = ["upsell", "cross_sell", "continuation"];

export function ConsentGrowthSection({
  student,
  staff,
  role,
  currentStaffId,
}: {
  student: Student;
  staff: Staff[];
  role: "student" | "coach" | "csm" | "head_csm" | "leadership";
  currentStaffId: string;
}) {
  const { setConsent, addGrowthSignal, addReferral, updateReferral } = useConsentGrowth(student.id);
  const cg = student.consentGrowth;
  const consents = cg?.consents ?? [];
  const growthSignals = cg?.growthSignals ?? [];
  const referrals = cg?.referrals ?? [];

  const isCsm = role === "csm" || role === "leadership" || role === "head_csm";
  if (!isCsm) return null;
  if (student.currentWeek < 10 && !isProgramExited(student)) return null;

  const isGreen = student.healthStatus === "Green";
  const staffName = (id?: string) => staff.find((s) => s.id === id)?.name ?? "—";

  return (
    <div className="space-y-6">
      {/* Consents */}
      <div className="rounded-[14px] border border-border bg-card p-6">
        <div className="flex items-center gap-2">
          <Heart className="h-5 w-5 text-muted-foreground" strokeWidth={1.75} />
          <div>
            <div className="section-label">Consent</div>
            <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
              Consent records
            </h2>
          </div>
        </div>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Ask the student for each consent. They can grant or decline.
        </p>

        <div className="mt-4 space-y-2">
          {CONSENT_TYPES.map((type) => {
            const rec = consents.find((c) => c.type === type);
            return (
              <ConsentRow
                key={type}
                type={type}
                rec={rec}
                staffName={staffName}
                currentStaffId={currentStaffId}
                onSet={(status, note) => setConsent(type, status, currentStaffId, note)}
              />
            );
          })}
        </div>
      </div>

      {/* Growth signals */}
      <div className="rounded-[14px] border border-border bg-card p-6">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-muted-foreground" strokeWidth={1.75} />
          <div>
            <div className="section-label">Growth</div>
            <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
              Growth signals
            </h2>
          </div>
        </div>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Upsell, cross-sell, and continuation opportunities.{" "}
          {!isGreen && (
            <span className="font-medium text-foreground">
              Blocked — student is {student.healthStatus}. Signals are held until they return to
              Green.
            </span>
          )}
        </p>

        <GrowthSignalForm
          isGreen={isGreen}
          onAdd={(type, desc) => addGrowthSignal(type, desc, currentStaffId)}
        />

        {growthSignals.length > 0 && (
          <div className="mt-4 space-y-2">
            {growthSignals.map((sig) => (
              <div
                key={sig.id}
                className={cn(
                  "rounded-[8px] border px-3.5 py-2.5 text-[13px]",
                  sig.blocked
                    ? "border-border bg-secondary/30 text-muted-foreground"
                    : "border-border bg-card text-foreground",
                )}
              >
                <div className="flex items-center gap-2">
                  <span className="font-medium">{GROWTH_SIGNAL_TYPE_LABELS[sig.type]}</span>
                  {sig.blocked && (
                    <span
                      className="inline-flex items-center gap-1 rounded-[4px] px-1.5 py-0.5 text-[11px] font-medium"
                      style={{
                        backgroundColor: "color-mix(in oklab, var(--danger) 10%, transparent)",
                        color: "var(--danger)",
                      }}
                    >
                      <Lock className="h-3 w-3" strokeWidth={1.75} />
                      Blocked
                    </span>
                  )}
                  <span className="ml-auto text-[11px] tabular-nums text-muted-foreground">
                    {staffName(sig.createdBy)} ·{" "}
                    {new Date(sig.createdAt).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </div>
                <p className="mt-1">{sig.description}</p>
                {sig.blockedReason && (
                  <p className="mt-1 text-[12px] italic text-muted-foreground">
                    {sig.blockedReason}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Referrals */}
      <div className="rounded-[14px] border border-border bg-card p-6">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-muted-foreground" strokeWidth={1.75} />
          <div>
            <div className="section-label">Referrals</div>
            <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
              Referrals & rewards
            </h2>
          </div>
        </div>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Track referrals with attribution. The 1.5% reward is calculated for Finance when the
          referral enrols.
        </p>

        <ReferralForm onAdd={(r) => addReferral(r, currentStaffId)} />

        {referrals.length > 0 && (
          <div className="mt-4 space-y-2">
            {referrals.map((r) => (
              <ReferralRow
                key={r.id}
                referral={r}
                onUpdate={(updates) => updateReferral(r.id, updates)}
              />
            ))}
            <div className="mt-3 flex items-center justify-between rounded-[8px] border border-border bg-secondary/30 px-3.5 py-2.5 text-[13px]">
              <span className="text-muted-foreground">Total reward for Finance:</span>
              <span className="font-semibold text-foreground">
                {referrals
                  .reduce((sum, r) => sum + (r.rewardAmount ?? 0), 0)
                  .toLocaleString(undefined, {
                    style: "currency",
                    currency: "SAR",
                    maximumFractionDigits: 2,
                  })}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ConsentRow({
  type,
  rec,
  staffName,
  currentStaffId,
  onSet,
}: {
  type: ConsentType;
  rec: ConsentRecord | undefined;
  staffName: (id?: string) => string;
  currentStaffId: string;
  onSet: (status: "granted" | "declined", note?: string) => void;
}) {
  const [note, setNote] = useState("");
  return (
    <div className="rounded-[8px] border border-border px-3.5 py-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[14px] font-medium text-foreground">{CONSENT_TYPE_LABELS[type]}</span>
        {rec ? (
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1 text-[12px] font-medium",
              rec.status === "granted"
                ? "text-[var(--signal)]"
                : rec.status === "declined"
                  ? "text-[var(--danger)]"
                  : "text-muted-foreground",
            )}
            style={{
              backgroundColor:
                rec.status === "granted"
                  ? "color-mix(in oklab, var(--signal) 12%, transparent)"
                  : rec.status === "declined"
                    ? "color-mix(in oklab, var(--danger) 8%, transparent)"
                    : "var(--secondary)",
            }}
          >
            {rec.status === "granted" && <Check className="h-3.5 w-3.5" strokeWidth={1.75} />}
            {rec.status === "declined" && <X className="h-3.5 w-3.5" strokeWidth={1.75} />}
            {rec.status === "granted"
              ? "Granted"
              : rec.status === "declined"
                ? "Declined"
                : "Pending"}
          </span>
        ) : (
          <span className="text-[12px] text-muted-foreground">Not asked</span>
        )}
      </div>
      {rec?.decidedAt && (
        <p className="mt-1 text-[12px] text-muted-foreground">
          {new Date(rec.decidedAt).toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}{" "}
          · by {staffName(rec.requestedBy)}
        </p>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Optional note"
          className={cn(inputCls, "flex-1 text-[13px]")}
        />
        <button
          onClick={() => onSet("granted", note || undefined)}
          className="inline-flex items-center gap-1.5 rounded-[6px] border px-3 py-2 text-[13px] font-medium transition-colors"
          style={{ borderColor: "var(--signal)", color: "var(--signal)" }}
        >
          <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
          Granted
        </button>
        <button
          onClick={() => onSet("declined", note || undefined)}
          className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--danger)]/40 px-3 py-2 text-[13px] font-medium text-[var(--danger)] transition-colors hover:bg-[var(--danger)]/8"
        >
          <X className="h-3.5 w-3.5" strokeWidth={1.75} />
          Declined
        </button>
      </div>
    </div>
  );
}

function GrowthSignalForm({
  isGreen,
  onAdd,
}: {
  isGreen: boolean;
  onAdd: (type: GrowthSignalType, description: string) => void;
}) {
  const [type, setType] = useState<GrowthSignalType>("upsell");
  const [desc, setDesc] = useState("");
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        disabled={!isGreen}
        className="mt-3 rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[13px] font-medium text-foreground transition-colors hover:border-foreground disabled:cursor-not-allowed disabled:opacity-50"
      >
        <TrendingUp className="mr-1.5 inline h-[16px] w-[16px]" strokeWidth={1.75} />
        Add growth signal
      </button>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!desc.trim()) return;
        onAdd(type, desc);
        setDesc("");
        setOpen(false);
      }}
      className="mt-3 space-y-2 rounded-[8px] border border-border bg-secondary/30 p-4"
    >
      <select
        value={type}
        onChange={(e) => setType(e.target.value as GrowthSignalType)}
        className={inputCls}
      >
        {GROWTH_TYPES.map((t) => (
          <option key={t} value={t}>
            {GROWTH_SIGNAL_TYPE_LABELS[t]}
          </option>
        ))}
      </select>
      <textarea
        value={desc}
        onChange={(e) => setDesc(e.target.value)}
        placeholder="Describe the opportunity…"
        rows={2}
        className={cn(inputCls, "resize-none")}
        autoFocus
      />
      <div className="flex gap-2">
        <button type="submit" className="btn-primary">
          Add signal
          <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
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
  );
}

function ReferralForm({
  onAdd,
}: {
  onAdd: (r: {
    referredName: string;
    referredContact: string;
    enrolmentValue?: number;
    note?: string;
  }) => void;
}) {
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [value, setValue] = useState("");
  const [note, setNote] = useState("");
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="mt-3 rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[13px] font-medium text-foreground transition-colors hover:border-foreground"
      >
        <Users className="mr-1.5 inline h-[16px] w-[16px]" strokeWidth={1.75} />
        Add referral
      </button>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim() || !contact.trim()) return;
        const ref: {
          referredName: string;
          referredContact: string;
          enrolmentValue?: number;
          note?: string;
        } = { referredName: name, referredContact: contact };
        if (value) ref.enrolmentValue = Number(value);
        if (note) ref.note = note;
        onAdd(ref);
        setName("");
        setContact("");
        setValue("");
        setNote("");
        setOpen(false);
      }}
      className="mt-3 space-y-3 rounded-[8px] border border-border bg-secondary/30 p-4"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-[13px] font-medium text-foreground">
            Referred name
          </label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
            className={inputCls}
            required
            autoFocus
          />
        </div>
        <div>
          <label className="mb-1 block text-[13px] font-medium text-foreground">
            Email or phone
          </label>
          <input
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="contact@example.com"
            className={inputCls}
            required
          />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-[13px] font-medium text-foreground">
            Enrolment value (SAR) <span className="text-muted-foreground">(if enrolled)</span>
          </label>
          <input
            type="number"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="e.g. 12000"
            className={inputCls}
          />
        </div>
        <div>
          <label className="mb-1 block text-[13px] font-medium text-foreground">Note</label>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional"
            className={inputCls}
          />
        </div>
      </div>
      <div className="flex gap-2">
        <button type="submit" className="btn-primary">
          Add referral
          <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.75} />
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
  );
}

function ReferralRow({
  referral,
  onUpdate,
}: {
  referral: Referral;
  onUpdate: (updates: {
    status?: Referral["status"];
    enrolmentValue?: number;
    note?: string;
  }) => void;
}) {
  const statusColors: Record<Referral["status"], string> = {
    pending: "var(--muted-foreground)",
    enrolled: "var(--signal)",
    paid: "var(--signal)",
    not_enrolled: "var(--danger)",
  };
  return (
    <div className="rounded-[8px] border border-border px-3.5 py-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <span className="text-[14px] font-medium text-foreground">{referral.referredName}</span>
          <span className="ml-2 text-[12px] text-muted-foreground">{referral.referredContact}</span>
        </div>
        <select
          value={referral.status}
          onChange={(e) => onUpdate({ status: e.target.value as Referral["status"] })}
          className="rounded-[6px] border border-border bg-card px-2 py-1 text-[12px] font-medium text-foreground focus:border-foreground focus:outline-none"
          style={{ color: statusColors[referral.status] }}
        >
          <option value="pending">Pending</option>
          <option value="enrolled">Enrolled</option>
          <option value="paid">Paid</option>
          <option value="not_enrolled">Not enrolled</option>
        </select>
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted-foreground">
        <span>
          Referred:{" "}
          {new Date(referral.referredAt).toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
        </span>
        {referral.enrolmentValue != null && (
          <span>
            Enrolment:{" "}
            {referral.enrolmentValue.toLocaleString(undefined, {
              style: "currency",
              currency: "SAR",
              maximumFractionDigits: 0,
            })}
          </span>
        )}
        {referral.rewardAmount != null && (
          <span className="font-medium text-foreground">
            Reward (1.5%):{" "}
            {referral.rewardAmount.toLocaleString(undefined, {
              style: "currency",
              currency: "SAR",
              maximumFractionDigits: 2,
            })}
          </span>
        )}
      </div>
      {referral.note && (
        <p className="mt-1 text-[12px] italic text-muted-foreground">{referral.note}</p>
      )}
    </div>
  );
}
