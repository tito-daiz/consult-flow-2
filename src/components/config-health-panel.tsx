import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, XCircle, AlertTriangle, Settings, Send } from "lucide-react";
import { getConfigHealth } from "@/lib/config-health.functions";
import { testCrmWebhooksFn } from "@/lib/crm.functions";
import type { ConfigItem } from "@/lib/config-health.functions";
import { publicConfig } from "@/lib/config";

export function ConfigHealthPanel() {
  const getConfigHealthFn = useServerFn(getConfigHealth);
  const testCrmWebhooks = useServerFn(testCrmWebhooksFn);
  const { data } = useQuery({
    queryKey: ["configHealth"],
    queryFn: () => getConfigHealthFn({ data: undefined }),
  });
  const [testing, setTesting] = useState(false);
  const [testResults, setTestResults] = useState<Array<{
    eventKey: string;
    envKey: string;
    status: "ok" | "missing" | "error";
    detail?: string;
  }> | null>(null);

  const items = (data ?? []) as ConfigItem[];
  const setCount = items.filter((i) => i.status === "set").length;
  const warningCount = items.filter((i) => i.status === "warning").length;
  const missingCount = items.filter((i) => i.status === "missing").length;
  const placeholderCount = items.filter((i) => i.status === "placeholder").length;

  const handleTest = async () => {
    setTesting(true);
    try {
      const results = await testCrmWebhooks({ data: undefined });
      setTestResults(results);
    } catch {
      setTestResults([]);
    }
    setTesting(false);
  };

  return (
    <div className="rounded-[14px] border border-border bg-card p-6">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Settings className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
          <div className="section-label">Configuration Health</div>
        </div>
        {publicConfig.isStaging && (
          <button
            onClick={handleTest}
            disabled={testing}
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-background px-3 py-1.5 text-[13px] font-medium text-foreground transition-colors hover:border-foreground disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
            {testing ? "Testing…" : "Test CRM webhooks"}
          </button>
        )}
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

      {testResults && (
        <div className="mb-4 rounded-[10px] border border-border bg-background p-4">
          <div className="section-label mb-2">CRM Webhook Test Results</div>
          {testResults.length === 0 ? (
            <p className="text-[13px] text-muted-foreground">No results returned.</p>
          ) : (
            <div className="space-y-1.5">
              {testResults.map((r) => (
                <div key={r.eventKey} className="flex items-center gap-2 text-[13px]">
                  {r.status === "ok" ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-foreground" strokeWidth={1.75} />
                  ) : r.status === "missing" ? (
                    <XCircle className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                  ) : (
                    <AlertTriangle
                      className="h-3.5 w-3.5 text-muted-foreground"
                      strokeWidth={1.75}
                    />
                  )}
                  <span className="font-medium text-foreground">{r.eventKey}</span>
                  <span className="text-muted-foreground">
                    {r.status === "missing" ? "URL not set" : (r.detail ?? r.status)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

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
