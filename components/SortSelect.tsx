"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useI18n } from "@/components/I18nProvider";

export default function SortSelect({ value }: { value: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  return (
    <label className="small" style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <span className="muted">{t("sort.label")}</span>
      <select
        className="select"
        style={{ minHeight: 40, width: "auto", padding: "6px 36px 6px 12px" }}
        value={value}
        onChange={(e) => {
          const p = new URLSearchParams(params);
          if (e.target.value === "newest") p.delete("sort");
          else p.set("sort", e.target.value);
          p.delete("page");
          router.replace(`/pets?${p}`, { scroll: false });
        }}
      >
        <option value="newest">{t("sort.newest")}</option>
        <option value="oldest">{t("sort.oldest")}</option>
        <option value="youngest">{t("sort.youngest")}</option>
      </select>
    </label>
  );
}
