import { createFileRoute } from "@tanstack/react-router";
import { AccountSettingsPage } from "@/components/account-settings-page";

export const Route = createFileRoute("/portal/account")({
  head: () => ({
    meta: [
      { title: "Account settings — Khallek Msaytar" },
      {
        name: "description",
        content: "Manage your account settings, time zone, and program pause.",
      },
      { property: "og:title", content: "Account settings — Khallek Msaytar" },
      {
        property: "og:description",
        content: "Manage your account settings, time zone, and program pause.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AccountSettingsRoute,
});

function AccountSettingsRoute() {
  return <AccountSettingsPage />;
}
