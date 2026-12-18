"use client";
import { useI18n } from "@/components/I18nProvider";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const { t } = useI18n();
  return (
    <div className="wrap section">
      <h1 className="h-lg">{t("err.title")}</h1>
      <p className="lede" style={{ marginTop: 12 }}>{t("err.body")}</p>
      <button className="btn btn-primary" style={{ marginTop: 24 }} onClick={reset}>{t("err.retry")}</button>
    </div>
  );
}
