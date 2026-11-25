/**
 * Refund case files (audit item A19).
 *
 * One record per refund case holding chats, recordings and notes. The CSM
 * builds the case file when a refund is requested; leadership reviews it.
 * The CSM never determines eligibility — the case file holds facts only.
 */

export interface RefundCaseEntry {
  /** Free-text note (a chat excerpt, a summary, etc.). */
  text: string;
  /** When the entry was added (ISO). */
  at: string;
  /** Staff id of who added it. */
  by: string;
}

export interface RefundCase {
  id: string;
  /** Links to the approval request this case belongs to. */
  approvalId: string;
  /** "open" = under review; "closed" = decided. */
  status: "open" | "closed";
  /** Chat excerpts and notes from the private WhatsApp group. */
  chats: RefundCaseEntry[];
  /** Recording links (e.g. coaching session recordings, call recordings). */
  recordings: RefundCaseEntry[];
  /** Free-form notes added by the CSM or leadership. */
  notes: RefundCaseEntry[];
  /** When the case was created (ISO). */
  createdAt: string;
  /** When the case was closed (ISO). */
  closedAt?: string | undefined;
}

export function createRefundCase(approvalId: string, createdBy: string): RefundCase {
  const now = new Date().toISOString();
  return {
    id: `rc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    approvalId,
    status: "open",
    chats: [],
    recordings: [],
    notes: [
      {
        text: "Case file opened. Facts only — eligibility is decided by management.",
        at: now,
        by: createdBy,
      },
    ],
    createdAt: now,
  };
}

export function mutateOpenRefundCase(
  s: import("./types").Student,
  approvalId: string,
  createdBy: string,
): import("./types").Student {
  const existing = s.refundCases ?? [];
  // Don't create a duplicate case for the same approval.
  if (existing.some((c) => c.approvalId === approvalId)) return s;
  const newCase = createRefundCase(approvalId, createdBy);
  return { ...s, refundCases: [...existing, newCase] };
}

export function mutateAddRefundCaseEntry(
  s: import("./types").Student,
  caseId: string,
  section: "chats" | "recordings" | "notes",
  text: string,
  by: string,
): import("./types").Student {
  const cases = s.refundCases ?? [];
  const updated = cases.map((c) => {
    if (c.id !== caseId) return c;
    const entry: RefundCaseEntry = { text, at: new Date().toISOString(), by };
    return { ...c, [section]: [...c[section], entry] };
  });
  return { ...s, refundCases: updated };
}

export function mutateCloseRefundCase(
  s: import("./types").Student,
  caseId: string,
): import("./types").Student {
  const cases = s.refundCases ?? [];
  const updated = cases.map((c) =>
    c.id === caseId ? { ...c, status: "closed" as const, closedAt: new Date().toISOString() } : c,
  );
  return { ...s, refundCases: updated };
}
