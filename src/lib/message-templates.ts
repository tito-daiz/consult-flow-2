/**
 * Message template library — the CSM Program Guidebook's Saudi Arabic scripts.
 *
 * Each template has merge fields ({{field}}) that the system fills when
 * drafting a follow-up, or the CSM fills manually after copying. The library
 * is editable by admins (future: backed by a Cloud table; prototype: seed
 * data here).
 *
 * Arabic text renders right-to-left with IBM Plex Sans Arabic (see the font
 * link in __root.tsx and --font-arabic in styles.css).
 */

export type TemplateCategory =
  | "welcome"
  | "call-followup"
  | "twice-weekly"
  | "payment-pause"
  | "graduation"
  | "additional-support";

export interface MessageTemplate {
  id: string;
  category: TemplateCategory;
  title: string;
  /** When to use this template (English, for the CSM). */
  whenToUse: string;
  /** Saudi Arabic text with merge fields {{field}}. */
  arabicText: string;
  /** Merge field keys available in this template. */
  fields: string[];
}

export const TEMPLATE_CATEGORIES: Record<TemplateCategory, string> = {
  welcome: "Welcome",
  "call-followup": "Call follow-up",
  "twice-weekly": "Twice-weekly",
  "payment-pause": "Payment pause",
  graduation: "Graduation",
  "additional-support": "Additional support",
};

export const TEMPLATE_CATEGORY_ORDER: TemplateCategory[] = [
  "welcome",
  "call-followup",
  "twice-weekly",
  "payment-pause",
  "graduation",
  "additional-support",
];

/** Human-readable labels for each merge field. */
export const MERGE_FIELD_LABELS: Record<string, string> = {
  studentName: "Student first name",
  coachName: "Coach first name",
  csmName: "CSM first name",
  date: "Formatted date",
  weekNumber: "Current week number",
  nextSessionDate: "Next session date",
  task: "Task description",
  priority: "Priority action",
};

/**
 * Fill a template's {{field}} placeholders with actual values.
 * Unfilled fields stay as {{field}} so the CSM can see what's missing.
 */
export function fillTemplate(text: string, fields: Record<string, string | number>): string {
  return text.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    const v = fields[key];
    return v !== undefined ? String(v) : `{{${key}}}`;
  });
}

/* ------------------------------------------------------------------ */
/* Seed templates — Saudi Arabic scripts from the guidebook           */
/* ------------------------------------------------------------------ */

export const SEED_TEMPLATES: MessageTemplate[] = [
  {
    id: "tpl-welcome",
    category: "welcome",
    title: "Welcome to the program",
    whenToUse:
      "Sent automatically when the student's portal account is created, alongside the CRM welcome email.",
    fields: ["studentName", "coachName", "csmName"],
    arabicText: `أهلاً {{studentName}}! 🎉

نحن متحمسون لانضمامك إلى برنامج خليك مصيطر!

مدربك الشخصي هو {{coachName}}، و {{csmName}} هو مدير نجاحك في البرنامج.

خطوتك الأولى: سجّل الدخول إلى البوابة واحجز مكالمة الأسبوع الأول مع {{coachName}}.

نحن هنا لمساعدتك في كل خطوة! 🌟`,
  },
  {
    id: "tpl-call-followup",
    category: "call-followup",
    title: "After a CSM call (Week 0, 2, 4, 7, 10, 12)",
    whenToUse:
      "Sent within 1 hour of each of the six mandatory CSM calls, with the agreed action items and next session date.",
    fields: ["studentName", "task", "nextSessionDate", "csmName"],
    arabicText: `{{studentName}}، شكراً على مكالمة اليوم! 📞

سعدت بسماع تقدمك. كما اتفقنا:
• مهمتك القادمة: {{task}}
• موعدنا القادم: {{nextSessionDate}}

إذا احتجت أي مساعدة، تواصل معي في أي وقت.
— {{csmName}} 🙌`,
  },
  {
    id: "tpl-twice-weekly-after",
    category: "twice-weekly",
    title: "After session (follow-up #1)",
    whenToUse:
      "Created when the coach logs session notes. Shows the coach's action items so the CSM can follow up with the student.",
    fields: ["studentName", "coachName", "task"],
    arabicText: `مرحباً {{studentName}}! 👋

آمل أن تكون استفدت من جلسة اليوم مع {{coachName}}.

من نقاط العمل القادمة:
{{task}}

هل تحتاج مساعدة في أي شيء قبل جلستك القادمة؟ نحن هنا! 💪`,
  },
  {
    id: "tpl-twice-weekly-before",
    category: "twice-weekly",
    title: "Before next session (follow-up #2)",
    whenToUse:
      "Created 24–48 hours before the next booked coaching session. Shows the date and the task to check.",
    fields: ["studentName", "coachName", "nextSessionDate", "task"],
    arabicText: `{{studentName}}، تذكير ودّي! ⏰

جلستك القادمة مع {{coachName}} يوم {{nextSessionDate}}.

تأكد من:
{{task}}

نراك قريباً! 😊`,
  },
  {
    id: "tpl-payment-pause",
    category: "payment-pause",
    title: "Payment pause notice",
    whenToUse:
      "Sent when the program is paused for payment (after Day 7 escalation and management approval). Payment reminders never count as a twice-weekly follow-up.",
    fields: ["studentName", "csmName"],
    arabicText: `مرحباً {{studentName}}،

نود تذكيرك بأن الدفعة القادمة مستحقة.

برنامجك متوقف مؤقتاً حتى استكمال الدفع. عملك محفوظ — ستكمل من حيث توقفت بمجرد استكمال الدفع.

إذا كان لديك أي استفسار، تواصل مع {{csmName}}. 🤝`,
  },
  {
    id: "tpl-graduation",
    category: "graduation",
    title: "Graduation closure",
    whenToUse:
      "Sent only when the student's status is Graduated. The system blocks this template for any other status.",
    fields: ["studentName"],
    arabicText: `مبروك {{studentName}}! 🎓✨

أنت الآن خريج برنامج خليك مصيطر!

لقد أنجزت رحلة رائعة ونحن فخورون بك. لا تنسَ:
• انضم إلى مجتمع الخريجين
• شاركنا قصة نجاحك
• نحن هنا لك دائماً

كل التوفيق في رحلتك القادمة! 🌟`,
  },
  {
    id: "tpl-additional-support",
    category: "additional-support",
    title: "Additional support (3-month extension)",
    whenToUse:
      "Sent when the student enters the 3-month additional support phase. Group and portal stay open; progress continues.",
    fields: ["studentName", "coachName", "csmName"],
    arabicText: `{{studentName}}،

بناءً على طلبك، تم تمديد دعمك لمدة 3 أشهر إضافية. 💪

{{coachName}} و {{csmName}} سيستمران في متابعتك. مجموعتك الخاصة وبوابتك لا تزالان متاحتين.

دعنا نبدأ الفصل القادم! 🚀`,
  },
];
