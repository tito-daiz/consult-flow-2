/**
 * Call workspace framework data (guidebook section 04).
 *
 * Each of the six mandatory CSM calls has:
 *   - an automatic prep pack (what to review beforehand)
 *   - the agenda with timings
 *   - the questions in Saudi Arabic
 *   - a warning-sign checklist
 *   - the documentation form fields the CSM fills in
 *
 * The Week 7 (midpoint) version pulls in the full journey — that is
 * assembled at runtime from the student's record (see buildJourneySummary).
 */

import type { Student } from "./types";

export interface AgendaItem {
  /** Minutes for this agenda block. */
  minutes: number;
  /** English label for the CSM. */
  label: string;
  /** Saudi Arabic prompt, if any. */
  arabic?: string;
}

export interface WarningSign {
  id: string;
  /** English description of the warning sign. */
  text: string;
}

export interface DocField {
  id: string;
  label: string;
  /** "text" = single line; "textarea" = multi-line; "select" = pick one. */
  type: "text" | "textarea" | "select";
  options?: string[];
  required?: boolean;
}

export interface CallFramework {
  week: number;
  title: string;
  purpose: string;
  /** What the CSM should review before the call. */
  prepPack: string[];
  /** The agenda with timings (minutes per block). */
  agenda: AgendaItem[];
  /** The questions to ask, in Saudi Arabic. */
  questions: string[];
  /** Warning signs to watch for during the call. */
  warningSigns: WarningSign[];
  /** The documentation form fields. */
  docFields: DocField[];
  /** Template id from the message template library for the follow-up draft. */
  followupTemplateId: string;
}

