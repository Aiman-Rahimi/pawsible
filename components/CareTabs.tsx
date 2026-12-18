"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/components/I18nProvider";

export type CareSpecies = { key: string; photoUrl: string | null; count: number };

/** Care basics for each kind of animal. Arrow keys move between tabs. */
export default function CareTabs({ species }: { species: CareSpecies[] }) {
  const { t } = useI18n();
  const [i, setI] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const s = species[i];
  if (!s) return null;
  const id = (k: string) => k.replace(/\s+/g, "-").toLowerCase();

  const move = (to: number) => {
    const next = (to + species.length) % species.length;
    setI(next);
    tabs.current[next]?.focus();
  };

  return (
    <div className="care">
      <div className="care-tabs" role="tablist" aria-label={t("guide.care_title")}>
        {species.map((sp, k) => (
          <button
            key={sp.key}
            ref={(el) => { tabs.current[k] = el; }}
            role="tab"
            type="button"
            id={`care-tab-${id(sp.key)}`}
            aria-selected={k === i}
            aria-controls={`care-panel-${id(sp.key)}`}
            tabIndex={k === i ? 0 : -1}
            onClick={() => setI(k)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") move(k + 1);
              if (e.key === "ArrowLeft") move(k - 1);
            }}
          >
            {t(`species.${sp.key}.plural`)}
          </button>
        ))}
      </div>
      <div className="care-panel" role="tabpanel" id={`care-panel-${id(s.key)}`} aria-labelledby={`care-tab-${id(s.key)}`} key={s.key}>
        <div className="care-ph">{s.photoUrl && <Image src={s.photoUrl} alt="" fill sizes="(min-width: 1024px) 420px, 100vw" />}</div>
        <div>
          <dl className="care-facts">
            {(["life", "time", "space"] as const).map((f) => (
              <div key={f}>
                <dt>{t(`care.fact.${f}`)}</dt>
                <dd>{t(`care.${s.key}.${f}`)}</dd>
              </div>
            ))}
          </dl>
          <ul className="tick-list" style={{ marginTop: 22 }}>
            {[1, 2, 3, 4].map((n) => (
              <li key={n}><span className="tick-dot" aria-hidden />{t(`care.${s.key}.tip${n}`)}</li>
            ))}
          </ul>
          {s.count > 0 && (
            <Link href={`/pets?species=${encodeURIComponent(s.key)}`} className="btn btn-primary" style={{ marginTop: 24 }}>
              {t("care.meet", { n: s.count, species: t(`species.${s.key}.plural`).toLowerCase() })} <ArrowRight size={18} />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
