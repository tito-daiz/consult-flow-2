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
  "nav.home": { en: "Home", ar: "الرئيسية" },
  "nav.program": { en: "Program", ar: "البرنامج" },
  "nav.sessions": { en: "Sessions", ar: "الجلسات" },
  "nav.payments": { en: "Payments", ar: "المدفوعات" },
  "nav.support": { en: "Support", ar: "الدعم" },
  "nav.settings": { en: "Settings", ar: "الإعدادات" },
  "nav.language": { en: "العربية", ar: "English" },

  "common.welcomeBack": { en: "Welcome back.", ar: "مرحبًا بعودتك." },
  "common.continue": { en: "Continue", ar: "متابعة" },
  "common.bookSession": { en: "Book your coaching call", ar: "احجز جلسة التدريب" },
  "common.submitHomework": { en: "Submit homework", ar: "تسليم الواجب" },
  "common.thisWeek": { en: "This week", ar: "هذا الأسبوع" },
  "common.week": { en: "Week", ar: "الأسبوع" },
  "common.of": { en: "of", ar: "من" },
  "common.yourCoach": { en: "Your coach", ar: "مدربك" },
  "common.yourCsm": { en: "Your Customer Success Manager", ar: "مدير نجاحك" },
  "common.messageCsm": { en: "Message your Customer Success Manager", ar: "راسل مدير نجاحك" },
  "common.bookSupport": { en: "Book a support call", ar: "احجز جلسة دعم" },
  "common.shareWin": { en: "Share a win", ar: "شارك إنجازًا" },
  "common.loading": { en: "Loading…", ar: "جارٍ التحميل…" },
  "common.notFound": { en: "Student not found.", ar: "لم يتم العثور على الطالب." },

  "dash.greeting": {
    en: "Pick up where you left off.",
    ar: "أكمل من حيث توقفت.",
  },
  "dash.nextStep": { en: "Your next step", ar: "خطوتك التالية" },
  "dash.onYourWay": {
    en: "You're on your way.",
    ar: "أنت في طريقك.",
  },

  "week.lesson": { en: "Lesson", ar: "الدرس" },
  "week.homework": { en: "Homework", ar: "الواجب" },
  "week.booked": { en: "Call booked", ar: "الجلسة محجوزة" },
  "week.completed": { en: "Completed", ar: "مكتمل" },
  "week.locked": { en: "Locked", ar: "مقفل" },
  "week.unlockBy": {
    en: "Unlocks when you submit this week's homework.",
    ar: "يُفتح عند تسليم واجب هذا الأسبوع.",
  },
  "week.coachSummary": { en: "Coach's summary", ar: "ملخص المدرب" },
  "week.recording": { en: "Session recording", ar: "تسجيل الجلسة" },

  "support.title": { en: "Support", ar: "الدعم" },
  "support.subtitle": {
    en: "We're here to help. Book a call or send a message.",
    ar: "نحن هنا لمساعدتك. احجز جلسة أو أرسل رسالة.",
  },
  "support.bookCall": { en: "Book a support call", ar: "احجز جلسة دعم" },
  "support.pauseProgram": { en: "Pause program", ar: "إيقاف البرنامج مؤقتًا" },

  "settings.title": { en: "Account settings", ar: "إعدادات الحساب" },
  "settings.pauseProgram": { en: "Pause program", ar: "إيقاف البرنامج مؤقتًا" },

  "pay.title": { en: "Payments", ar: "المدفوعات" },
  "pay.instalments": { en: "Instalments", ar: "الأقساط" },
  "pay.due": { en: "Due", ar: "الاستحقاق" },
  "pay.paid": { en: "Paid", ar: "مدفوع" },
  "pay.overdue": { en: "Overdue", ar: "متأخر" },
  "pay.pending": { en: "Pending", ar: "قيد الانتظار" },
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