export const CALL_FRAMEWORKS: Record<number, CallFramework> = {
  0: {
    week: 0,
    title: "Onboarding call",
    purpose:
      "Welcome the student, confirm their goal, set expectations, and book the first coaching session.",
    prepPack: [
      "Review the sales handover: closer notes, onboarding form answers, the student's goal.",
      "Confirm the agreed instalment schedule and payment status.",
      "Check the student's time zone for scheduling.",
    ],
    agenda: [
      {
        minutes: 5,
        label: "Welcome and introductions",
        arabic: "أهلاً وسهلاً! أنا [اسم الـ CSM]، وسأكون معك طوال البرنامج.",
      },
      {
        minutes: 10,
        label: "Confirm the student's goal and current situation",
        arabic: "ما هو هدفك الرئيسي من البرنامج؟",
      },
      {
        minutes: 10,
        label: "Explain how the program works (weekly coaching, homework, group sessions)",
        arabic: "كل أسبوع: جلسة فردية مع مدربك + واجب + جلسة جماعية.",
      },
      {
        minutes: 5,
        label: "Set expectations (response times, WhatsApp group, community)",
        arabic: "نرد عليك خلال 48 ساعة. عندك مجموعة واتساب خاصة ومجتمع عام.",
      },
      {
        minutes: 5,
        label: "Book the first coaching session",
        arabic: "خلينا نحجز أول جلسة تدريب الآن.",
      },
    ],
    questions: [
      "ما هو هدفك الرئيسي من البرنامج؟",
      "ما هي وضعيتك الحالية (وظيفة، باحث عن عمل، طالب)؟",
      "هل لديك أي مخاوف أو أسئلة قبل البدء؟",
      "ما هي أفضل أوقات للجلسات بالنسبة لك؟",
    ],
    warningSigns: [
      { id: "w0-1", text: "Student seems unclear or uncommitted about their goal" },
      { id: "w0-2", text: "Payment not confirmed or instalment schedule unclear" },
      { id: "w0-3", text: "Student hesitant about time commitment" },
    ],
    docFields: [
      { id: "goal_confirmed", label: "Confirmed goal", type: "text", required: true },
      { id: "current_situation", label: "Current situation", type: "textarea", required: true },
      {
        id: "expectations_set",
        label: "Expectations explained?",
        type: "select",
        options: ["Yes", "Partially", "No"],
        required: true,
      },
      {
        id: "first_session_booked",
        label: "First coaching session booked?",
        type: "select",
        options: ["Yes", "No"],
        required: true,
      },
      { id: "notes", label: "Additional notes", type: "textarea" },
    ],
    followupTemplateId: "tpl-call-followup",
  },
  2: {
    week: 2,
    title: "Week 2 check-in",
    purpose: "Check early progress: CV and LinkedIn started, first homework done, any blockers.",
    prepPack: [
      "Review Week 1 homework submission and coach feedback.",
      "Check whether the CV and LinkedIn work has started.",
      "Review attendance and any no-shows.",
      "Check the student's health signals.",
    ],
    agenda: [
      { minutes: 5, label: "Check in on how the first week felt", arabic: "كيف كان أسبوعك الأول؟" },
      {
        minutes: 10,
        label: "Review CV and LinkedIn progress",
        arabic: "كيف تسير الأمور مع السيرة الذاتية ولينكدإن؟",
      },
      {
        minutes: 10,
        label: "Review homework completion and coach feedback",
        arabic: "هل استلمت ملاحظات مدربك على الواجب؟",
      },
      { minutes: 5, label: "Identify any blockers or friction", arabic: "هل يوجد أي شيء يعيقك؟" },
    ],
    questions: [
      "كيف كان أسبوعك الأول؟",
      "هل بدأت العمل على السيرة الذاتية ولينكدإن؟",
      "هل استلمت ملاحظات مدربك على الواجب؟ كيف كانت؟",
      "هل يوجد أي شيء يعيقك أو يحتاج مساعدة؟",
    ],
    warningSigns: [
      { id: "w2-1", text: "CV or LinkedIn not started by Week 2" },
      { id: "w2-2", text: "Homework not submitted or late" },
      { id: "w2-3", text: "Student disengaged or hard to reach" },
    ],
    docFields: [
      {
        id: "cv_linkedin_status",
        label: "CV / LinkedIn status",
        type: "select",
        options: ["Started", "In progress", "Not started"],
        required: true,
      },
      {
        id: "homework_status",
        label: "Homework status",
        type: "select",
        options: ["Done", "Late", "Missing"],
        required: true,
      },
      { id: "blockers", label: "Blockers identified", type: "textarea" },
      { id: "notes", label: "Additional notes", type: "textarea" },
    ],
    followupTemplateId: "tpl-call-followup",
  },
  4: {
    week: 4,
    title: "Week 4 check-in",
    purpose: "Review applications and outreach momentum; coach the student through early friction.",
    prepPack: [
      "Review homework progression through Weeks 2–4.",
      "Check the outcomes log for any applications or outreach logged.",
      "Review coach session notes for progress ratings.",
      "Check health signals and any interventions.",
    ],
    agenda: [
      {
        minutes: 5,
        label: "Check in on overall progress and morale",
        arabic: "كيف تشعر بتقدمك حتى الآن؟",
      },
      {
        minutes: 10,
        label: "Review applications and outreach activity",
        arabic: "كم طلب/تواصل أرسلت هذا الأسبوع؟",
      },
      {
        minutes: 10,
        label: "Coach through any friction or resistance",
        arabic: "ما هو أكبر تحدٍ يواجهك الآن؟",
      },
      {
        minutes: 5,
        label: "Agree priorities for the next two weeks",
        arabic: "ما هي أولوياتك للأسبوعين القادمين؟",
      },
    ],
    questions: [
      "كيف تشعر بتقدمك حتى الآن؟",
      "كم طلب وظيفة أو تواصل أرسلت؟",
      "هل وصلتك أي ردود؟ كيف كانت؟",
      "ما هو أكبر تحدٍ يواجهك الآن؟",
      "ما هي أولوياتك للأسبوعين القادمين؟",
    ],
    warningSigns: [
      { id: "w4-1", text: "No applications or outreach by Week 4" },
      { id: "w4-2", text: "Student avoiding or dreading outreach" },
      { id: "w4-3", text: "Coach marked 'Needs Support' or 'Off Track'" },
    ],
    docFields: [
      { id: "applications_count", label: "Applications/outreach this period", type: "text" },
      { id: "responses_count", label: "Recruiter responses received", type: "text" },
      { id: "friction", label: "Friction identified", type: "textarea" },
      { id: "priorities", label: "Agreed priorities", type: "textarea", required: true },
      { id: "notes", label: "Additional notes", type: "textarea" },
    ],
    followupTemplateId: "tpl-call-followup",
  },
  7: {
    week: 7,
    title: "Midpoint review",
    purpose:
      "Midpoint review: full journey so far — attendance, homework, outcomes, sentiment, payment. This call pulls in the complete journey summary.",
    prepPack: [
      "Review the full journey summary (auto-generated below — every coach note, attendance, homework, outcomes, complaints, payment, health).",
      "Check the 48-hour reply gap count (contract-relevant at 3).",
      "Review the outcomes log for applications, interviews, and offers.",
      "Check payment status against the instalment schedule.",
      "Review all health signals and any open interventions.",
    ],
    agenda: [
      {
        minutes: 5,
        label: "Check in on overall morale and the midpoint feeling",
        arabic: "نحن في منتصف البرنامج! كيف تشعر؟",
      },
      {
        minutes: 15,
        label: "Review the full journey: attendance, homework, outcomes",
        arabic: "دعنا نراجع رحلتك كاملة حتى الآن.",
      },
      {
        minutes: 10,
        label: "Review applications, interviews, and any offers",
        arabic: "كيف تسير طلبات التقديم والمقابلات؟",
      },
      {
        minutes: 5,
        label: "Address any payment issues or concerns",
        arabic: "هل كل شيء على ما يرام بخصوص الدفعات؟",
      },
      {
        minutes: 5,
        label: "Set the focus for the second half",
        arabic: "ما هو تركيزك للنصف الثاني؟",
      },
    ],
    questions: [
      "نحن في منتصف البرنامج! كيف تشعر؟",
      "ما هو أهم إنجاز حتى الآن؟",
      "ما هو أكبر تحدٍ؟",
      "كم مقابلة أجريت؟ كيف كانت؟",
      "هل كل شيء على ما يرام بخصوص الدفعات؟",
      "ما هو تركيزك للنصف الثاني من البرنامج؟",
    ],
    warningSigns: [
      { id: "w7-1", text: "Attendance below 80% threshold" },
      { id: "w7-2", text: "No interviews by midpoint" },
      { id: "w7-3", text: "Two or more 48-hour reply gaps" },
      { id: "w7-4", text: "Payment overdue or at risk" },
      { id: "w7-5", text: "Sentiment negative or declining" },
    ],
    docFields: [
      {
        id: "journey_reviewed",
        label: "Full journey reviewed with student?",
        type: "select",
        options: ["Yes", "Partially", "No"],
        required: true,
      },
      { id: "attendance_pct", label: "Attendance percentage", type: "text" },
      { id: "interviews_count", label: "Interviews to date", type: "text" },
      {
        id: "payment_status",
        label: "Payment status",
        type: "select",
        options: ["On track", "Late", "At risk", "Overdue"],
      },
      {
        id: "second_half_focus",
        label: "Focus for the second half",
        type: "textarea",
        required: true,
      },
      { id: "notes", label: "Additional notes", type: "textarea" },
    ],
    followupTemplateId: "tpl-call-followup",
  },
  10: {
    week: 10,
    title: "Week 10 check-in",
    purpose:
      "Final stretch: interviews, offers, salary negotiation; prepare the graduation report.",
    prepPack: [
      "Review the outcomes log — count verified applications, interviews, and offers.",
      "Check the two-interview target progress.",
      "Review coach session notes for the final stretch.",
      "Begin drafting the graduation report (before-and-after summary).",
    ],
    agenda: [
      {
        minutes: 5,
        label: "Check in on the final stretch feeling",
        arabic: "أسبوع 10! كيف تشعر في المرحلة الأخيرة؟",
      },
      {
        minutes: 10,
        label: "Review interviews and any offers",
        arabic: "كم مقابلة أجريت؟ هل وصلت أي عروض؟",
      },
      {
        minutes: 10,
        label: "Coach on salary negotiation if applicable",
        arabic: "إذا وصلت عرض، دعنا نتحدث عن التفاوض.",
      },
      {
        minutes: 5,
        label: "Prepare for the graduation report",
        arabic: "سنجهز تقرير التخرج معاً.",
      },
    ],
    questions: [
      "أسبوع 10! كيف تشعر في المرحلة الأخيرة؟",
      "كم مقابلة أجريت حتى الآن؟",
      "هل وصلت أي عروض وظائف؟",
      "إذا وصلت عرض، هل تحتاج مساعدة في التفاوض على الراتب؟",
      "ما هي أهدافك الأخيرة في البرنامج؟",
    ],
    warningSigns: [
      { id: "w10-1", text: "No interviews by Week 10 (below the two-interview target)" },
      { id: "w10-2", text: "Student disengaged in the final stretch" },
      { id: "w10-3", text: "Offer received but student unsure about negotiation" },
    ],
    docFields: [
      { id: "interviews_count", label: "Interviews to date", type: "text", required: true },
      { id: "offers_count", label: "Offers received", type: "text" },
      {
        id: "negotiation_needed",
        label: "Salary negotiation needed?",
        type: "select",
        options: ["Yes", "No"],
      },
      {
        id: "graduation_report_started",
        label: "Graduation report started?",
        type: "select",
        options: ["Yes", "No"],
        required: true,
      },
      { id: "notes", label: "Additional notes", type: "textarea" },
    ],
    followupTemplateId: "tpl-call-followup",
  },
  12: {
    week: 12,
    title: "Graduation call",
    purpose:
      "Graduation call: review verified outcomes, deliver the before-and-after, agree next steps.",
    prepPack: [
      "Review the graduation report (before-and-after summary) — the CSM reviews and edits it before this call.",
      "Verify all outcomes in the log (Verified vs Unverified).",
      "Check the offboarding checklist progress.",
      "Confirm consent records (testimonial, LinkedIn feature, Graduates form).",
    ],
    agenda: [
      {
        minutes: 10,
        label: "Deliver the before-and-after summary",
        arabic: "دعنا نراجع رحلتك من البداية إلى الآن.",
      },
      {
        minutes: 10,
        label: "Review verified outcomes and remaining goals",
        arabic: "هذه إنجازاتك المؤكدة، وهذه أهدافك المتبقية.",
      },
      {
        minutes: 5,
        label: "Discuss next steps (alumni community, continued growth)",
        arabic: "ما هي خطواتك القادمة بعد التخرج؟",
      },
      {
        minutes: 5,
        label: "Consent: testimonial, LinkedIn feature, Graduates form",
        arabic: "هل توافق على مشاركة قصتك؟",
      },
    ],
    questions: [
      "كيف تشعر بأنك تغيرت منذ بداية البرنامج؟",
      "ما هو أهم إنجاز تحقق؟",
      "ما هي أهدافك المتبقية؟",
      "ما هي خطواتك القادمة بعد التخرج؟",
      "هل توافق على مشاركة قصة نجاحك (شهادة/لينكدإن)؟",
    ],
    warningSigns: [
      { id: "w12-1", text: "Outcomes unverified or exaggerated" },
      { id: "w12-2", text: "Student not ready to graduate (unresolved issues)" },
      { id: "w12-3", text: "Consent not captured" },
    ],
    docFields: [
      {
        id: "before_after_delivered",
        label: "Before-and-after delivered?",
        type: "select",
        options: ["Yes", "No"],
        required: true,
      },
      { id: "verified_outcomes", label: "Verified outcomes count", type: "text" },
      { id: "remaining_goals", label: "Remaining goals", type: "textarea" },
      {
        id: "consent_testimonial",
        label: "Testimonial consent?",
        type: "select",
        options: ["Yes", "No"],
      },
      {
        id: "consent_linkedin",
        label: "LinkedIn feature consent?",
        type: "select",
        options: ["Yes", "No"],
      },
      { id: "next_steps", label: "Agreed next steps", type: "textarea", required: true },
      { id: "notes", label: "Additional notes", type: "textarea" },
    ],
    followupTemplateId: "tpl-graduation",
  },
};

