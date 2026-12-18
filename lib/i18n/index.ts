import en from "./en";
import ms from "./ms";

export const LOCALES = ["en", "ms"] as const;
export type Locale = (typeof LOCALES)[number];
export type MessageKey = keyof typeof en;
export const LOCALE_COOKIE = "pawsible_locale";

const dictionaries: Record<Locale, Record<MessageKey, string>> = { en, ms };

export function isLocale(v: unknown): v is Locale {
  return v === "en" || v === "ms";
}

export function dictionary(locale: Locale) {
  return dictionaries[locale];
}

/** Looks up a key and fills in {placeholders}. Unknown keys fall back to English, then to the key. */
export function translate(locale: Locale, key: string, vars?: Record<string, string | number>) {
  const text = (dictionaries[locale] as Record<string, string>)[key] ?? (en as Record<string, string>)[key] ?? key;
  return vars ? text.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? "").toString()) : text;
}

export type T = (key: MessageKey | (string & {}), vars?: Record<string, string | number>) => string;

export function makeT(locale: Locale): T {
  return (key, vars) => translate(locale, key, vars);
}
