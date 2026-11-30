/**
 * Student-facing payments page (guidebook A5).
 *
 * Shows the student's own instalment schedule (mirrored from CRM — the
 * system of record for money), the status of each instalment, and payment
 * options (card, IBAN with QR code, Tamara). This is display-only — the
 * student pays through the CRM payment links, not the app.
 */

import { useState } from "react";
import {
  CreditCard,
  Building2,
  Smartphone,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Copy,
  ExternalLink,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useStore } from "@/lib/store";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import type { Instalment } from "@/lib/types";
import { isInstalmentOverdue, instalmentOverdueDays } from "@/lib/payments";
import { publicConfig } from "@/lib/config";
import { paymentLinkFor } from "@/lib/payment-links";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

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
  const hasUnpaid = instalments.some((i) => i.status !== "paid");
  const iban = publicConfig.paymentIban;
  const ibanHolder = publicConfig.paymentIbanHolder;
  const bankName = publicConfig.paymentBankName;
  const accountNo = publicConfig.paymentAccountNo;
  const swiftCode = publicConfig.paymentSwiftCode;
  const tamaraLink = publicConfig.tamaraLink;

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
          {hasUnpaid && (
            <div className="rounded-[14px] border border-border bg-card p-6">
              <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
                {t("pay.howToPay")}
              </h2>
              <p className="mt-1 text-[14px] text-muted-foreground">{t("pay.howToPayDesc")}</p>

              {/* Unpaid instalments with their per-amount checkout links */}
              <div className="mt-4 space-y-2">
                {instalments
                  .filter((i) => i.status !== "paid")
                  .map((inst, i) => {
                    const link = paymentLinkFor(inst.amount);
                    const overdue = isInstalmentOverdue(inst);
                    return (
                      <div
                        key={i}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-border p-3"
                      >
                        <div className="min-w-0">
                          <div className="text-[14px] font-semibold text-foreground">
                            {inst.label} · {inst.amount}
                          </div>
                          <div className="text-[12px] text-muted-foreground">
                            {t("pay.dueLabel", "Due")}{" "}
                            {new Date(inst.dueDate).toLocaleDateString(undefined, {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </div>
                        </div>
                        {link ? (
                          <a
                            href={link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-primary inline-flex items-center gap-1.5 text-[13px]"
                          >
                            {t("pay.payNow")}
                            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </a>
                        ) : (
                          <button
                            onClick={() => toast.info(t("pay.paymentLinksNote"))}
                            className="btn-secondary inline-flex items-center gap-1.5 text-[13px]"
                          >
                            {t("pay.payNow")}
                            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </button>
                        )}
                        {overdue && (
                          <span
                            className="text-[12px] font-medium"
                            style={{ color: "var(--danger)" }}
                          >
                            {t("pay.overdueLabel")}
                          </span>
                        )}
                      </div>
                    );
                  })}
              </div>

              {/* Payment options — card + Tamara (Tamara hidden until a real link is set) */}
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <PaymentOptionCard
                  icon={<CreditCard className="h-5 w-5" strokeWidth={1.75} />}
                  title={t("pay.option.card")}
                  subtitle={t("pay.option.cardDesc")}
                  accent
                  actionLabel={t("pay.payNow")}
                  actionIcon={<ExternalLink className="h-4 w-4" strokeWidth={1.75} />}
                  onAction={() => {
                    const target = instalments.find(
                      (i) => i.status !== "paid" && paymentLinkFor(i.amount),
                    );
                    const link = target ? paymentLinkFor(target.amount) : undefined;
                    if (link) window.open(link, "_blank", "noopener");
                    else toast.info(t("pay.paymentLinksNote"));
                  }}
                />
                {tamaraLink && (
                  <PaymentOptionCard
                    icon={<Smartphone className="h-5 w-5" strokeWidth={1.75} />}
                    title={t("pay.option.tamara")}
                    subtitle={t("pay.option.tamaraDesc")}
                    actionLabel={t("pay.payNow")}
                    actionIcon={<ExternalLink className="h-4 w-4" strokeWidth={1.75} />}
                    onAction={() => {
                      if (tamaraLink) window.open(tamaraLink, "_blank", "noopener");
                    }}
                  />
                )}
              </div>

              {/* IBAN with QR code */}
              {iban && (
                <div className="mt-4 rounded-[10px] border border-border bg-secondary/20 p-4">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <div className="flex shrink-0 items-center justify-center rounded-[8px] bg-white p-2">
                      <QRCodeSVG
                        value={iban}
                        size={104}
                        level="M"
                        aria-label={t("pay.ibanTitle")}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-foreground" strokeWidth={1.75} />
                        <h3 className="text-[15px] font-semibold text-foreground">
                          {t("pay.ibanTitle")}
                        </h3>
                      </div>
                      <p className="mt-1 text-[13px] text-muted-foreground">
                        {t("pay.ibanScanHint")}
                      </p>
                      <div className="mt-3 space-y-2">
                        {bankName && (
                          <IbanField label={t("pay.bankName", "Bank")} value={bankName} t={t} />
                        )}
                        <IbanField label={t("pay.ibanLabel")} value={iban} t={t} />
                        {accountNo && (
                          <IbanField
                            label={t("pay.accountNo", "Account number")}
                            value={accountNo}
                            t={t}
                          />
                        )}
                        {swiftCode && (
                          <IbanField label={t("pay.swift", "Swift")} value={swiftCode} t={t} />
                        )}
                        {ibanHolder && (
                          <IbanField label={t("pay.ibanHolder")} value={ibanHolder} t={t} />
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <p className="mt-4 text-[12px] text-muted-foreground">{t("pay.paymentLinksNote")}</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function IbanField({
  label,
  value,
  t,
}: {
  label: string;
  value: string;
  t: (key: string, fallback?: string) => string;
}) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success(t("pay.copied"));
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Copy failed");
    }
  };
  return (
    <div className="flex items-center justify-between gap-3 rounded-[6px] border border-border bg-card px-3 py-2">
      <div className="min-w-0">
        <div className="text-[11px] font-medium uppercase tracking-[0.04em] text-muted-foreground">
          {label}
        </div>
        <div className="truncate font-mono text-[14px] text-foreground">{value}</div>
      </div>
      <button
        onClick={copy}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-[6px] border border-border px-2.5 py-1.5 text-[12px] font-medium text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
      >
        {copied ? (
          <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} />
        ) : (
          <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
        )}
        {copied ? t("pay.copied") : t("pay.copy")}
      </button>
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
  actionLabel,
  actionIcon,
  onAction,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  accent?: boolean;
  actionLabel?: string;
  actionIcon?: React.ReactNode;
  onAction?: () => void;
}) {
  return (
    <div
      className={cn(
        "flex flex-col rounded-[10px] border p-4",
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
      <div className="mt-0.5 flex-1 text-[12px] text-muted-foreground">{subtitle}</div>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-3 inline-flex items-center gap-1.5 self-start rounded-[6px] border border-border bg-card px-3 py-1.5 text-[13px] font-medium text-foreground transition-colors hover:border-foreground"
        >
          {actionIcon}
          {actionLabel}
        </button>
      )}
    </div>
  );
}
