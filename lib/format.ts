import type { Locale, T } from "@/lib/i18n";

const tag = (l: Locale) => (l === "ms" ? "ms-MY" : "en-GB");

export function formatAge(age: number, t: T) {
  if (age < 1) {
    const months = Math.max(1, Math.round(age * 12));
    return t(months === 1 ? "age.month" : "age.months", { n: months });
  }
  const years = Math.round(age * 10) / 10;
  return t(years === 1 ? "age.year" : "age.years", { n: years });
}

export function formatWeight(kg: number | null | undefined, locale: Locale) {
  if (kg == null) return null;
  const n = new Intl.NumberFormat(tag(locale), { maximumFractionDigits: 1 });
  return `${n.format(kg)} kg (${n.format(kg * 2.20462)} lb)`;
}

export function formatDate(d: Date | string, locale: Locale, withTime = false) {
  return new Intl.DateTimeFormat(tag(locale), {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime && { hour: "2-digit", minute: "2-digit" }),
  }).format(new Date(d));
}

export function timeAgo(d: Date | string, locale: Locale, now = Date.now()) {
  const diff = (new Date(d).getTime() - now) / 1000;
  const rtf = new Intl.RelativeTimeFormat(tag(locale), { numeric: "auto" });
  const steps: [number, Intl.RelativeTimeFormatUnit][] = [[60, "second"], [3600, "minute"], [86400, "hour"], [604800, "day"], [2629800, "week"], [31557600, "month"]];
  for (let i = 0; i < steps.length; i++) {
    const [limit, unit] = steps[i];
    if (Math.abs(diff) < limit) return rtf.format(Math.round(diff / (i ? steps[i - 1][0] : 1)), unit);
  }
  return rtf.format(Math.round(diff / 31557600), "year");
}

export function countryName(code: string, locale: Locale) {
  try {
    return new Intl.DisplayNames([tag(locale)], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

export function formatNumber(n: number, locale: Locale) {
  return new Intl.NumberFormat(tag(locale)).format(n);
}

/** "Lisbon, Portugal", but just "Singapore" when the city and country share a name. */
export function placeName(city: string, country: string, locale: Locale) {
  const c = countryName(country, locale);
  if (c === city) return city;
  // City-states such as Singapore: show the name once, in the reader's language.
  if (countryName(country, "en") === city) return c;
  return `${city}, ${c}`;
}
