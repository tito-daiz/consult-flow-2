import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/legal/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service — Khallek Msaytar" },
      {
        name: "description",
        content: "The terms and conditions for using the Khallek Msaytar portal.",
      },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <div className="mx-auto w-full max-w-[720px] space-y-6 px-5 py-12 sm:px-6">
      <h1 className="font-display text-[28px] font-extrabold leading-tight text-foreground">
        Terms of Service
      </h1>
      <div className="space-y-4 text-[15px] leading-relaxed text-foreground">
        <p className="text-muted-foreground">
          This is a placeholder terms of service. Replace it with your real legal text before
          launching to real students.
        </p>
        <h2 className="font-display text-[18px] font-bold text-foreground">Your account</h2>
        <p>
          You are responsible for keeping your password confidential. Do not share your account
          credentials with anyone.
        </p>
        <h2 className="font-display text-[18px] font-bold text-foreground">Acceptable use</h2>
        <p>
          You agree to use the portal for its intended purpose — completing your 12-week coaching
          program. Do not attempt to access data that is not assigned to you.
        </p>
      </div>
    </div>
  );
}