/**
 * Build the full journey summary for the Week 7 midpoint call.
 * Pulls together every coach note, attendance, homework, outcomes,
 * complaints, payment status, and health.
 */
export function buildJourneySummary(s: Student): string[] {
  const lines: string[] = [];

  lines.push(`=== FULL JOURNEY SUMMARY (Week 7 midpoint) ===`);
  lines.push("");

  // Progress
  lines.push(
    `PROGRESS: ${s.weeksCompleted} of 12 weeks completed (currently Week ${s.currentWeek})`,
  );

  // Attendance
  const totalSessions = s.sessionNotes.length;
  const noShows = s.noShowCount;
  const attended = totalSessions - noShows;
  const attendancePct = totalSessions > 0 ? Math.round((attended / totalSessions) * 100) : 100;
  lines.push(
    `ATTENDANCE: ${attended}/${totalSessions} sessions attended (${attendancePct}%), ${noShows} no-show(s)`,
  );

  // Homework
  const hwWeeks = Object.keys(s.homework)
    .map(Number)
    .sort((a, b) => a - b);
  const submittedWeeks = hwWeeks.filter((w) => s.homework[w]?.submittedAt);
  lines.push(
    `HOMEWORK: ${submittedWeeks.length} weeks submitted (${submittedWeeks.join(", ") || "none yet"})`,
  );

  // Coach notes
  lines.push("");
  lines.push("COACH SESSION NOTES:");
  if (s.sessionNotes.length === 0) {
    lines.push("  (no session notes yet)");
  } else {
    for (const n of s.sessionNotes) {
      lines.push(`  Week ${n.week} — ${n.outcome}, ${n.progress}: ${n.notes.slice(0, 120)}`);
    }
  }

  // Outcomes / complaints (interventions)
  lines.push("");
  lines.push("INTERVENTIONS / COMPLAINTS:");
  if (s.interventions.length === 0) {
    lines.push("  (none)");
  } else {
    for (const iv of s.interventions) {
      lines.push(`  ${iv.reason}: ${iv.action} → ${iv.outcome}`);
    }
  }

  // 48-hour reply gaps
  const followups = s.followups ?? [];
  const gaps = followups.filter((f) => f.status === "no_reply").length;
  lines.push("");
  lines.push(`48-HOUR REPLY GAPS: ${gaps} (contract-relevant at 3)`);

  // Health
  lines.push(`HEALTH: ${s.healthStatus}${s.healthReason ? ` — ${s.healthReason}` : ""}`);

  // Payment (mirrored from CRM — shown as "check CRM" until the payment panel is built)
  lines.push("PAYMENT: Check the CRM payment digest for current instalment status.");

  lines.push("");
  lines.push("=== END SUMMARY ===");
  return lines;
}
