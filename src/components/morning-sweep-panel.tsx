/**
 * Morning Sweep report panel (audit item A16).
 *
 * Read-only daily digest: priorities, urgent students, payment collection,
 * escalations, onboarding overdue, and paused students. Shown to
 * leadership/operations as a tab on the ops dashboard.
 */

import {
  AlertTriangle,
  Clock,
  CreditCard,
  Pause,
  Flag,
  CalendarClock,
  ClipboardList,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useStore } from "@/lib/store";
import { buildMorningSweep } from "@/lib/morning-sweep";
import { cn } from "@/lib/utils";

function StudentLink({ id, name }: { id: string; name: string }) {
  const navigate = useNavigate();
  return (
    <button
      onClick={() => void navigate({ to: "/ops/student/$id", params: { id } })}
      className="font-medium text-foreground transition-colors hover:text-primary hover:underline"
    >
      {name}
    </button>
  );
}

export function MorningSweepPanel({
  students,
  staff,
}: {
  students: import("@/lib/types").Student[];
  staff: import("@/lib/types").Staff[];
}) {
  const { myStaff } = useStore();
  const [scope, setScope] = useState<"team" | "mine">("team");

  const sweep = useMemo(
    () => buildMorningSweep(students, staff, scope === "mine" ? myStaff?.id : undefined),
    [students, staff, scope, myStaff?.id],
  );

  const totalPay =
    sweep.payments.overdue.length + sweep.payments.failed.length + sweep.payments.day7.length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[20px] font-extrabold leading-tight text-foreground">
            Morning sweep
          </h2>
          <p className="mt-0.5 text-[14px] text-muted-foreground">
            Generated{" "}
            {new Date(sweep.generatedAt).toLocaleString(undefined, {
              hour: "2-digit",
              minute: "2-digit",
              month: "short",
              day: "numeric",
            })}
          </p>
        </div>
        <div className="flex gap-1 rounded-[8px] border border-border bg-card p-1">
          <ScopeBtn active={scope === "team"} onClick={() => setScope("team")}>
            Whole team
          </ScopeBtn>
          <ScopeBtn active={scope === "mine"} onClick={() => setScope("mine")}>
            My caseload
          </ScopeBtn>
        </div>
      </div>

      {/* Summary chips */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Chip
          icon={<AlertTriangle className="h-4 w-4" />}
          label="Urgent"
          value={sweep.urgent.count}
          tone="danger"
        />
        <Chip
          icon={<CreditCard className="h-4 w-4" />}
          label="Payments to collect"
          value={totalPay}
          tone="warning"
        />
        <Chip
          icon={<ClipboardList className="h-4 w-4" />}
          label="Escalations"
          value={sweep.escalations.count}
          tone="danger"
        />
        <Chip
          icon={<Pause className="h-4 w-4" />}
          label="Paused"
          value={sweep.paused.count}
          tone="muted"
        />
      </div>

      {/* Priorities */}
      <Card title="Today's priorities" icon={<CalendarClock className="h-4 w-4" />}>
        {sweep.priorities.items.length === 0 ? (
          <Empty text="Nothing overdue today." />
        ) : (
          <ul className="divide-y divide-border">
            {sweep.priorities.items.slice(0, 12).map((q) => (
              <li key={q.id} className="flex items-center gap-3 py-2.5">
                <PriorityDot priority={q.priority} />
                <span className="flex-1 text-[14px] text-foreground">{q.reason}</span>
                <span className="text-[12px] text-muted-foreground">
                  <StudentLink id={q.studentId} name={q.studentName} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Urgent students */}
        <Card title="Urgent students & actions" icon={<AlertTriangle className="h-4 w-4" />}>
          {sweep.urgent.items.length === 0 ? (
            <Empty text="No urgent actions." />
          ) : (
            <ul className="space-y-2">
              {sweep.urgent.items.map((u) => (
                <li
                  key={u.studentId}
                  className="flex items-start gap-3 rounded-lg bg-secondary/40 px-3 py-2"
                >
                  <PriorityDot priority={u.priority} />
                  <div className="flex-1">
                    <div className="text-[14px] font-medium text-foreground">
                      <StudentLink id={u.studentId} name={u.studentName} />
                    </div>
                    <div className="text-[12px] text-muted-foreground">{u.reason}</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Payments */}
        <Card title="Payment collection" icon={<CreditCard className="h-4 w-4" />}>
          {totalPay === 0 && sweep.payments.due7.length === 0 ? (
            <Empty text="No payments due or overdue." />
          ) : (
            <div className="space-y-3">
              {sweep.payments.day7.length > 0 && (
                <PayGroup
                  label="Day-7 overdue (escalate)"
                  tone="danger"
                  items={sweep.payments.day7}
                />
              )}
              {sweep.payments.failed.length > 0 && (
                <PayGroup label="Failed payments" tone="danger" items={sweep.payments.failed} />
              )}
              {sweep.payments.overdue.length > 0 && (
                <PayGroup label="Overdue" tone="warning" items={sweep.payments.overdue} />
              )}
              {sweep.payments.due7.length > 0 && (
                <PayGroup label="Due in 7 days" tone="muted" items={sweep.payments.due7} />
              )}
            </div>
          )}
        </Card>

        {/* Escalations */}
        <Card title="Pending escalations" icon={<ClipboardList className="h-4 w-4" />}>
          {sweep.escalations.items.length === 0 ? (
            <Empty text="No pending escalations." />
          ) : (
            <ul className="space-y-2">
              {sweep.escalations.items.map((e, i) => (
                <li
                  key={`${e.studentId}-${i}`}
                  className="flex items-start gap-3 rounded-lg border border-border bg-card px-3 py-2"
                >
                  <EscIcon type={e.type} />
                  <div className="flex-1">
                    <div className="text-[14px] font-medium text-foreground">
                      <StudentLink id={e.studentId} name={e.studentName} />{" "}
                      <span className="text-[12px] font-normal text-muted-foreground">
                        · {e.type}
                      </span>
                    </div>
                    <div className="text-[12px] text-muted-foreground">{e.summary}</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Onboarding + paused */}
        <Card title="Onboarding & paused" icon={<Clock className="h-4 w-4" />}>
          <div className="space-y-3">
            {sweep.onboardingLate.items.length > 0 && (
              <div>
                <div className="mb-1.5 text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Onboarding overdue
                </div>
                <ul className="space-y-1.5">
                  {sweep.onboardingLate.items.map((o) => (
                    <li
                      key={o.studentId}
                      className="flex items-center justify-between rounded-lg bg-secondary/40 px-3 py-1.5"
                    >
                      <span className="text-[13px] font-medium text-foreground">
                        <StudentLink id={o.studentId} name={o.studentName} />
                      </span>
                      <span className="text-[12px] text-muted-foreground">
                        {o.reason.replace(/^Onboarding overdue:\s*/, "")}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div>
              <div className="mb-1.5 text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">
                Paused ({sweep.paused.count})
              </div>
              {sweep.paused.items.length === 0 ? (
                <Empty text="No paused students." />
              ) : (
                <ul className="space-y-1.5">
                  {sweep.paused.items.map((p) => (
                    <li
                      key={p.studentId}
                      className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-1.5"
                    >
                      <span className="text-[13px] font-medium text-foreground">
                        <StudentLink id={p.studentId} name={p.studentName} />
                      </span>
                      <span className="text-[12px] text-muted-foreground">{p.reason}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

/* ---------- bits ---------- */

function ScopeBtn({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "rounded-[6px] px-3 py-1.5 text-[13px] font-medium transition-colors",
        active
          ? "bg-primary text-primary-foreground"
          : "text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

function Chip({
  icon,
  label,
  value,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  tone: "danger" | "warning" | "muted";
}) {
  const toneClass =
    tone === "danger"
      ? "text-danger"
      : tone === "warning"
        ? "text-warning-foreground"
        : "text-muted-foreground";
  return (
    <div className="rounded-[12px] border border-border bg-card p-4">
      <div className={cn("flex items-center gap-1.5", toneClass)}>
        {icon}
        <span className="text-[12px] font-medium uppercase tracking-wide">{label}</span>
      </div>
      <div className="mt-1 font-display text-[26px] font-extrabold leading-none text-foreground">
        {value}
      </div>
    </div>
  );
}

function Card({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="mb-3 flex items-center gap-2 text-muted-foreground">
        {icon}
        <h3 className="font-display text-[16px] font-bold text-foreground">{title}</h3>
      </div>
      {children}
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="py-4 text-center text-[13px] text-muted-foreground">{text}</div>;
}

function PriorityDot({ priority }: { priority: number }) {
  const color =
    priority <= 1
      ? "var(--danger)"
      : priority === 2
        ? "var(--warning-foreground)"
        : "var(--primary)";
  return (
    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
  );
}

function PayGroup({
  label,
  tone,
  items,
}: {
  label: string;
  tone: "danger" | "warning" | "muted";
  items: {
    studentId: string;
    studentName: string;
    instalmentLabel: string;
    amount: string;
    overdueDays: number;
  }[];
}) {
  const toneClass =
    tone === "danger"
      ? "text-danger"
      : tone === "warning"
        ? "text-warning-foreground"
        : "text-muted-foreground";
  return (
    <div>
      <div className={cn("mb-1 text-[12px] font-semibold uppercase tracking-wide", toneClass)}>
        {label} ({items.length})
      </div>
      <ul className="space-y-1">
        {items.map((p, i) => (
          <li
            key={`${p.studentId}-${i}`}
            className="flex items-center justify-between rounded-lg bg-secondary/30 px-3 py-1.5"
          >
            <span className="text-[13px] font-medium text-foreground">
              <StudentLink id={p.studentId} name={p.studentName} />
            </span>
            <span className="text-[12px] text-muted-foreground">
              {p.instalmentLabel} · {p.amount}
              {p.overdueDays > 0 ? ` · ${p.overdueDays}d` : ""}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function EscIcon({ type }: { type: "payment" | "refund" | "approval" }) {
  if (type === "payment") return <CreditCard className="mt-0.5 h-4 w-4 text-danger" />;
  if (type === "refund") return <AlertTriangle className="mt-0.5 h-4 w-4 text-danger" />;
  return <Flag className="mt-0.5 h-4 w-4 text-warning-foreground" />;
}
