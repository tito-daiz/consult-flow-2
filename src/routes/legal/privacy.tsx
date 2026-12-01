import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/legal/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — Khallek Msaytar" },
      {
        name: "description",
        content: "How Khallek Msaytar collects, uses, and protects your personal data.",
      },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <div className="mx-auto w-full max-w-[720px] space-y-6 px-5 py-12 sm:px-6">
      <h1 className="font-display text-[28px] font-extrabold leading-tight text-foreground">
        Privacy Policy
      </h1>
      <div className="space-y-4 text-[15px] leading-relaxed text-foreground">
        <p className="text-muted-foreground">
          This is a placeholder privacy policy. Replace it with your real legal text before
          launching to real students.
        </p>
        <h2 className="font-display text-[18px] font-bold text-foreground">What data we collect</h2>
        <p>
          We collect your name, email address, phone number, and the work you submit as part of the
          program (homework, check-ins, session feedback, and outcome logs). Your conversations with
          your coach and Customer Success Manager in the portal chat are also stored.
        </p>
        <h2 className="font-display text-[18px] font-bold text-foreground">Who can see it</h2>
        <p>
          Your progress and conversations are visible to your assigned coach, your Customer Success
          Manager, and the operations team. Coaches and Customer Success Managers see only their own
          assigned students. Operations leadership can see all students.
        </p>
        <h2 className="font-display text-[18px] font-bold text-foreground">How long we keep it</h2>
        <p>
          We retain your data for the duration of your program and for a reasonable period afterward
          for record-keeping and support. You can request deletion of your data at any time by
          contacting your operations team.
        </p>
      </div>
    </div>
  );
}
