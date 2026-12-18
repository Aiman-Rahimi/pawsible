import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import ReadyChecklist from "@/components/ReadyChecklist";
import CareTabs from "@/components/CareTabs";
import { getT } from "@/lib/i18n/server";
import { speciesOverview } from "@/lib/queries";
import { SPECIES } from "@/lib/pets";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("nav.guide"), description: t("guide.lede") };
}

export default async function Guide() {
  const [{ t }, species] = await Promise.all([getT(), speciesOverview()]);
  const care = SPECIES.map((k) => species.find((s) => s.key === k) ?? { key: k, count: 0, photoUrl: null });

  return (
    <>
      <section className="page-hero" style={{ background: "var(--pink)" }}>
        <div className="wrap guide-hero">
          <div>
            <p className="eyebrow">{t("nav.guide")}</p>
            <h1 className="h-xl">{t("guide.title")}</h1>
            <p className="lede" style={{ marginTop: 18 }}>{t("guide.lede")}</p>
            <nav className="toc" aria-label={t("guide.toc")}>
              {(["ready", "first", "care", "costs", "faq"] as const).map((k) => (
                <a key={k} href={`#${k}`}>{t(`guide.toc.${k}`)}</a>
              ))}
            </nav>
            <div className="guide-faces" aria-hidden>
              {care.filter((c) => c.photoUrl).slice(0, 4).map((c) => (
                <span key={c.key}><Image src={c.photoUrl!} alt="" fill sizes="160px" /></span>
              ))}
            </div>
          </div>
          <div className="ready-card" id="ready">
            <ReadyChecklist />
          </div>
        </div>
      </section>

      <section className="section" id="first" data-reveal>
        <div className="wrap">
          <h2 className="h-lg">{t("guide.first_title")}</h2>
          <p className="muted" style={{ marginTop: 8, maxWidth: 640 }}>{t("guide.first_sub")}</p>
          <ol className="three">
            {(["days", "weeks", "months"] as const).map((k, i) => (
              <li key={k} data-reveal style={{ transitionDelay: `${i * 90}ms` }}>
                <span className="three-n">3</span>
                <span className="three-unit">{t(`guide.first.${k}.unit`)}</span>
                <h3 className="h-sm" style={{ marginTop: 16 }}>{t(`guide.first.${k}.title`)}</h3>
                <p className="muted" style={{ marginTop: 6 }}>{t(`guide.first.${k}.body`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section" id="care" style={{ background: "var(--mist)" }} data-reveal>
        <div className="wrap">
          <h2 className="h-lg">{t("guide.care_title")}</h2>
          <p className="muted" style={{ marginTop: 8, marginBottom: 28, maxWidth: 640 }}>{t("guide.care_sub")}</p>
          <CareTabs species={care} />
        </div>
      </section>

      <section className="section" id="costs" data-reveal>
        <div className="wrap costs">
          <div>
            <h2 className="h-lg">{t("guide.costs_title")}</h2>
            <p className="muted" style={{ marginTop: 8 }}>{t("guide.costs_sub")}</p>
          </div>
          <ul className="cost-list">
            {(["fee", "food", "vet", "insurance", "supplies", "care"] as const).map((k) => (
              <li key={k}>
                <b>{t(`guide.cost.${k}.title`)}</b>
                <span className="muted">{t(`guide.cost.${k}.body`)}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section" id="faq" style={{ background: "var(--mist)" }} data-reveal>
        <div className="wrap faq-wrap">
          <div>
            <h2 className="h-lg">{t("guide.faq_title")}</h2>
            <p className="muted" style={{ marginTop: 8 }}>{t("guide.faq_sub")}</p>
            <Link href="/pets" className="btn btn-primary" style={{ marginTop: 24 }}>{t("guide.cta")} <ArrowRight size={18} /></Link>
          </div>
          <div className="faq">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <details key={n}>
                <summary>
                  {t(`guide.faq${n}.q`)}
                  <Plus size={20} aria-hidden />
                </summary>
                <p>{t(`guide.faq${n}.a`)}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
