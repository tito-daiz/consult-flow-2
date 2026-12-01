import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, XCircle, AlertTriangle, Settings } from "lucide-react";
import { getConfigHealth } from "@/lib/config-health.functions";
import type { ConfigItem } from "@/lib/config-health.functions";

export function ConfigHealthPanel() {
  const getConfigHealthFn = useServerFn(getConfigHealth);
  const { data } = useQuery({
    queryKey: ["configHealth"],
    queryFn: () => getConfigHealthFn({ data: undefined }),
  });

  const items = (data ?? []) as ConfigItem[];
  const setCount = items.filter((i) => i.status === "set").length;
  const warningCount = items.filter((i) => i.status === "warning").length;
  const missingCount = items.filter((i) => i.status === "missing").length;
  const placeholderCount = items.filter((i) => i.status === "placeholder").length;

  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="mb-4 flex items-center gap-2">
        <Settings className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
        <div className="section-label">Configuration Health</div>
      </div>

      <div className="mb-4 flex gap-4 text-[13px]">
        <span className="flex items-center gap-1.5 text-foreground">
          <CheckCircle2 className="h-3.5 w-3.5 text-foreground" strokeWidth={1.75} />
          {setCount} set
        </span>
        {warningCount > 0 && (
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <AlertTriangle className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
            {warningCount} warning
          </span>
        )}
        {missingCount > 0 && (
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <XCircle className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
            {missingCount} missing
          </span>
        )}
        {placeholderCount > 0 && (
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <AlertTriangle className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
            {placeholderCount} placeholder
          </span>
        )}
      </div>

      <div className="divide-y divide-border">
        {items.map((item) => (
          <div key={item.key} className="flex items-start gap-3 py-3">
            {item.status === "set" ? (
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-foreground"
                strokeWidth={1.75}
              />
            ) : item.status === "missing" ? (
              <XCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
                strokeWidth={1.75}
              />
            ) : (
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
                strokeWidth={1.75}
              />
            )}
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="text-[14px] font-semibold text-foreground">{item.label}</span>
                <span
                  className="rounded-full px-2 py-0.5 text-[11px] font-medium"
                  style={{
                    backgroundColor:
                      item.status === "set"
                        ? "var(--accent)"
                        : item.status === "warning"
                          ? "color-mix(in oklab, var(--primary) 18%, var(--card))"
                          : "var(--secondary)",
                    color: "var(--foreground)",
                  }}
                >
                  {item.status}
                </span>
                <span className="text-[11px] text-muted-foreground">{item.category}</span>
              </div>
              <p className="mt-0.5 text-[12px] text-muted-foreground">{item.hint}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
