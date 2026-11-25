import { useState } from "react";
import { Copy, Check, FileText } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  type MessageTemplate,
  type TemplateCategory,
  SEED_TEMPLATES,
  TEMPLATE_CATEGORIES,
  TEMPLATE_CATEGORY_ORDER,
  MERGE_FIELD_LABELS,
  fillTemplate,
} from "@/lib/message-templates";

/**
 * Message template library — the guidebook's Saudi Arabic scripts.
 *
 * CSMs browse templates by category, read the Arabic text (right-to-left,
 * IBM Plex Sans Arabic), see the merge fields, and copy with one tap.
 * Admins can edit templates (future: backed by a Cloud table).
 */
export function MessageTemplates() {
  const [filter, setFilter] = useState<TemplateCategory | "all">("all");
  const [copied, setCopied] = useState<string | null>(null);

  const templates =
    filter === "all" ? SEED_TEMPLATES : SEED_TEMPLATES.filter((t) => t.category === filter);

  const handleCopy = async (template: MessageTemplate) => {
    try {
      await navigator.clipboard.writeText(template.arabicText);
      setCopied(template.id);
      toast.success("Copied to clipboard");
      setTimeout(() => setCopied((c) => (c === template.id ? null : c)), 2000);
    } catch {
      toast.error("Couldn't copy — select the text and copy manually");
    }
  };

  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="mb-4">
        <h2 className="font-display text-[18px] font-bold leading-tight text-foreground">
          Message templates
        </h2>
        <p className="text-[13px] text-muted-foreground">
          Saudi Arabic scripts from the guidebook. Copy, fill the merge fields, and send via
          WhatsApp.
        </p>
      </div>

      {/* Category filter */}
      <div className="mb-5 flex flex-wrap gap-1.5">
        <FilterChip active={filter === "all"} onClick={() => setFilter("all")} label="All" />
        {TEMPLATE_CATEGORY_ORDER.map((cat) => (
          <FilterChip
            key={cat}
            active={filter === cat}
            onClick={() => setFilter(cat)}
            label={TEMPLATE_CATEGORIES[cat]}
          />
        ))}
      </div>

      {/* Template cards */}
      <div className="space-y-4">
        {templates.map((template) => (
          <TemplateCard
            key={template.id}
            template={template}
            copied={copied === template.id}
            onCopy={() => void handleCopy(template)}
          />
        ))}
      </div>
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "rounded-[6px] border px-3 py-1.5 text-[13px] font-medium transition-colors",
        active
          ? "border-foreground bg-secondary text-foreground"
          : "border-border text-muted-foreground hover:border-foreground hover:text-foreground",
      )}
    >
      {label}
    </button>
  );
}

function TemplateCard({
  template,
  copied,
  onCopy,
}: {
  template: MessageTemplate;
  copied: boolean;
  onCopy: () => void;
}) {
  return (
    <div className="rounded-[10px] border border-border bg-background/50 p-4">
      {/* Header */}
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="rounded-[4px] bg-secondary px-2 py-0.5 text-[11px] font-medium uppercase tracking-[0.04em] text-muted-foreground">
              {TEMPLATE_CATEGORIES[template.category]}
            </span>
          </div>
          <h3 className="mt-1.5 text-[15px] font-semibold text-foreground">{template.title}</h3>
          <p className="mt-0.5 text-[13px] text-muted-foreground">{template.whenToUse}</p>
        </div>
        <button
          onClick={onCopy}
          className={cn(
            "flex flex-none items-center gap-1.5 rounded-[6px] border px-3 py-2 text-[13px] font-medium transition-colors",
            copied
              ? "border-[var(--success)] text-[var(--success)]"
              : "border-border text-foreground hover:border-foreground",
          )}
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
              Copy
            </>
          )}
        </button>
      </div>

      {/* Arabic text — RTL with IBM Plex Sans Arabic */}
      <div
        dir="rtl"
        lang="ar"
        className="whitespace-pre-wrap rounded-[8px] bg-secondary/40 p-4 text-[14px] leading-relaxed text-foreground"
        style={{ fontFamily: "var(--font-arabic)" }}
      >
        {template.arabicText}
      </div>

      {/* Merge fields */}
      {template.fields.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="flex items-center gap-1 text-[12px] text-muted-foreground">
            <FileText className="h-3 w-3" strokeWidth={1.75} />
            Fields:
          </span>
          {template.fields.map((field) => (
            <span
              key={field}
              className="rounded-[4px] border border-border px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
            >
              {`{{${field}}}`}
              <span className="text-muted-foreground/60">
                {" · "}
                {MERGE_FIELD_LABELS[field] ?? field}
              </span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
