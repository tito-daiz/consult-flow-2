/**
 * Refund case files (audit item A19).
 *
 * One record per refund case holding chats, recordings and notes. The CSM
 * builds the case file when a refund is requested; leadership reviews it.
 * Facts only — the CSM never determines eligibility.
 */

import { useState } from "react";
import { FileText, Plus, MessageSquare, Video, StickyNote, Lock } from "lucide-react";
import { useStore } from "@/lib/store";
import { daysSince } from "@/lib/demo-store";
import { cn } from "@/lib/utils";
import type { Student, Staff } from "@/lib/types";
import type { RefundCase } from "@/lib/refund-cases";

const inputCls =
  "block w-full rounded-[6px] border border-border bg-card px-3.5 py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2";

const SECTION_META: Record<
  "chats" | "recordings" | "notes",
  { label: string; icon: typeof FileText; placeholder: string }
> = {
  chats: {
    label: "Chat excerpts",
    icon: MessageSquare,
    placeholder: "Paste a chat excerpt from the private WhatsApp group…",
  },
  recordings: {
    label: "Recording links",
    icon: Video,
    placeholder: "Paste a recording link (coaching session, call, etc.)…",
  },
  notes: {
    label: "Notes",
    icon: StickyNote,
    placeholder: "Add a note for the case file…",
  },
};

function CaseEntryList({
  entries,
  staff,
}: {
  entries: { text: string; at: string; by: string }[];
  staff: Staff[];
}) {
  if (entries.length === 0) {
    return <p className="text-[13px] italic text-muted-foreground">No entries yet.</p>;
  }
  return (
    <div className="space-y-2">
      {entries.map((e, i) => {
        const author = staff.find((s) => s.id === e.by);
        return (
          <div key={i} className="rounded-[6px] border border-border bg-secondary/20 p-3">
            <p className="text-[14px] whitespace-pre-wrap text-foreground">{e.text}</p>
            <p className="mt-1.5 text-[12px] text-muted-foreground">
              {author?.name ?? "CSM"} · {daysSince(e.at)}d ago
            </p>
          </div>
        );
      })}
    </div>
  );
}

function RefundCaseCard({
  caseFile,
  student,
  staff,
  currentStaffId,
  role,
}: {
  caseFile: RefundCase;
  student: Student;
  staff: Staff[];
  currentStaffId: string;
  role: "csm" | "head_csm" | "leadership";
}) {
  const { addRefundCaseEntry, closeRefundCase } = useStore();
  const [section, setSection] = useState<"chats" | "recordings" | "notes">("notes");
  const [text, setText] = useState("");

  const isCsm = role === "csm";
  const isOpen = caseFile.status === "open";
  const meta = SECTION_META[section];
  const Icon = meta.icon;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    void addRefundCaseEntry(student.id, caseFile.id, section, text.trim(), currentStaffId);
    setText("");
  };

  return (
    <div
      className={cn(
        "rounded-[14px] border bg-card p-6",
        isOpen ? "border-border" : "border-border opacity-70",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "rounded-[4px] px-2 py-0.5 text-[11px] font-medium uppercase tracking-[0.04em]",
                isOpen
                  ? "bg-[var(--warning)]/15 text-[var(--warning)]"
                  : "bg-secondary text-muted-foreground",
              )}
            >
              {caseFile.status}
            </span>
            <span className="text-[12px] tabular-nums text-muted-foreground">
              Opened {daysSince(caseFile.createdAt)}d ago
            </span>
          </div>
          <h3 className="mt-1.5 font-display text-[16px] font-bold leading-tight text-foreground">
            Refund case file
          </h3>
        </div>
        {isCsm && isOpen && (
          <button
            onClick={() => void closeRefundCase(student.id, caseFile.id)}
            className="flex-none rounded-[6px] border border-border px-3.5 py-2 text-[13px] font-medium text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
          >
            Close case
          </button>
        )}
      </div>

      {/* Sections */}
      <div className="mt-4 space-y-4">
        {(["chats", "recordings", "notes"] as const).map((sec) => {
          const secMeta = SECTION_META[sec];
          const SecIcon = secMeta.icon;
          return (
            <div key={sec}>
              <div className="mb-1.5 flex items-center gap-1.5">
                <SecIcon className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                <span className="text-[12px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
                  {secMeta.label}
                </span>
              </div>
              <CaseEntryList entries={caseFile[sec]} staff={staff} />
            </div>
          );
        })}
      </div>

      {/* Add entry — CSM only, only while open */}
      {isCsm && isOpen && (
        <form onSubmit={handleAdd} className="mt-4 space-y-2" noValidate>
          <div className="flex gap-1 rounded-[6px] border border-border p-1">
            {(["notes", "chats", "recordings"] as const).map((sec) => {
              const SecIcon = SECTION_META[sec].icon;
              return (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setSection(sec)}
                  className={cn(
                    "flex flex-1 items-center justify-center gap-1.5 rounded-[4px] px-2.5 py-1.5 text-[12px] font-medium transition-colors",
                    section === sec
                      ? "bg-secondary text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <SecIcon className="h-3.5 w-3.5" strokeWidth={1.75} />
                  {SECTION_META[sec].label}
                </button>
              );
            })}
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={meta.placeholder}
            rows={2}
            className={cn(inputCls, "resize-none")}
            autoFocus
          />
          <button type="submit" disabled={!text.trim()} className="btn-secondary">
            <Plus className="h-[16px] w-[16px]" strokeWidth={1.75} />
            Add to case file
          </button>
        </form>
      )}

      <div className="mt-4 flex items-start gap-1.5 rounded-[6px] border border-border bg-secondary/20 px-3.5 py-2.5">
        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" strokeWidth={1.75} />
        <p className="text-[12px] text-muted-foreground">
          Facts only. Eligibility and refund decisions are made by management — not the CSM.
        </p>
      </div>
    </div>
  );
}

export function RefundCaseFilesSection({
  student,
  staff,
  role,
  currentStaffId,
}: {
  student: Student;
  staff: Staff[];
  role: "csm" | "head_csm" | "leadership";
  currentStaffId: string;
}) {
  const cases = student.refundCases ?? [];

  if (cases.length === 0) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <FileText className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
        <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
          Refund case files
        </h2>
      </div>
      <p className="text-[13px] text-muted-foreground">
        One record per refund case — chats, recordings and notes. Facts only; management decides.
      </p>
      {cases
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((c) => (
          <RefundCaseCard
            key={c.id}
            caseFile={c}
            student={student}
            staff={staff}
            currentStaffId={currentStaffId}
            role={role}
          />
        ))}
    </div>
  );
}
