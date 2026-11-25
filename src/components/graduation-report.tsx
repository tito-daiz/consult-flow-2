/**
 * Graduation report builder (guidebook section 06, item 19) — UI component.
 *
 * Shows the auto-drafted before/after summary pulled from verified data.
 * The CSM reviews, edits, and saves it before the Week 12 call.
 * The guidebook warns against exaggerating results.
 *
 * Visible to CSM and leadership only, in the final stretch (Week 10+) or
 * after exit.
 */

import { useState, useEffect } from "react";
import { FileText, Check, Edit3, Save } from "lucide-react";
import { useStore } from "@/lib/store";
import type { Student, Staff } from "@/lib/types";
import { buildGraduationReport } from "@/lib/graduation-report";
import { cn } from "@/lib/utils";

export function GraduationReportSection({
  student,
  staff,
  currentStaffId,
}: {
  student: Student;
  staff: Staff[];
  currentStaffId: string;
}) {
  const { saveGraduationReport } = useStore();
  const draft = buildGraduationReport(student);
  const saved = student.graduationReport;
  const displayText = saved?.savedText ?? draft;
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(displayText);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!editing) setText(displayText);
  }, [displayText, editing]);

  const handleSave = async () => {
    setSaving(true);
    await saveGraduationReport(student.id, text, saved?.reviewed ?? false);
    setEditing(false);
    setSaving(false);
  };

  const handleReview = async () => {
    setSaving(true);
    await saveGraduationReport(student.id, text, true);
    setSaving(false);
  };

  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className="section-label mb-1">Graduation report</div>
          <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
            Before &amp; after summary
          </h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Auto-drafted from verified data. Review and edit before the Week 12 call — the guidebook
            warns against exaggerating results.
          </p>
        </div>
        {saved?.reviewed && (
          <span
            className="inline-flex shrink-0 items-center gap-1.5 rounded-[6px] border px-2.5 py-1 text-[12px] font-medium"
            style={{ borderColor: "var(--signal)", color: "var(--signal)" }}
          >
            <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
            Reviewed
          </span>
        )}
      </div>

      {/* Status bar */}
      <div className="mt-4 flex flex-wrap items-center gap-3 text-[12px] text-muted-foreground">
        {saved?.savedAt ? (
          <span className="inline-flex items-center gap-1.5">
            <FileText className="h-3.5 w-3.5" strokeWidth={1.75} />
            Last saved{" "}
            {new Date(saved.savedAt).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5">
            <FileText className="h-3.5 w-3.5" strokeWidth={1.75} />
            Not yet saved — showing auto-draft
          </span>
        )}
      </div>

      {/* Editor / viewer */}
      {editing ? (
        <div className="mt-4">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={24}
            className="block w-full rounded-[8px] border border-border bg-card px-3.5 py-3 font-mono text-[13px] leading-relaxed text-foreground focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="btn-primary inline-flex items-center gap-1.5"
            >
              <Save className="h-4 w-4" strokeWidth={1.75} />
              Save
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setText(displayText);
              }}
              disabled={saving}
              className="btn-secondary"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-4">
          <pre
            className={cn(
              "whitespace-pre-wrap rounded-[8px] border border-border bg-secondary/20 p-4 font-mono text-[13px] leading-relaxed text-foreground",
            )}
          >
            {displayText}
          </pre>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setText(displayText);
                setEditing(true);
              }}
              className="btn-secondary inline-flex items-center gap-1.5"
            >
              <Edit3 className="h-4 w-4" strokeWidth={1.75} />
              Edit report
            </button>
            <button
              type="button"
              onClick={handleReview}
              disabled={saving}
              className="btn-primary inline-flex items-center gap-1.5"
            >
              <Check className="h-4 w-4" strokeWidth={1.75} />
              {saved?.reviewed ? "Mark reviewed again" : "Mark as reviewed"}
            </button>
          </div>
        </div>
      )}

      <p className="mt-4 text-[12px] text-muted-foreground">
        Only verified outcomes appear in the counts. Unverified outcomes are listed separately so
        the CSM can follow up before finalising the report.
      </p>
    </div>
  );
}
