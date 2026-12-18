import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import PetCard from "@/components/PetCard";
import BrowseFilters from "@/components/BrowseFilters";
import SortSelect from "@/components/SortSelect";
import { getT } from "@/lib/i18n/server";
import { getViewer } from "@/lib/session";
import { browsePets, parseBrowse, SPECIES } from "@/lib/pets";
import { countriesWithPets, savedPetIds } from "@/lib/queries";
import { countryName } from "@/lib/format";
import { plural } from "@/lib/i18n/core";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("browse.title") };
}

export default async function PetsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = parseBrowse(await searchParams);
  const [{ t, locale }, viewer, result, codes] = await Promise.all([getT(), getViewer(), browsePets(q), countriesWithPets()]);
  const saved = await savedPetIds(viewer?.id);
  const countries = codes.map((code) => ({ code, name: countryName(code, locale) })).sort((a, b) => a.name.localeCompare(b.name));

  const pageHref = (page: number) => {
    const p = new URLSearchParams(Object.entries(q).filter(([, v]) => v != null && v !== "").map(([k, v]) => [k, String(v)]));
    if (page > 1) p.set("page", String(page));
    else p.delete("page");
    return `/pets${p.size ? `?${p}` : ""}`;
  };

  const heading = q.species ? t(`species.${q.species}.plural`) : t("browse.title");
  const where = q.country ? t("browse.in", { place: countryName(q.country, locale) }) : "";

  return (
    <div className="wrap section-sm">
      <div className="row-between" style={{ marginBottom: 28 }}>
        <div>
          <h1 className="h-lg">{heading} {where}</h1>
          <p className="muted" style={{ marginTop: 6 }} aria-live="polite">{plural(t, "browse.count", result.total)}</p>
        </div>
        <Suspense>
          <SortSelect value={q.sort ?? "newest"} />
        </Suspense>
      </div>
      <div className="browse">
        <BrowseFilters key={JSON.stringify(q)} q={q} species={SPECIES} countries={countries} />
        <div>
          {result.pets.length ? (
            <div className="grid-pets">
              {result.pets.map((p, i) => <PetCard key={p.id} pet={p} saved={saved.has(p.id)} t={t} locale={locale} priority={i < 3} />)}
            </div>
          ) : (
            <div className="empty">
              <h2 className="h-sm">{t("browse.empty_title")}</h2>
              <p className="muted" style={{ marginTop: 6 }}>{t("browse.empty_body")}</p>
              <Link href="/pets" className="btn btn-line" style={{ marginTop: 16 }}>{t("browse.clear")}</Link>
            </div>
          )}
          {result.totalPages > 1 && (
            <nav className="pager" aria-label={t("browse.pages")}>
              {result.page > 1 && <Link className="btn btn-line btn-sm" href={pageHref(result.page - 1)}>{t("browse.prev")}</Link>}
              <span className="small muted">{t("browse.page_of", { page: result.page, total: result.totalPages })}</span>
              {result.page < result.totalPages && <Link className="btn btn-line btn-sm" href={pageHref(result.page + 1)}>{t("browse.next")}</Link>}
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
