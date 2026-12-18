"use client";
import { useRef } from "react";
import { useRouter } from "next/navigation";
import { SlidersHorizontal } from "lucide-react";
import { useI18n } from "@/components/I18nProvider";
import type { BrowseQuery } from "@/lib/pets";

type Props = { q: BrowseQuery; species: readonly string[]; countries: { code: string; name: string }[] };

/** A plain GET form, so filters work without JavaScript. With it, changes apply straight away. */
export default function BrowseFilters({ q, species, countries }: Props) {
  const { t } = useI18n();
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);

  const apply = () => {
    if (!form.current) return;
    const params = new URLSearchParams();
    new FormData(form.current).forEach((v, k) => {
      if (typeof v === "string" && v) params.set(k, v);
    });
    router.replace(`/pets${params.size ? `?${params}` : ""}`, { scroll: false });
  };

  return (
    <details className="filter-toggle" open>
      <summary className="btn btn-line" style={{ marginBottom: 16 }}>
        <SlidersHorizontal size={18} /> {t("filter.title")}
      </summary>
      <form ref={form} action="/pets" className="filters" onChange={apply} onSubmit={(e) => { e.preventDefault(); apply(); }}>
        <div className="field">
          <label className="label" htmlFor="f-q">{t("filter.search")}</label>
          <input id="f-q" name="q" className="input" defaultValue={q.q} placeholder={t("filter.search_ph")} onChange={(e) => e.stopPropagation()} onBlur={apply} />
        </div>
        <fieldset>
          <legend>{t("filter.species")}</legend>
          <div className="choice-group">
            <label className="choice"><input type="radio" name="species" value="" defaultChecked={!q.species} /><span>{t("filter.all")}</span></label>
            {species.map((s) => (
              <label key={s} className="choice"><input type="radio" name="species" value={s} defaultChecked={q.species === s} /><span>{t(`species.${s}.plural`)}</span></label>
            ))}
          </div>
        </fieldset>
        <div className="field">
          <label className="label" htmlFor="f-country">{t("filter.country")}</label>
          <select id="f-country" name="country" className="select" defaultValue={q.country ?? ""}>
            <option value="">{t("filter.any_country")}</option>
            {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
        </div>
        <fieldset>
          <legend>{t("filter.age")}</legend>
          <div className="choice-group">
            <label className="choice"><input type="radio" name="age" value="" defaultChecked={!q.age} /><span>{t("filter.all")}</span></label>
            {(["young", "adult", "senior"] as const).map((a) => (
              <label key={a} className="choice"><input type="radio" name="age" value={a} defaultChecked={q.age === a} /><span>{t(`filter.age.${a}`)}</span></label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>{t("filter.good_with")}</legend>
          <label className="check"><input type="checkbox" name="kids" value="1" defaultChecked={!!q.kids} />{t("filter.kids")}</label>
          <label className="check"><input type="checkbox" name="pets" value="1" defaultChecked={!!q.pets} />{t("filter.other_pets")}</label>
        </fieldset>
        <div className="field">
          <label className="label" htmlFor="f-status">{t("filter.show")}</label>
          <select id="f-status" name="status" className="select" defaultValue={q.status ?? ""}>
            <option value="">{t("filter.show.open")}</option>
            <option value="AVAILABLE">{t("filter.show.available")}</option>
            <option value="ADOPTED">{t("filter.show.adopted")}</option>
          </select>
        </div>
        <input type="hidden" name="sort" value={q.sort ?? ""} />
        <noscript><button className="btn btn-primary" type="submit">{t("filter.apply")}</button></noscript>
      </form>
    </details>
  );
}
