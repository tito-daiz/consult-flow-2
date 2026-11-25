import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Compass, ArrowLeft, Database, Trophy, type LucideIcon } from "lucide-react";

function RoleIcon({ icon, accent }: { icon: LucideIcon; accent: string }) {
  const Glyph = icon;
  return <Glyph className="h-5 w-5" strokeWidth={1.75} style={{ color: accent }} />;
}
import {
  WORKSPACES,
  ALL_FEATURES,
  PRIORITY_FILTERS,
  PRIORITY_META,
  type Priority,
  type Workspace,
} from "@/lib/app-map-data";

export const Route = createFileRoute("/map")({
  head: () => ({
    meta: [
      { title: "App Map — Khallek Msaytar" },
      {
        name: "description",
        content:
          "A visual map of every workspace and feature in the Khallek Msaytar coaching portal and operations command center.",
      },
      { property: "og:title", content: "App Map — Khallek Msaytar" },
      {
        property: "og:description",
        content:
          "A visual map of every workspace and feature in the Khallek Msaytar coaching portal and operations command center.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AppMapPage,
});

function AppMapPage() {
  const [active, setActive] = useState<Priority | "all">("all");
  const [openWs, setOpenWs] = useState<string | null>(null);

  const visibleWorkspaces =
    active === "all"
      ? WORKSPACES
      : WORKSPACES.map((w) => ({
          ...w,
          features: w.features.filter((f) => f.priority === active),
        })).filter((w) => w.features.length > 0);

  const counts = PRIORITY_FILTERS.map((p) => ({
    p,
    n: ALL_FEATURES.filter((f) => f.priority === p).length,
  }));

  return (
    <div className="min-h-screen bg-background">
      <section className="lime-band">
        <div className="mx-auto flex w-full max-w-[1100px] flex-col px-5 pb-14 pt-12 sm:px-6">
          <Link
            to="/auth"
            className="mb-6 inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)]"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
            Back to sign in
          </Link>
          <div className="flex items-center gap-3">
            <Compass className="h-8 w-8" strokeWidth={1.75} style={{ color: "var(--ink)" }} />
            <h1
              className="font-display text-[34px] font-extrabold leading-[1.05] sm:text-[40px]"
              style={{ color: "var(--ink)" }}
            >
              How the app fits together
            </h1>
          </div>
          <p className="mt-3 max-w-[640px] text-[15px]" style={{ color: "var(--ink-muted)" }}>
            One map of every workspace and feature we've built. Four roles, one shared database, and
            a synced copy sent to the CRM. Tap a workspace to expand its features, or filter by
            priority.
          </p>
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1100px] px-5 pb-20 sm:px-6">
        <HubDiagram />

        <div className="mt-10 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">
            Filter:
          </span>
          <FilterChip
            label="All"
            count={ALL_FEATURES.length}
            active={active === "all"}
            onClick={() => setActive("all")}
          />
          {counts.map(({ p, n }) => (
            <FilterChip
              key={p}
              label={PRIORITY_META[p].label}
              sub={PRIORITY_META[p].sub}
              count={n}
              active={active === p}
              dot={PRIORITY_META[p].dot}
              onClick={() => setActive(p)}
            />
          ))}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {visibleWorkspaces.map((w) => (
            <WorkspaceCard
              key={w.id}
              workspace={w}
              open={openWs === w.id}
              onToggle={() => setOpenWs((cur) => (cur === w.id ? null : w.id))}
            />
          ))}
        </div>

        <div className="mt-10 rounded-[14px] border border-border bg-card p-5">
          <div className="section-label">Priority legend</div>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {PRIORITY_FILTERS.map((p) => (
              <div key={p} className="flex items-start gap-2.5">
                <span
                  className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ background: PRIORITY_META[p].dot }}
                />
                <div>
                  <div className="text-[13px] font-semibold text-foreground">
                    {PRIORITY_META[p].label}
                  </div>
                  <div className="text-[12px] text-muted-foreground">{PRIORITY_META[p].sub}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="mt-8 text-center text-[13px] text-muted-foreground">
          © 2026 Khallek Msaytar — {ALL_FEATURES.length} features across {WORKSPACES.length}{" "}
          workspaces, one Cloud database.
        </p>
      </div>
    </div>
  );
}

function HubDiagram() {
  const positions: Record<string, string> = {
    student: "lg:col-start-1 lg:row-start-1",
    coach: "lg:col-start-3 lg:row-start-1",
    csm: "lg:col-start-1 lg:row-start-3",
    leadership: "lg:col-start-3 lg:row-start-3",
  };
  const roles = WORKSPACES.flatMap((w) => {
    const pos = positions[w.id];
    return pos ? [{ id: w.id, name: w.name, who: w.who, icon: w.icon, accent: w.accent, pos }] : [];
  });

  return (
    <div className="relative -mt-8 rounded-[18px] border border-border bg-card p-5 sm:p-7">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:grid-rows-3 lg:gap-3">
        <div className="lg:col-start-2 lg:row-start-2">
          <div className="flex h-full flex-col items-center justify-center rounded-[16px] border-2 border-dashed border-[var(--ink)]/25 bg-[var(--ink)]/5 p-5 text-center">
            <div
              className="flex h-14 w-14 items-center justify-center rounded-full"
              style={{ background: "var(--ink)" }}
            >
              <Database className="h-7 w-7" strokeWidth={1.75} style={{ color: "var(--accent)" }} />
            </div>
            <div className="mt-3 text-[15px] font-bold text-foreground">Cloud database</div>
            <div className="mt-1 text-[12px] text-muted-foreground">The single source of truth</div>
            <div className="mt-3 flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
              <Trophy className="h-3 w-3" strokeWidth={2} style={{ color: "var(--signal)" }} />
              Synced copy → CRM
            </div>
          </div>
        </div>

        {roles.map((r) => {
          return (
            <div
              key={r.id}
              className={`flex items-center gap-3 rounded-[12px] border border-border bg-background p-3.5 ${r.pos}`}
            >
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px]"
                style={{ background: `${r.accent}1f` }}
              >
                <RoleIcon icon={r.icon} accent={r.accent} />
              </div>
              <div className="min-w-0">
                <div className="text-[13px] font-semibold text-foreground">{r.name}</div>
                <div className="truncate text-[11px] text-muted-foreground">{r.who}</div>
              </div>
            </div>
          );
        })}
      </div>

      <p className="mt-4 text-center text-[12px] text-muted-foreground">
        Every role reads from and writes to the same Cloud database. The CRM receives a synced copy
        — and owns invoices & payments (the one money exception).
      </p>
    </div>
  );
}

function WorkspaceCard({
  workspace,
  open,
  onToggle,
}: {
  workspace: Workspace;
  open: boolean;
  onToggle: () => void;
}) {
  const Icon = workspace.icon;
  return (
    <div className="overflow-hidden rounded-[14px] border border-border bg-card">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center gap-3.5 p-5 text-left transition-colors hover:bg-secondary/50"
        aria-expanded={open}
      >
        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px]"
          style={{ background: `${workspace.accent}1f` }}
        >
          <Icon className="h-6 w-6" strokeWidth={1.75} style={{ color: workspace.accent }} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="text-[16px] font-bold text-foreground">{workspace.name}</h3>
            <span className="rounded-full border border-border bg-secondary px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              {workspace.features.length}
            </span>
          </div>
          <p className="mt-0.5 text-[12px] text-muted-foreground">{workspace.who}</p>
        </div>
        <Chevron open={open} />
      </button>

      <p className="px-5 pb-4 text-[13px] text-muted-foreground">{workspace.blurb}</p>

      {open && (
        <div className="border-t border-border bg-secondary/30 p-4">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {workspace.features.map((f) => {
              const FIcon: LucideIcon = f.icon;
              const meta = PRIORITY_META[f.priority];
              return (
                <div
                  key={f.id}
                  className="group rounded-[10px] border border-border bg-card p-3.5 transition-shadow hover:shadow-[0_4px_14px_-6px_rgba(11,31,26,0.18)]"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-secondary">
                      <FIcon
                        className="h-4 w-4"
                        strokeWidth={1.75}
                        style={{ color: "var(--ink)" }}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-semibold text-foreground">{f.label}</span>
                        <span
                          className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[10px] font-semibold ${meta.chip}`}
                        >
                          {meta.label.replace("Priority ", "P")}
                        </span>
                      </div>
                      <p className="mt-1 text-[12px] leading-snug text-muted-foreground">
                        {f.blurb}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      className={`h-5 w-5 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function FilterChip({
  label,
  sub,
  count,
  active,
  dot,
  onClick,
}: {
  label: string;
  sub?: string;
  count: number;
  active: boolean;
  dot?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={sub}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors ${
        active
          ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--accent)]"
          : "border-border bg-card text-foreground hover:bg-secondary"
      }`}
    >
      {dot && (
        <span
          className="h-2 w-2 rounded-full"
          style={{ background: active ? "var(--accent)" : dot }}
        />
      )}
      {label}
      <span
        className={`rounded-full px-1.5 text-[10px] ${
          active
            ? "bg-[var(--accent)]/20 text-[var(--accent)]"
            : "bg-secondary text-muted-foreground"
        }`}
      >
        {count}
      </span>
    </button>
  );
}
