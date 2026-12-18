"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useI18n } from "@/components/I18nProvider";

export default function LanguageSwitch() {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  const set = (l: "en" | "ms") => {
    document.cookie = `pawsible_locale=${l}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = l;
    start(() => router.refresh());
  };
  return (
    <div className="lang" role="group" aria-label={t("nav.language")} aria-busy={pending}>
      <button type="button" aria-pressed={locale === "en"} onClick={() => set("en")} lang="en">EN</button>
      <button type="button" aria-pressed={locale === "ms"} onClick={() => set("ms")} lang="ms">BM</button>
    </div>
  );
}
