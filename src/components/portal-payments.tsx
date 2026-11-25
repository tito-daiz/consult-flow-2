/**
 * Student-facing payments page (guidebook A5).
 *
 * Shows the student's own instalment schedule (mirrored from CRM — the
 * system of record for money), the status of each instalment, and payment
 * options (card, IBAN with QR code, Tamara). This is display-only — the
 * student pays through the CRM payment links, not the app.
 */

import {
  CreditCard,
  Building2,
  Smartphone,
  CheckCircle2,
  Clock,
  AlertTriangle,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import type { Instalment } from "@/lib/types";
import { isInstalmentOverdue, instalmentOverdueDays } from "@/lib/payments";
import { publicConfig } from "@/lib/config";
import { cn } from "@/lib/utils";

export function PortalPayments() {
  const { myStudent, getStudent } = useStore();
  const { user } = useAuth();
  const { t } = useI18n();
  const student = (user?.studentId ? getStudent(user.studentId) : undefined) ?? myStudent;

  if (!student) {
    return (
      <div className="mx-auto max-w-[640px] py-8 text-center text-[15px] text-muted-foreground">
        {t("common.loading")}
      </div>
    );
  }

  const instalments = student.instalments ?? [];

  return (
    <div className="mx-auto max-w-[760px] space-y-6">
      <div>
        <h1 className="font-display text-[28px] font-extrabold leading-tight text-foreground">
          {t("pay.title")}
        </h1>
        <p className="mt-1 text-[15px] text-muted-foreground">{t("pay.subtitle")}</p>
      </div>

      {instalments.length === 0 ? (
        <div className="rounded-[14px] border border-border bg-card p-6 text-center">
          <CreditCard className="mx-auto h-8 w-8 text-muted-foreground" strokeWidth={1.75} />
          <h2 className="mt-3 font-display text-[18px] font-bold text-foreground">
            {t("pay.noSchedule")}
          </h2>
          <p className="mt-1 text-[14px] text-muted-foreground">{t("pay.noScheduleDesc")}</p>
        </div>
      ) : (
        <>
          {/* Instalment table */}
          <div className="rounded-[14px] border border-border bg-card p-6">
            <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
              {t("pay.instalmentSchedule")}
            </h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-muted-foreground">
                    <th className="py-2 pr-3 font-medium">{t("pay.col.instalment")}</th>
                    <th className="py-2 pr-3 font-medium">{t("pay.col.amount")}</th>
                    <th className="py-2 pr-3 font-medium">{t("pay.col.dueDate")}</th>
                    <th className="py-2 pr-3 font-medium">{t("pay.col.status")}</th>
                  </tr>
                </thead>
                <tbody>
                  {instalments.map((inst, i) => (
                    <tr key={i} className="border-b border-border/60">
                      <td className="py-2.5 pr-3 font-medium text-foreground">{inst.label}</td>
                      <td className="py-2.5 pr-3 text-muted-foreground">{inst.amount}</td>
                      <td className="py-2.5 pr-3 tabular-nums text-muted-foreground">
                        {new Date(inst.dueDate).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </td>
                      <td className="py-2.5 pr-3">
                        <StudentInstalmentBadge inst={inst} t={t} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Payment options — only for unpaid instalments */}
          {instalments.some((i) => i.status !== "paid") && (
            <div className="rounded-[14px] border border-border bg-card p-6">
              <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
                {t("pay.howToPay")}
              </h2>
              <p className="mt-1 text-[14px] text-muted-foreground">{t("pay.howToPayDesc")}</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <PaymentOptionCard
                  icon={<CreditCard className="h-5 w-5" strokeWidth={1.75} />}
                  title={t("pay.option.card")}
                  subtitle={t("pay.option.cardDesc")}
                  accent
                />
                <PaymentOptionCard
                  icon={<Building2 className="h-5 w-5" strokeWidth={1.75} />}
                  title={t("pay.option.iban")}
                  subtitle={t("pay.option.ibanDesc")}
                />
                <PaymentOptionCard
                  icon={<Smartphone className="h-5 w-5" strokeWidth={1.75} />}
                  title={t("pay.option.tamara")}
                  subtitle={t("pay.option.tamaraDesc")}
                />
              </div>
              <p className="mt-4 text-[12px] text-muted-foreground">{t("pay.paymentLinksNote")}</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function StudentInstalmentBadge({
  inst,
  t,
}: {
  inst: Instalment;
  t: (key: string, fallback?: string) => string;
}) {
  if (inst.status === "paid") {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-[6px] border px-2 py-0.5 text-[12px] font-medium"
        style={{ borderColor: "var(--signal)", color: "var(--signal)" }}
      >
        <CheckCircle2 className="h-3 w-3" strokeWidth={2} />
        {t("pay.paid")}
      </span>
    );
  }
  if (inst.status === "failed") {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-[6px] border px-2 py-0.5 text-[12px] font-medium"
        style={{ borderColor: "var(--danger)", color: "var(--danger)" }}
      >
        <AlertTriangle className="h-3 w-3" strokeWidth={2} />
        {t("pay.failed")}
      </span>
    );
  }
  const overdue = isInstalmentOverdue(inst);
  if (overdue) {
    const days = instalmentOverdueDays(inst);
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-[6px] border px-2 py-0.5 text-[12px] font-medium"
        style={{ borderColor: "var(--danger)", color: "var(--danger)" }}
      >
        <Clock className="h-3 w-3" strokeWidth={2} />
        {t("pay.overdueLabel")} · {days}d
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-border px-2 py-0.5 text-[12px] font-medium text-muted-foreground">
      <Clock className="h-3 w-3" strokeWidth={2} />
      {t("pay.pending")}
    </span>
  );
}

function PaymentOptionCard({
  icon,
  title,
  subtitle,
  accent,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  accent?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-[10px] border p-4",
        accent ? "border-primary/30 bg-primary/5" : "border-border bg-card",
      )}
    >
      <div
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-[6px]",
          accent ? "bg-primary/10 text-primary" : "bg-secondary text-foreground",
        )}
      >
        {icon}
      </div>
      <div className="mt-2.5 text-[15px] font-semibold text-foreground">{title}</div>
      <div className="mt-0.5 text-[12px] text-muted-foreground">{subtitle}</div>
    </div>
  );
}
