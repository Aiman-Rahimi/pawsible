import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import PetCard from "@/components/PetCard";
import WorldMap from "@/components/WorldMap";
import { getT } from "@/lib/i18n/server";
import { getViewer } from "@/lib/session";
import { homeData, savedPetIds } from "@/lib/queries";
import { countryName, formatNumber } from "@/lib/format";
import { SPECIES } from "@/lib/pets";
import { plural } from "@/lib/i18n/core";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [{ t, locale }, viewer, data] = await Promise.all([getT(), getViewer(), homeData()]);
  const saved = await savedPetIds(viewer?.id);
  const countries = [...new Set(data.shelters.map((s) => s.country))].sort((a, b) => countryName(a, locale).localeCompare(countryName(b, locale)));

  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div className="reveal">
            <h1 className="h-xl">{t("home.title")}</h1>
            <p className="lede" style={{ marginTop: 20 }}>
              {t("home.lede", { pets: data.available, shelters: data.shelters.length, countries: data.countries })}
            </p>
            <form action="/pets" className="search" role="search" aria-label={t("home.search_label")}>
              <label className="sr-only" htmlFor="hs-species">{t("filter.species")}</label>
              <select id="hs-species" name="species" className="select" defaultValue="">
                <option value="">{t("filter.any_species")}</option>
                {SPECIES.map((s) => <option key={s} value={s}>{t(`species.${s}.plural`)}</option>)}
              </select>
              <label className="sr-only" htmlFor="hs-country">{t("filter.country")}</label>
              <select id="hs-country" name="country" className="select" defaultValue="">
                <option value="">{t("filter.any_country")}</option>
                {countries.map((c) => <option key={c} value={c}>{countryName(c, locale)}</option>)}
              </select>
              <button className="btn btn-primary" type="submit">{t("home.search_cta")}</button>
            </form>
            <div className="species-links" aria-label={t("home.by_species")}>
              {data.species.map((s) => (
                <Link key={s.species} href={`/pets?species=${encodeURIComponent(s.species)}`}>
                  {t(`species.${s.species}.plural`)} <span className="muted">{s.count}</span>
                </Link>
              ))}
            </div>
          </div>
          <div className="mosaic" aria-label={t("home.featured")}>
            {data.featured.map((p, i) => (
              <Link key={p.id} href={`/pets/${p.id}`} className="reveal" style={{ animationDelay: `${120 + i * 70}ms` }}>
                {p.photoUrl && <Image src={p.photoUrl} alt={t("pet.photo_alt", { name: p.name, breed: p.breed })} fill sizes="(min-width: 1024px) 200px, 33vw" priority={i < 3} />}
                <span className="tag">
                  <b>{p.name}</b>
                  <span>{p.location?.city}</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="row-between" style={{ marginBottom: 28 }}>
            <div>
              <h2 className="h-lg">{t("home.new_title")}</h2>
              <p className="muted" style={{ marginTop: 8 }}>{t("home.new_sub")}</p>
            </div>
            <Link href="/pets" className="btn btn-line">{t("home.see_all", { n: data.available })} <ArrowRight size={18} /></Link>
          </div>
          <div className="grid-pets four">
            {data.newest.map((p) => <PetCard key={p.id} pet={p} saved={saved.has(p.id)} t={t} locale={locale} showNew={false} />)}
          </div>
        </div>
      </section>

      <section className="section" style={{ background: "var(--mist)" }}>
        <div className="wrap">
          <div style={{ display: "grid", gap: 40 }} className="lg:grid-cols-[1fr_340px]">
            <div>
              <h2 className="h-lg">{t("home.map_title")}</h2>
              <p className="muted" style={{ marginTop: 8, maxWidth: 560 }}>{t("home.map_sub", { countries: data.countries })}</p>
              <div style={{ marginTop: 28 }}>
                <WorldMap
                  title={t("home.map_title")}
                  pins={data.shelters.map((s) => ({ ...s, label: `${s.name}, ${s.city}. ${t("shelter.available", { n: s.available })}` }))}
                />
              </div>
            </div>
            <ul className="shelter-list" style={{ alignSelf: "end" }}>
              {[...data.shelters].sort((a, b) => b.available - a.available || a.city.localeCompare(b.city)).map((s) => (
                <li key={s.slug}>
                  <Link href={`/shelters/${s.slug}`}>
                    <span>
                      <b>{s.city}</b>
                      <span className="muted small" style={{ display: "block" }}>{countryName(s.country, locale)}</span>
                    </span>
                    <span className="small" style={{ alignSelf: "center" }}>{t("shelter.available", { n: s.available })}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2 className="h-lg" style={{ marginBottom: 32 }}>{t("home.how_title")}</h2>
          <ol className="how" style={{ padding: 0, margin: 0 }}>
            {[1, 2, 3].map((n) => (
              <li key={n}>
                <span className="n">{n}</span>
                <h3 className="h-sm">{t(`home.how${n}.title`)}</h3>
                <p className="muted" style={{ marginTop: 8 }}>{t(`home.how${n}.body`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section-sm">
        <div className="wrap">
          <div style={{ background: "var(--butter)", borderRadius: 24, padding: "clamp(28px, 5vw, 56px)", display: "grid", gap: 24, alignItems: "center" }} className="md:grid-cols-[1fr_auto]">
            <div>
              <h2 className="h-lg">{t("home.match_title")}</h2>
              <p style={{ marginTop: 10, maxWidth: 520 }}>{t("home.match_sub")}</p>
            </div>
            <Link href="/match" className="btn btn-primary">{t("home.match_cta")} <ArrowRight size={18} /></Link>
          </div>
          <p className="muted small" style={{ marginTop: 24 }}>
            {plural(t, "home.adopted_so_far", data.adopted, { n: formatNumber(data.adopted, locale) })}{" "}
            <Link className="link" href="/pets?status=ADOPTED">{t("home.adopted_link")}</Link>
          </p>
        </div>
      </section>
    </>
  );
}
