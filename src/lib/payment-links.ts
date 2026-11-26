/**
 * Payment links (audit item A5).
 *
 * Each amount has a hosted checkout link (drbloo.com). The student Payments
 * page matches an unpaid instalment's amount to its link, so "Pay now" goes
 * straight to the right checkout instead of showing a generic note.
 *
 * Keys are plain SAR amounts (numbers). Lookup strips currency symbols and
 * separators from the instalment amount string. Override/extend via the
 * VITE_PAYMENT_LINKS env var (`amount=url,amount=url`) without a code change.
 */

const PAYMENT_LINKS: Record<number, string> = {
  100: "https://drbloo.com/products/zst_01a19d9a58b375a183b035e79a439962",
  150: "https://drbloo.com/products/zst_01a19d998e307043804863b5df840781",
  200: "https://drbloo.com/products/zst_01a19d98b3ce78c2abc5f16a6c308f9a",
  300: "https://drbloo.com/products/zst_01a19d9765227e728338f65d66111f4d",
  600: "https://drbloo.com/products/zst_01a1bf8706a572939b4e88ac270bfdd6",
  1000: "https://drbloo.com/products/zst_01a0196c1b367ac08bd216e3a80442c1",
  1500: "https://drbloo.com/products/zst_01a01965044277e0b3e159ab4d95c1b2",
  2500: "https://drbloo.com/products/zst_01a0195ff09a7b919b3133f5b7624069",
  3200: "https://drbloo.com/products/zst_01a0195f56387b23bc70f5e0aacdeefb",
  3300: "https://drbloo.com/products/zst_01a0195eda217c83afe2e65ae7a7e9ed",
  3400: "https://drbloo.com/products/zst_01a0195e82a7733390c52acc8bb1078e",
  3500: "https://drbloo.com/products/zst_01a0195b50c47160a6d019700efc335b",
  3600: "https://drbloo.com/products/zst_01a0195a0a887d20a307648df2fd9e6b",
  3700: "https://drbloo.com/products/zst_01a0195994b1759184824214c1095790",
  3750: "https://drbloo.com/products/zst_01a0196a24ed7d528f54e1ee0f937338",
  3800: "https://drbloo.com/products/zst_01a0196929087892a3fa9cab1cf74df5",
  3900: "https://drbloo.com/products/zst_01a1a104dfd872118befa43d104c425a",
  4000: "https://drbloo.com/products/zst_01a01909724379d1865597b7998dddc3",
  4500: "https://drbloo.com/products/zst_01a01968607b7a629b5ece535606801c",
  5000: "https://drbloo.com/products/zst_01a0196802357b238ffa57c19172b047",
  5900: "https://drbloo.com/products/zst_01a20735f4bf78739496992f4c874da4",
  6000: "https://drbloo.com/products/zst_01a15f4d256c7552a1022847da2144fa",
  7000: "https://drbloo.com/products/zst_01a1a065fc327e908118cff86bbee83d",
  7500: "https://drbloo.com/products/zst_01a01967abe57560be457f74b6665a9d",
  9000: "https://drbloo.com/products/zst_01a1d5df5a0772c395f5984e63c3acdd",
  10000: "https://drbloo.com/products/zst_01a019673aec7840a125d4f93efc9f9d",
  12000: "https://drbloo.com/products/zst_01a01966bf5071219662ce4d0ea7fb15",
  13500: "https://drbloo.com/products/zst_01a019664cc57e63ac51439e82148bb8",
  14000: "https://drbloo.com/products/zst_01a01965ee1a7d81976ea5f334db7fab",
  14500: "https://drbloo.com/products/zst_01a0157b6c6279b3841a26efc8a8bc7d",
  14600: "https://drbloo.com/products/zst_01a01958be0773018faf55c70d9fa1f6",
  14700: "https://drbloo.com/products/zst_01a015885b2b72d39096fd54a3e6d202",
  14800: "https://drbloo.com/products/zst_01a01957eb0d74239c4da12eb33cd222",
  14900: "https://drbloo.com/products/zst_01a01583d52f71f1b817962369837666",
  15000: "https://drbloo.com/products/zst_01a015e7be4170a19f25d99bb2c0a39d",
  16000: "https://drbloo.com/products/zst_01a01964b6fb7bc29492b60af1f58ea5",
  17000: "https://drbloo.com/products/zst_01a0196469a073d0a52476b8c6e2476c",
  17500: "https://drbloo.com/products/zst_01a0196412d6794094616b34e04ea042",
  18000: "https://drbloo.com/products/zst_01a01963b5277452bbe6d8ea0dcea0ad",
  18700: "https://drbloo.com/products/zst_01a019635a1d706387bb18f4f5ceceed",
  19500: "https://drbloo.com/products/zst_01a1a7929632732099dec6d410deaee2",
  20000: "https://drbloo.com/products/zst_01a01962de437fb38b898624c68e1086",
  21000: "https://drbloo.com/products/zst_01a01965044277e0b3e159ab4d95c1b2",
  22000: "https://drbloo.com/products/zst_01a0196412d6794094616b34e04ea042",
  23000: "https://drbloo.com/products/zst_019f143aeeef773297a5b35c2ff64f86",
  35000: "https://drbloo.com/products/zst_01a019620bbf7343972b2caa1f3af99d",
  40000: "https://drbloo.com/products/zst_01a019619eb37c9184b98fe05a34b91d",
  45000: "https://drbloo.com/products/zst_01a01960fed37781ab74d18e9c45e7d8",
  105000: "https://drbloo.com/products/zst_01a01960764e7161b486e961cfe267e4",
};

/** Extra/override links from env: `amount=url,amount=url`. */
function envLinks(): Record<number, string> {
  let raw = "";
  try {
    raw =
      (import.meta.env as Record<string, string | undefined>)["VITE_PAYMENT_LINKS"] ??
      (typeof process !== "undefined"
        ? (process.env as Record<string, string | undefined>)["VITE_PAYMENT_LINKS"]
        : undefined) ??
      "";
  } catch {
    raw = "";
  }
  const out: Record<number, string> = {};
  if (!raw) return out;
  for (const pair of raw.split(",")) {
    const [amt, url] = pair.split("=");
    const n = Number((amt ?? "").trim());
    if (Number.isFinite(n) && n > 0 && url) out[n] = url.trim();
  }
  return out;
}

/** Resolve a checkout link for an instalment amount string like
 *  "SAR 3,500" or "3500". Returns undefined when no tier matches. */
export function paymentLinkFor(amount: string | number): string | undefined {
  const digits = String(amount).replace(/[^\d.]/g, "");
  const n = Math.round(Number(digits));
  if (!Number.isFinite(n) || n <= 0) return undefined;
  const links = { ...PAYMENT_LINKS, ...envLinks() };
  return links[n];
}

/** Whether any checkout link exists for this amount. */
export function hasPaymentLink(amount: string | number): boolean {
  return paymentLinkFor(amount) !== undefined;
}
