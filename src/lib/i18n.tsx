import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react";

export type Lang = "en" | "ar";

export type Direction = "ltr" | "rtl";

export interface LangCtx {
  lang: Lang;
  dir: Direction;
  setLang: (l: Lang) => void;
  toggle: () => void;
  t: (key: string, fallback?: string) => string;
  isRTL: boolean;
}

const Ctx = createContext<LangCtx | null>(null);

const STORAGE_KEY = "km_lang";

/** Student-facing UI strings. The fallback (English) is used when a key
 *  isn't found, so adding a new screen never breaks the language toggle. */
const STRINGS: Record<string, Record<Lang, string>> = {
  // Navigation
  "nav.home": { en: "Home", ar: "الرئيسية" },
  "nav.program": { en: "Program", ar: "البرنامج" },
  "nav.sessions": { en: "Sessions", ar: "الجلسات" },
  "nav.payments": { en: "Payments", ar: "المدفوعات" },
  "nav.support": { en: "Support", ar: "الدعم" },
  "nav.settings": { en: "Settings", ar: "الإعدادات" },
  "nav.language": { en: "العربية", ar: "English" },

  // Common
  "common.welcomeBack": { en: "Welcome back,", ar: "مرحبًا بعودتك،" },
  "common.continue": { en: "Continue", ar: "متابعة" },
  "common.bookSession": { en: "Book your coaching call", ar: "احجز جلسة التدريب" },
  "common.submitHomework": { en: "Submit homework", ar: "تسليم الواجب" },
  "common.thisWeek": { en: "This week", ar: "هذا الأسبوع" },
  "common.week": { en: "Week", ar: "الأسبوع" },
  "common.weekLabel": { en: "WEEK", ar: "الأسبوع" },
  "common.of": { en: "of", ar: "من" },
  "common.ofLabel": { en: "OF", ar: "من" },
  "common.yourCoach": { en: "Your coach", ar: "مدربك" },
  "common.yourCsm": { en: "Your Customer Success Manager", ar: "مدير نجاح العميل الخاص بك" },
  "common.messageCsm": { en: "Message your Customer Success Manager", ar: "راسل مدير نجاح العميل" },
  "common.bookSupport": { en: "Book a support call", ar: "احجز جلسة دعم" },
  "common.shareWin": { en: "Share a win", ar: "شارك إنجازًا" },
  "common.loading": { en: "Loading…", ar: "جارٍ التحميل…" },
  "common.notFound": { en: "Student not found.", ar: "لم يتم العثور على الطالب." },
  "common.signOut": { en: "Sign out", ar: "تسجيل الخروج" },
  "common.backToHome": { en: "Back to home", ar: "العودة للرئيسية" },
  "common.backToProgram": { en: "Back to program", ar: "العودة للبرنامج" },
  "common.save": { en: "Save", ar: "حفظ" },
  "common.saved": { en: "Saved.", ar: "تم الحفظ." },
  "common.operations": { en: "Operations", ar: "العمليات" },
  "common.gettingStarted": { en: "GETTING STARTED", ar: "بدء الاستخدام" },
  "common.yourCoachLower": { en: "your coach", ar: "مدربك" },

  // Dashboard
  "dash.welcomePrefix": { en: "Welcome back,", ar: "مرحبًا بعودتك،" },
  "dash.yourGoal": { en: "Your goal:", ar: "هدفك:" },
  "dash.weeksComplete": { en: "weeks complete", ar: "أسبوع مكتمل" },
  "dash.viewFullProgram": { en: "View full program", ar: "عرض البرنامج الكامل" },
  "dash.thisWeekLabel": { en: "THIS WEEK", ar: "هذا الأسبوع" },
  "dash.yourSupport": { en: "YOUR SUPPORT", ar: "دعمك" },
  "dash.yourNextCall": { en: "YOUR NEXT CALL", ar: "مكالمتك التالية" },
  "dash.coach": { en: "Coach", ar: "المدرب" },
  "dash.csm": { en: "Customer Success Manager", ar: "مدير نجاح العميل" },
  "dash.coachingCallWeek": { en: "Coaching call — Week", ar: "جلسة تدريب — الأسبوع" },
  "dash.joinVideoCall": { en: "Join video call", ar: "انضم إلى مكالمة الفيديو" },
  "dash.joinInCalendarInvite": {
    en: "Your Join link is in your calendar invite.",
    ar: "رابط الانضمام موجود في دعوة التقويم الخاصة بك.",
  },
  "dash.noCallYet": {
    en: "No call booked yet. Book your Week",
    ar: "لا توجد مكالمات محجوزة بعد. احجز جلسة تدريب للأسبوع",
  },
  "dash.noCallYet2": {
    en: "coaching call or a support call on the Sessions page.",
    ar: "أو جلسة دعم في صفحة الجلسات.",
  },
  "dash.bookSupportWith": { en: "Book a support call with", ar: "احجز جلسة دعم مع" },
  "dash.bookSupportAnytime": {
    en: "Book a support call any time, whatever week you're on.",
    ar: "احجز جلسة دعم في أي وقت، مهما كان الأسبوع الذي أنت فيه.",
  },
  "dash.whatsappGroup": { en: "WhatsApp group", ar: "مجموعة واتساب" },
  "dash.privateChannel": { en: "Your private support channel", ar: "قناة الدعم الخاصة بك" },
  "dash.yourPlaybook": { en: "Your playbook", ar: "دفترك" },
  "dash.playbookDesc": {
    en: "All your homework and feedback in one place",
    ar: "كل واجباتك وملاحظاتك في مكان واحد",
  },
  "dash.yourResults": { en: "YOUR RESULTS", ar: "نتائجك" },
  "dash.trackingToward": { en: "Tracking toward:", ar: "تتبع نحو:" },
  "dash.trackEachWeek": { en: "Track your progress each week.", ar: "تتبع تقدمك كل أسبوع." },
  "dash.perWeek": { en: "per week", ar: "لكل أسبوع" },
  "dash.noResultsYet": {
    en: "Your weekly check-in will show your numbers here after Week 1.",
    ar: "سيظهر تقييمك الأسبوعي هنا بعد الأسبوع الأول.",
  },
  "dash.announcement": { en: "ANNOUNCEMENT", ar: "إعلان" },

  // Program page
  "program.title": { en: "Your 12-week program", ar: "برنامجك لمدة 12 أسبوعًا" },
  "program.weekPlanted": { en: "week planted", ar: "أسبوع مكتمل" },
  "program.weeksPlanted": { en: "weeks planted", ar: "أسابيع مكتملة" },
  "program.standingOn": { en: "you're standing on Week", ar: "أنت في الأسبوع" },
  "program.toGo": { en: "to go", ar: "متبقٍ" },
  "program.status.locked": { en: "Locked", ar: "مقفل" },
  "program.status.complete": { en: "Complete", ar: "مكتمل" },
  "program.status.submitted": { en: "Submitted", ar: "تم التسليم" },
  "program.status.here": { en: "You are here", ar: "أنت هنا" },
  "program.status.upNext": { en: "Up next", ar: "التالي" },
  "program.continueWeek": { en: "Continue Week", ar: "متابعة الأسبوع" },
  "program.homework": { en: "Homework", ar: "الواجب" },
  "program.feedback": { en: "Feedback", ar: "الملاحظات" },

  // Week page
  "week.backToProgram": { en: "Back to program", ar: "العودة للبرنامج" },
  "week.lessonLabel": { en: "LESSON", ar: "الدرس" },
  "week.materialsLabel": { en: "MATERIALS", ar: "المواد" },
  "week.videoComingSoon": { en: "Video coming soon", ar: "الفيديو قادم قريباً" },
  "week.comingSoon": { en: "Coming soon", ar: "قريباً" },
  "week.bookCallLabel": { en: "BOOK YOUR COACHING CALL", ar: "احجز جلسة التدريب" },
  "week.bookWithCoach": {
    en: "Book this week's coaching call with",
    ar: "احجز جلسة تدريب هذا الأسبوع مع",
  },
  "week.yourCoach": { en: "your coach", ar: "مدربك" },
  "week.routesToCoach": {
    en: "This booking routes to your assigned coach. Booking it unlocks your homework submission.",
    ar: "يتم توجيه هذا الحجز إلى مدربك المعين. الحجز يفتح تسليم واجبك.",
  },
  "week.callBooked": {
    en: "Call booked — homework is now unlocked below.",
    ar: "تم حجز الجلسة — الواجب مفتوح الآن بالأسفل.",
  },
  "week.timeRequested": {
    en: "Time requested — your Customer Success Manager will get back to you within 1 business day.",
    ar: "تم طلب الوقت — سيعود إليك مدير نجاح العميل خلال يوم عمل واحد.",
  },
  "week.joinInCalendarInvite": {
    en: "Your Join link is in your calendar invite.",
    ar: "رابط الانضمام موجود في دعوة التقويم الخاصة بك.",
  },
  "week.fromYourCall": { en: "FROM YOUR CALL", ar: "من مكالمتك" },
  "week.fromCallWith": { en: "From your call with", ar: "من مكالمتك مع" },
  "week.watchRecording": { en: "Watch the recording", ar: "شاهد التسجيل" },
  "week.homeworkLabel": { en: "YOUR HOMEWORK", ar: "واجبك" },
  "week.assignmentSuffix": { en: "assignment", ar: "واجب" },
  "week.bookToUnlock": {
    en: "Book this week's coaching call to unlock submission.",
    ar: "احجز جلسة تدريب هذا الأسبوع لفتح التسليم.",
  },
  "week.csmUnlocked": {
    en: "— or your Customer Success Manager has unlocked it for you.",
    ar: "— أو فتحه مدير نجاح العميل لك.",
  },
  "week.submitted": {
    en: "Submitted. Your coach will review it within 48 hours.",
    ar: "تم التسليم. سيراجعه مدربك خلال 48 ساعة.",
  },
  "week.noneWork": {
    en: "None of these work? Request another time",
    ar: "لا يعمل أي منها؟ اطلب وقتًا آخر",
  },
  "week.preferredTimes": { en: "Preferred days/times", ar: "الأيام/الأوقات المفضلة" },
  "week.noteOptional": { en: "Note (optional)", ar: "ملاحظة (اختياري)" },
  "week.sendRequest": { en: "Send request", ar: "إرسال الطلب" },
  "week.isLocked": { en: "is locked", ar: "مقفل" },
  "week.completeWeekFirst": { en: "Complete Week", ar: "أكمل الأسبوع" },
  "week.currentlyOn": { en: "first. You're currently on Week", ar: "أولاً. أنت حاليًا في الأسبوع" },
  "week.goToWeek": { en: "Go to Week", ar: "اذهب إلى الأسبوع" },
  "week.writtenAnswer": { en: "Your written answer", ar: "إجابتك الكتابية" },
  "week.fileUpload": { en: "File upload (documents/images)", ar: "رفع ملف (مستندات/صور)" },
  "week.chooseFile": { en: "Choose a file", ar: "اختر ملفًا" },
  "week.linkLabel": {
    en: "Link (Loom / Drive / YouTube — recommended for video)",
    ar: "رابط (لوم / درايف / يوتيوب — موصى به للفيديو)",
  },
  "week.stuckOn": { en: "Anything you're stuck on?", ar: "هل هناك شيء عالق؟" },
  "week.stuckPlaceholder": {
    en: "Optional — tell your coach what's blocking you.",
    ar: "اختياري — أخبر مدربك بما يعيقك.",
  },
  "week.restoredDraft": {
    en: "Restored your draft from last time.",
    ar: "تم استعادة مسودتك من المرة السابقة.",
  },
  "week.requestSent": {
    en: "Request sent. Your Customer Success Manager will get back to you within 1 business day.",
    ar: "تم إرسال الطلب. سيعود إليك مدير نجاح العميل خلال يوم عمل واحد.",
  },

  // Week status labels
  "week.status.readyToBook": { en: "Book your call", ar: "احجز مكالمتك" },
  "week.status.callBooked": { en: "Call booked", ar: "تم حجز الجلسة" },
  "week.status.homeworkOpen": { en: "Homework open", ar: "الواجب مفتوح" },
  "week.status.submitted": { en: "Submitted", ar: "تم التسليم" },
  "week.status.complete": { en: "Complete", ar: "مكتمل" },

  // Sessions
  "sessions.title": { en: "Sessions", ar: "الجلسات" },
  "sessions.subtitle": {
    en: "Your upcoming coaching calls and support bookings.",
    ar: "مكالمات التدريب والحجوزات القادمة.",
  },
  "sessions.upcoming": { en: "UPCOMING CALLS", ar: "المكالمات القادمة" },
  "sessions.bookSupport": { en: "BOOK A SUPPORT CALL", ar: "احجز جلسة دعم" },
  "sessions.bookAnytime": {
    en: "Book a support call any time, whatever week you're on. Pick a time below.",
    ar: "احجز جلسة دعم في أي وقت، مهما كان الأسبوع. اختر وقتًا بالأسفل.",
  },
  "sessions.coachingCall": { en: "Coaching call", ar: "جلسة تدريب" },
  "sessions.supportCall": { en: "Support call", ar: "جلسة دعم" },
  "sessions.with": { en: "with", ar: "مع" },
  "sessions.noCallsYet": {
    en: "No calls booked yet. Book your Week",
    ar: "لا توجد مكالمات محجوزة بعد. احجز جلسة تدريب للأسبوع",
  },
  "sessions.noCallsYet2": {
    en: "coaching call or book a support call anytime.",
    ar: "أو احجز جلسة دعم في أي وقت.",
  },
  "sessions.bookWeek": { en: "Book Week", ar: "احجز الأسبوع" },
  "sessions.coachingCallShort": { en: "coaching call", ar: "جلسة تدريب" },
  "sessions.joinVideoCall": { en: "Join video call", ar: "انضم إلى مكالمة الفيديو" },
  "sessions.joinInCalendarInvite": {
    en: "Your Join link is in your calendar invite.",
    ar: "رابط الانضمام موجود في دعوة التقويم الخاصة بك.",
  },

  // Support
  "support.title": { en: "Support", ar: "الدعم" },
  "support.subtitle": {
    en: "Your coach, your Customer Success Manager, and your resources — all in one place.",
    ar: "مدربك ومدير نجاح العميل ومواردك — كلها في مكان واحد.",
  },
  "support.yourCoach": { en: "YOUR COACH", ar: "مدربك" },
  "support.yourCsm": { en: "YOUR CUSTOMER SUCCESS MANAGER", ar: "مدير نجاح العميل" },
  "support.bookAnytime": {
    en: "Book a support call any time, whatever week you're on.",
    ar: "احجز جلسة دعم في أي وقت، مهما كان الأسبوع.",
  },
  "support.bookWith": { en: "Book a support call with", ar: "احجز جلسة دعم مع" },
  "support.messageTeam": { en: "Message your support team", ar: "تواصل مع فريق الدعم" },
  "support.chatWithCsm": {
    en: "1:1 chat with your Customer Success Manager",
    ar: "محادثة فردية مع مدير نجاح العميل",
  },
  "support.community": { en: "Join the community group", ar: "انضم إلى مجموعة المجتمع" },
  "support.communityDesc": {
    en: "Connect with fellow students in the WhatsApp community.",
    ar: "تواصل مع زملائك في مجموعة مجتمع واتساب.",
  },
  "support.privateChannel": { en: "Your private support channel", ar: "قناة الدعم الخاصة بك" },
  "support.inbox": { en: "Messages", ar: "الرسائل" },
  "support.inboxDesc": {
    en: "Your conversation with your coach and Customer Success Manager — all in one place.",
    ar: "محادثتك مع مدربك ومدير نجاح العميل — كلها في مكان واحد.",
  },
  "support.newMessage": { en: "Send a message", ar: "إرسال رسالة" },
  "support.placeholder": { en: "Type your message…", ar: "اكتب رسالتك…" },
  "support.send": { en: "Send", ar: "إرسال" },
  "support.noMessages": {
    en: "No messages yet. Send the first message below.",
    ar: "لا رسائل بعد. أرسل أول رسالة بالأسفل.",
  },
  "support.responseTime": {
    en: "Your Customer Success Manager typically replies within 1 business day.",
    ar: "عادةً ما يرد مدير نجاح العميل خلال يوم عمل واحد.",
  },
  "support.privacyNotice": {
    en: "Your coach, Customer Success Manager and the program team can see this conversation.",
    ar: "يمكن لمدربك ومدير نجاح العميل وفريق البرنامج رؤية هذه المحادثة.",
  },
  "support.you": { en: "You", ar: "أنت" },
  "support.team": { en: "Your coach & CSM team", ar: "فريق مدربك ومدير النجاح" },
  "support.studentLabel": { en: "Student", ar: "طالب" },
  "support.activeNow": { en: "Active now", ar: "نشط الآن" },
  "support.startConversation": { en: "Start the conversation", ar: "ابدأ المحادثة" },
  "support.toSend": { en: "to send", ar: "للإرسال" },
  "support.coachShort": { en: "Coach", ar: "المدرب" },
  "support.csmShort": { en: "CSM", ar: "مدير النجاح" },
  "support.opShort": { en: "Operations", ar: "العمليات" },
  "support.accountSettings": { en: "Account settings", ar: "إعدادات الحساب" },
  "support.accountDesc": {
    en: "Pause your program or change your time zone",
    ar: "أوقف برنامجك مؤقتًا أو غيّر منطقتك الزمنية",
  },
  "support.resourcesLib": { en: "RESOURCES LIBRARY", ar: "مكتبة الموارد" },
  "support.resourcesUnlock": {
    en: "Resources unlock as you progress through the program.",
    ar: "تُفتح الموارد كلما تقدمت في البرنامج.",
  },

  // Payments
  "pay.title": { en: "Payments", ar: "المدفوعات" },
  "pay.subtitle": {
    en: "Your payment options. Your Customer Success Manager will share your instalment schedule with you — if you have a question, message them.",
    ar: "خيارات الدفع الخاصة بك. سيشاركك مدير نجاح العميل جدول الأقساط — إذا كان لديك سؤال، راسلهم.",
  },
  "pay.noSchedule": { en: "No schedule yet", ar: "لا يوجد جدول بعد" },
  "pay.noScheduleDesc": {
    en: "Your Customer Success Manager will share your instalment schedule with you. Message them if you have a question.",
    ar: "سيشاركك مدير نجاح العميل جدول الأقساط. راسلهم إذا كان لديك سؤال.",
  },
  "pay.instalmentSchedule": { en: "Instalment schedule", ar: "جدول الأقساط" },
  "pay.col.instalment": { en: "Instalment", ar: "القسط" },
  "pay.col.amount": { en: "Amount", ar: "المبلغ" },
  "pay.col.dueDate": { en: "Due date", ar: "تاريخ الاستحقاق" },
  "pay.col.status": { en: "Status", ar: "الحالة" },
  "pay.howToPay": { en: "How to pay", ar: "كيفية الدفع" },
  "pay.howToPayDesc": {
    en: "Use any of the options below. Your payment is confirmed automatically once it clears.",
    ar: "استخدم أيًا من الخيارات بالأسفل. يتم تأكيد دفعتك تلقائيًا بمجرد قبولها.",
  },
  "pay.option.card": { en: "Card", ar: "بطاقة" },
  "pay.option.cardDesc": { en: "Pay online instantly", ar: "ادفع عبر الإنترنت فورًا" },
  "pay.option.iban": { en: "Bank transfer (IBAN)", ar: "تحويل بنكي (آيبان)" },
  "pay.option.ibanDesc": {
    en: "Scan the QR or use the IBAN in your payment email",
    ar: "امسح الرمز أو استخدم الآيبان في بريد الدفع",
  },
  "pay.option.tamara": { en: "Tamara", ar: "تمارا" },
  "pay.option.tamaraDesc": {
    en: "Split into instalments with Tamara",
    ar: "قسّم إلى أقساط مع تمارا",
  },
  "pay.paymentLinksNote": {
    en: "Payment links are sent to your email and WhatsApp. If you haven't received them, message your Customer Success Manager.",
    ar: "تُرسل روابط الدفع إلى بريدك الإلكتروني وواتساب. إذا لم تستلمها، تواصل مع مدير نجاح العميل.",
  },
  "pay.ibanTitle": { en: "Bank transfer (IBAN)", ar: "تحويل بنكي (آيبان)" },
  "pay.ibanScanHint": {
    en: "Scan this QR code in your bank app, or copy the IBAN below.",
    ar: "امسح هذا الرمز في تطبيق البank الخاص بك، أو انسخ الآيبان بالأسفل.",
  },
  "pay.ibanLabel": { en: "IBAN", ar: "آيبان" },
  "pay.ibanHolder": { en: "Account holder", ar: "اسم صاحب الحساب" },
  "pay.copy": { en: "Copy", ar: "نسخ" },
  "pay.copied": { en: "Copied", ar: "تم النسخ" },
  "pay.payNow": { en: "Pay now", ar: "ادفع الآن" },
  "pay.failed": { en: "Failed", ar: "فشل" },
  "pay.overdueLabel": { en: "Overdue", ar: "متأخر" },
  "pay.paid": { en: "Paid", ar: "مدفوع" },
  "pay.pending": { en: "Pending", ar: "قيد الانتظار" },
  "pay.overdue": { en: "Overdue", ar: "متأخر" },

  // Settings
  "settings.title": { en: "Account settings", ar: "إعدادات الحساب" },
  "settings.subtitle": {
    en: "Manage your time zone and program status.",
    ar: "أدر منطقتك الزمنية وحالة برنامجك.",
  },
  "settings.timeZoneLabel": { en: "TIME ZONE", ar: "المنطقة الزمنية" },
  "settings.timeZoneDesc": {
    en: "Your time zone is used to show call times in your local time.",
    ar: "تُستخدم منطقتك الزمنية لعرض أوقات المكالمات بتوقيتك المحلي.",
  },
  "settings.timeZoneSaved": { en: "Time zone saved.", ar: "تم حفظ المنطقة الزمنية." },
  "settings.pauseProgram": { en: "Pause program", ar: "إيقاف البرنامج مؤقتًا" },
};

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  // Load saved language from localStorage on mount (client only).
  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "ar" || saved === "en") {
      setLangState(saved);
    }
  }, []);

  // Sync <html lang> and <html dir> attributes on change.
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, l);
    }
  }, []);

  const toggle = useCallback(() => {
    setLangState((prev) => {
      const next = prev === "en" ? "ar" : "en";
      if (typeof window !== "undefined") {
        localStorage.setItem(STORAGE_KEY, next);
      }
      return next;
    });
  }, []);

  const t = useCallback(
    (key: string, fallback?: string) => {
      const entry = STRINGS[key];
      if (!entry) return fallback ?? key;
      return entry[lang];
    },
    [lang],
  );

  const isRTL = lang === "ar";

  return (
    <Ctx.Provider value={{ lang, dir: isRTL ? "rtl" : "ltr", setLang, toggle, t, isRTL }}>
      {children}
    </Ctx.Provider>
  );
}

export function useI18n(): LangCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
