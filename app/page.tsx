import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import PetCard from "@/components/PetCard";
import HeroDeck from "@/components/HeroDeck";
import Journey from "@/components/Journey";
import ShelterExplorer from "@/components/ShelterExplorer";
import StoryCarousel from "@/components/StoryCarousel";
import ReadyChecklist from "@/components/ReadyChecklist";
import Rail from "@/components/Rail";
import { CountUp, Marquee } from "@/components/motion";
import { getT } from "@/lib/i18n/server";
import { getViewer } from "@/lib/session";
import { homeData, savedPetIds } from "@/lib/queries";
import { countryName, formatAge, placeName, timeAgo } from "@/lib/format";
import { landDots, MAP } from "@/lib/geo";
import { SPECIES } from "@/lib/pets";
import type { T } from "@/lib/i18n";

export const dynamic = "force-dynamic";

const DAY = 86_400_000;
const trait = (t: T, tr: string) => (t(`trait.${tr}`) === `trait.${tr}` ? tr : t(`trait.${tr}`));

export default async function Home() {
  const [{ t, locale }, viewer, data] = await Promise.all([getT(), getViewer(), homeData()]);
  const saved = await savedPetIds(viewer?.id);
  const now = Date.now();
  const countries = [...new Set(data.shelters.map((s) => s.country))].sort((a, b) => countryName(a, locale).localeCompare(countryName(b, locale)));
  const where = (l: { city: string; country: string } | null) => (l ? placeName(l.city, l.country, locale) : "");
  const adoptions = data.adoptions.map((a) => ({ id: a.pet.id, name: a.pet.name, photoUrl: a.pet.photoUrl, place: where(a.pet.location), ago: timeAgo(a.at, locale, now) }));

  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div className="reveal">
            <p className="eyebrow">{t("home.eyebrow", { countries: data.countries })}</p>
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
            <ul className="hero-points">
              <li>{t("home.point1")}</li>
              <li>{t("home.point2")}</li>
              <li>{t("home.point3")}</li>
            </ul>
          </div>
          <HeroDeck
            pets={data.deck.map((p) => ({
              id: p.id, name: p.name, photoUrl: p.photoUrl, place: where(p.location),
              line: `${formatAge(p.age, t)} · ${t(`gender.${p.gender}`)} · ${p.breed}`,
              traits: p.traits.map((tr) => trait(t, tr)),
            }))}
            adoptions={adoptions}
          />
        </div>
      </section>

      {adoptions.length > 0 && (
        <Marquee label={t("home.ticker_label")}>
          <span className="ticker-lead">{t("home.ticker_lead")}</span>
          {adoptions.map((a) => (
            <Link key={a.id} href={`/pets/${a.id}`} className="ticker-item">
              {a.photoUrl && <Image src={a.photoUrl} alt="" width={36} height={36} />}
              <span><b>{a.name}</b> {t("home.ticker_item", { place: a.place, ago: a.ago })}</span>
            </Link>
          ))}
        </Marquee>
      )}

      <section className="section-sm" data-reveal>
        <div className="wrap">
          <dl className="bigstats">
            <div><dt>{t("stats.waiting")}</dt><dd><CountUp value={data.available} locale={locale} /></dd></div>
            <div><dt>{t("stats.homes")}</dt><dd><CountUp value={data.adopted} locale={locale} /></dd></div>
            <div><dt>{t("stats.shelters")}</dt><dd><CountUp value={data.shelters.length} locale={locale} /></dd></div>
            <div><dt>{t("stats.countries")}</dt><dd><CountUp value={data.countries} locale={locale} /></dd></div>
          </dl>
          <div className="species-tiles" style={{ marginTop: 40 }}>
            {data.species.map((s, i) => (
              <Link key={s.species} href={`/pets?species=${encodeURIComponent(s.species)}`} className="species-tile" style={{ transitionDelay: `${i * 60}ms` }}>
                {s.photo && <Image src={s.photo} alt="" fill sizes="(min-width: 1024px) 240px, 45vw" />}
                <span className="species-label">
                  <b>{t(`species.${s.species}.plural`)}</b>
                  <span>{t("shelter.available", { n: s.count })}</span>
                </span>
                <ArrowRight className="species-arrow" size={20} aria-hidden />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section" data-reveal>
        <div className="wrap">
          <div className="row-between" style={{ marginBottom: 28 }}>
            <div>
              <h2 className="h-lg">{t("home.new_title")}</h2>
              <p className="muted" style={{ marginTop: 8 }}>{t("home.new_sub")}</p>
            </div>
            <Link href="/pets" className="btn btn-line">{t("home.see_all", { n: data.available })} <ArrowRight size={18} /></Link>
          </div>
          <div className="grid-pets four stagger">
            {data.newest.map((p) => <PetCard key={p.id} pet={p} saved={saved.has(p.id)} t={t} locale={locale} showNew={false} />)}
          </div>
        </div>
      </section>

      {data.waiting.length > 0 && (
        <section className="section" style={{ background: "var(--ink)", color: "#fff" }} data-reveal>
          <div className="wrap">
            <div style={{ maxWidth: 640 }}>
              <h2 className="h-lg">{t("home.waiting_title")}</h2>
              <p style={{ marginTop: 10, color: "#cfe0d6" }}>{t("home.waiting_sub")}</p>
            </div>
            <Rail label={t("home.waiting_title")}>
              {data.waiting.map((p) => {
                const days = Math.floor((now - new Date(p.createdAt).getTime()) / DAY);
                return (
                  <Link key={p.id} href={`/pets/${p.id}`} className="wait-card">
                    <div className="wait-ph">
                      {p.photoUrl && <Image src={p.photoUrl} alt={t("pet.photo_alt", { name: p.name, breed: p.breed })} fill sizes="300px" draggable={false} />}
                      <span className="wait-days"><Clock size={14} aria-hidden /> {t("home.waiting_days", { n: days })}</span>
                    </div>
                    <b className="wait-name">{p.name}</b>
                    <span className="wait-meta">{formatAge(p.age, t)} · {p.breed}</span>
                    <span className="wait-meta">{where(p.location)}</span>
                  </Link>
                );
              })}
            </Rail>
          </div>
        </section>
      )}

      <section className="section" data-reveal>
        <div className="wrap">
          <div style={{ maxWidth: 640, marginBottom: 36 }}>
            <h2 className="h-lg">{t("home.how_title")}</h2>
            <p className="muted" style={{ marginTop: 10 }}>{t("home.how_sub")}</p>
          </div>
          <Journey pics={data.deck.slice(0, 3).map((p) => ({ name: p.name, photoUrl: p.photoUrl }))} shelter={data.deck[1]?.location?.name ?? data.deck[0]?.location?.name ?? "Pawsible"} />
        </div>
      </section>

      <section className="section" style={{ background: "var(--mist)" }} data-reveal>
        <div className="wrap">
          <div style={{ maxWidth: 640, marginBottom: 28 }}>
            <h2 className="h-lg">{t("home.map_title")}</h2>
            <p className="muted" style={{ marginTop: 8 }}>{t("home.map_sub", { countries: data.countries })}</p>
          </div>
          <ShelterExplorer
            dots={landDots()}
            grid={MAP}
            shelters={data.shelters.map((s) => ({
              slug: s.slug, name: s.name, city: s.city, lat: s.lat, lng: s.lng, available: s.available,
              place: placeName(s.city, s.country, locale), thumbs: s.thumbs,
            }))}
          />
        </div>
      </section>

      {data.stories.length > 0 && (
        <section className="section" data-reveal>
          <div className="wrap">
            <div className="row-between" style={{ marginBottom: 32 }}>
              <div style={{ maxWidth: 640 }}>
                <h2 className="h-lg">{t("community.stories_title")}</h2>
                <p className="muted" style={{ marginTop: 8 }}>{t("community.stories_sub")}</p>
              </div>
              <Link href="/community" className="btn btn-line">{t("community.see_all")} <ArrowRight size={18} /></Link>
            </div>
            <StoryCarousel
              stories={data.stories.map((s) => ({
                id: s.id, petId: s.pet.id, pet: s.pet.name, photoUrl: s.pet.photoUrl, text: s.comment ?? "", by: s.by,
                place: where(s.pet.location), ago: timeAgo(s.createdAt, locale, now),
              }))}
            />
          </div>
        </section>
      )}

      <section className="section-sm" data-reveal>
        <div className="wrap ready-cta">
          <div className="ready-card">
            <ReadyChecklist compact />
          </div>
          <div className="match-card">
            <h2 className="h-lg">{t("home.match_title")}</h2>
            <p style={{ marginTop: 10, maxWidth: 520 }}>{t("home.match_sub")}</p>
            <Link href="/match" className="btn btn-primary" style={{ marginTop: 24 }}>{t("home.match_cta")} <ArrowRight size={18} /></Link>
            <div className="match-faces" aria-hidden>
              {data.waiting.slice(0, 5).map((p) => p.photoUrl && <Image key={p.id} src={p.photoUrl} alt="" width={64} height={64} />)}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
