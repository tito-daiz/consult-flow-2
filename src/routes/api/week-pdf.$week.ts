/**
 * Week PDF proxy — serves the official weekly program PDF through the
 * app's own origin so browsers that block third-party file-storage domains
 * (ad blockers, privacy extensions, etc.) still load it.
 *
 * The PDF itself lives in cloud storage; this route fetches it server-side
 * and streams it back with the correct content-type and caching headers.
 */

import { createFileRoute } from "@tanstack/react-router";
import { getWeekPdfSourceUrl, TOTAL_WEEKS } from "@/lib/program-data";

export const Route = createFileRoute("/api/week-pdf/$week")({
  server: {
    handlers: {
      GET: async (ctx) => {
        const weekNum = Number(ctx.params.week);
        if (!Number.isFinite(weekNum) || weekNum < 1 || weekNum > TOTAL_WEEKS) {
          return new Response("Not found", { status: 404 });
        }

        const sourceUrl = getWeekPdfSourceUrl(weekNum);
        if (!sourceUrl || sourceUrl === "#") {
          return new Response("Not found", { status: 404 });
        }

        try {
          const upstream = await fetch(sourceUrl);
          if (!upstream.ok || !upstream.body) {
            return new Response("Failed to fetch PDF", { status: 502 });
          }

          const headers = new Headers();
          headers.set("Content-Type", "application/pdf");
          headers.set("Content-Disposition", `inline; filename="week-${weekNum}.pdf"`);
          headers.set("Cache-Control", "public, max-age=31536000, immutable");
          headers.set("Access-Control-Allow-Origin", "*");

          return new Response(upstream.body, { status: 200, headers });
        } catch {
          return new Response("Failed to fetch PDF", { status: 502 });
        }
      },
    },
  },
});
