import type { Metadata } from "next";
import Link from "next/link";
import WorldMap from "@/components/WorldMap";
import { getT } from "@/lib/i18n/server";
import { sheltersWithCounts } from "@/lib/queries";
import { countryName } from "@/lib/format";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t("nav.shelters") };
}

export default async function Shelters() {
  const [{ t, locale }, shelters] = await Promise.all([getT(), sheltersWithCounts()]);
  const byCountry = new Map<string, typeof shelters>();
  for (const s of shelters) byCountry.set(s.country, [...(byCountry.get(s.country) ?? []), s]);
  const countries = [...byCountry.keys()].sort((a, b) => countryName(a, locale).localeCompare(countryName(b, locale)));

  return (
    <div className="wrap section-sm">
      <h1 className="h-lg">{t("shelters.title")}</h1>
      <p className="lede" style={{ marginTop: 10 }}>{t("shelters.lede", { n: shelters.length, countries: countries.length })}</p>
      <div style={{ margin: "36px 0 48px", background: "var(--mist)", borderRadius: 20, padding: "clamp(12px, 3vw, 32px)" }}>
        <WorldMap title={t("home.map_title")} pins={shelters.map((s) => ({ ...s, label: `${s.name}, ${s.city}. ${t("shelter.available", { n: s.available })}` }))} />
      </div>
      <div style={{ display: "grid", gap: "32px 40px" }} className="md:grid-cols-2 lg:grid-cols-3">
        {countries.map((c) => (
          <section key={c}>
            <h2 className="h-sm" style={{ paddingBottom: 10, borderBottom: "2px solid var(--ink)" }}>{countryName(c, locale)}</h2>
            <ul className="shelter-list">
              {byCountry.get(c)!.map((s) => (
                <li key={s.slug}>
                  <Link href={`/shelters/${s.slug}`}>
                    <span><b>{s.name}</b><span className="small muted" style={{ display: "block" }}>{s.city}</span></span>
                    <span className="small" style={{ alignSelf: "center", whiteSpace: "nowrap" }}>{t("shelter.available", { n: s.available })}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
