import "server-only";
import { cookies, headers } from "next/headers";
import { isLocale, makeT, type Locale } from "./index";

/** The cookie wins. Without one, a browser set to Malay gets Bahasa Melayu. */
export async function getLocale(): Promise<Locale> {
  const saved = (await cookies()).get("pawsible_locale")?.value;
  if (isLocale(saved)) return saved;
  const accept = (await headers()).get("accept-language") ?? "";
  return /^(ms|id)\b/i.test(accept) ? "ms" : "en";
}

export async function getT() {
  const locale = await getLocale();
  return { locale, t: makeT(locale) };
}
