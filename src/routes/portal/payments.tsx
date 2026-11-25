import { createFileRoute } from "@tanstack/react-router";
import { PortalPayments } from "@/components/portal-payments";

export const Route = createFileRoute("/portal/payments")({
  head: () => ({
    meta: [
      { title: "Payments — Khallek Msaytar" },
      {
        name: "description",
        content: "Your instalment schedule and payment options.",
      },
      { property: "og:title", content: "Payments — Khallek Msaytar" },
      {
        property: "og:description",
        content: "Your instalment schedule and payment options.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PaymentsPage,
});

function PaymentsPage() {
  return <PortalPayments />;
}
