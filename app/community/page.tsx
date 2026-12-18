import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, HandHeart, Home, Megaphone, PenLine, Trophy } from "lucide-react";
import { CountUp, Marquee } from "@/components/motion";
import { getT } from "@/lib/i18n/server";
import { communityData } from "@/lib/queries";
import { placeName, timeAgo } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t("nav.community") };
}

export default async function Community() {
  const [{ t, locale }, data] = await Promise.all([getT(), communityData()]);
  const now = Date.now();
  const where = (l: { city: string; country: string } | null) => (l ? placeName(l.city, l.country, locale) : "");
  const countries = new Set(data.shelters.map((s) => s.country)).size;
  const ways = [
    { key: "foster", icon: Home, href: "/shelters" },
    { key: "volunteer", icon: HandHeart, href: "/shelters" },
    { key: "share", icon: Megaphone, href: "/pets" },
    { key: "update", icon: PenLine, href: "/adoption/mine" },
  ];

  return (
    <>
      <section className="page-hero" style={{ background: "var(--butter)" }}>
        <div className="wrap">
          <p className="eyebrow">{t("nav.community")}</p>
          <h1 className="h-xl" style={{ maxWidth: 900 }}>{t("community.title")}</h1>
          <p className="lede" style={{ marginTop: 18 }}>{t("community.lede")}</p>
          <dl className="bigstats on-butter" style={{ marginTop: 40 }}>
            <div><dt>{t("community.stat_adopted")}</dt><dd><CountUp value={data.adopted} locale={locale} /></dd></div>
            <div><dt>{t("community.stat_families")}</dt><dd><CountUp value={data.families} locale={locale} /></dd></div>
            <div><dt>{t("community.stat_stories")}</dt><dd><CountUp value={data.storyCount} locale={locale} /></dd></div>
            <div><dt>{t("stats.countries")}</dt><dd><CountUp value={countries} locale={locale} /></dd></div>
          </dl>
        </div>
      </section>

      {data.adoptions.length > 0 && (
        <Marquee label={t("home.ticker_label")}>
          <span className="ticker-lead">{t("home.ticker_lead")}</span>
          {data.adoptions.map((a) => (
            <Link key={a.id} href={`/pets/${a.pet.id}`} className="ticker-item">
              {a.pet.photoUrl && <Image src={a.pet.photoUrl} alt="" width={36} height={36} />}
              <span><b>{a.pet.name}</b> {t("home.ticker_item", { place: where(a.pet.location), ago: timeAgo(a.at, locale, now) })}</span>
            </Link>
          ))}
        </Marquee>
      )}

      <section className="section">
        <div className="wrap community-grid">
          <div>
            <h2 className="h-lg">{t("community.stories_title")}</h2>
            <p className="muted" style={{ marginTop: 8, marginBottom: 28 }}>{t("community.stories_sub")}</p>
            {data.stories.length === 0 ? (
              <p className="empty">{t("updates.none")}</p>
            ) : (
              <div className="tales">
                {data.stories.map((s, i) => (
                  <article key={s.id} className="tale" data-reveal style={{ transitionDelay: `${(i % 4) * 70}ms` }}>
                    <Link href={`/pets/${s.pet.id}`} className="tale-ph">
                      {s.pet.photoUrl && <Image src={s.pet.photoUrl} alt={t("story.photo_alt", { name: s.pet.name })} fill sizes="(min-width: 1024px) 360px, 100vw" />}
                      <span className="story-tag">{t("story.went_home", { name: s.pet.name })}</span>
                    </Link>
                    <blockquote><p>{s.comment}</p></blockquote>
                    <p className="small" style={{ marginTop: 12 }}>
                      <b>{s.by}</b> <span className="muted">· {where(s.pet.location)} · {timeAgo(s.createdAt, locale, now)}</span>
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>

          <aside className="community-side">
            <div className="panel">
              <div className="row-between" style={{ alignItems: "center" }}>
                <h2 className="h-sm" style={{ display: "flex", gap: 8, alignItems: "center" }}><Trophy size={20} aria-hidden /> {t("community.helpers_title")}</h2>
                <Link href="/rewards" className="link small">{t("nav.rewards")}</Link>
              </div>
              <p className="small muted" style={{ marginTop: 6 }}>{t("community.helpers_sub")}</p>
              <ol className="helpers">
                {data.helpers.map((h) => (
                  <li key={h.id}>
                    <span className="helper-rank">{h.rank}</span>
                    <span className="avatar" aria-hidden>{h.name[0]}</span>
                    <span style={{ flex: 1 }}>
                      <b>{h.name}</b>
                      <span className="tiny muted" style={{ display: "block" }}>{t(`tier.${h.tier}`)}</span>
                    </span>
                    <span className="small"><b>{h.points}</b> {t("community.pts")}</span>
                  </li>
                ))}
              </ol>
            </div>
          </aside>
        </div>
      </section>

      <section className="section" style={{ background: "var(--mist)" }}>
        <div className="wrap">
          <h2 className="h-lg">{t("community.help_title")}</h2>
          <p className="muted" style={{ marginTop: 8, maxWidth: 620 }}>{t("community.help_sub")}</p>
          <div className="ways" style={{ marginTop: 32 }}>
            {ways.map(({ key, icon: Icon, href }, i) => (
              <Link key={key} href={href} className="way" data-reveal style={{ transitionDelay: `${i * 80}ms` }}>
                <span className="way-icon"><Icon size={24} aria-hidden /></span>
                <h3 className="h-sm">{t(`community.way.${key}.title`)}</h3>
                <p className="muted" style={{ marginTop: 6 }}>{t(`community.way.${key}.body`)}</p>
                <span className="way-go">{t(`community.way.${key}.cta`)} <ArrowRight size={16} /></span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
