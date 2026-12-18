"use client";
import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Pause, Play } from "lucide-react";
import { useI18n } from "@/components/I18nProvider";
import { useReducedMotion } from "@/components/motion";

export type ExplorerShelter = {
  slug: string; name: string; city: string; place: string; lat: number; lng: number; available: number;
  thumbs: { id: string; name: string; photoUrl: string }[];
};

type Grid = { cols: number; rows: number; north: number; south: number };

/**
 * Dot map of the world. It visits each shelter in turn until the visitor picks one,
 * then shows who is waiting there.
 */
export default function ShelterExplorer({ shelters, dots, grid }: { shelters: ExplorerShelter[]; dots: [number, number][]; grid: Grid }) {
  const { t } = useI18n();
  const reduced = useReducedMotion();
  const order = useMemo(() => [...shelters].sort((a, b) => b.available - a.available || a.city.localeCompare(b.city)), [shelters]);
  const [active, setActive] = useState(order[0]?.slug);
  const [touring, setTouring] = useState(true);
  const s = 10;

  useEffect(() => {
    if (!touring || reduced || order.length < 2) return;
    const id = window.setTimeout(() => {
      const i = order.findIndex((o) => o.slug === active);
      setActive(order[(i + 1) % order.length].slug);
    }, 3600);
    return () => window.clearTimeout(id);
  }, [active, touring, reduced, order]);

  const pick = (slug: string) => {
    setTouring(false);
    setActive(slug);
  };
  const current = order.find((o) => o.slug === active) ?? order[0];
  const pos = (lat: number, lng: number) => ({
    x: ((lng + 180) / 360) * grid.cols * s,
    y: ((grid.north - lat) / (grid.north - grid.south)) * grid.rows * s,
  });
  const cur = current && pos(current.lat, current.lng);
  const W = grid.cols * s;
  const H = grid.rows * s;
  const px = cur ? (cur.x / W) * 100 : 0;
  const py = cur ? (cur.y / H) * 100 : 0;
  const cardStyle = {
    left: `${px}%`,
    top: `${py}%`,
    transform: `translate(${px < 30 ? "-12%" : px > 70 ? "-88%" : "-50%"}, ${py > 45 ? "calc(-100% - 24px)" : "24px"})`,
  };

  return (
    <div className="explorer">
      <div className="explorer-map">
        <svg viewBox={`0 0 ${grid.cols * s} ${grid.rows * s}`} role="img" aria-label={t("home.map_title")}>
          <g fill="#c9d6cc">
            {dots.map(([x, y]) => <circle key={`${x}-${y}`} cx={x * s + s / 2} cy={y * s + s / 2} r={s * 0.32} />)}
          </g>
          {cur && (
            <g className="sweep" style={{ transform: `translate(${cur.x}px, ${cur.y}px)` }}>
              <line x1={0} y1={-grid.rows * s} x2={0} y2={grid.rows * s} />
              <line x1={-grid.cols * s} y1={0} x2={grid.cols * s} y2={0} />
              <circle r={s * 2.4} />
            </g>
          )}
          {order.map((p) => {
            const { x, y } = pos(p.lat, p.lng);
            const on = p.slug === current?.slug;
            return (
              <g
                key={p.slug}
                className={`pin${on ? " on" : ""}`}
                transform={`translate(${x} ${y})`}
                onMouseEnter={() => pick(p.slug)}
                onClick={() => pick(p.slug)}
              >
                <circle className="halo" r={s * 1.4} />
                <circle className="dot" r={on ? s * 1.1 : s * 0.75} />
              </g>
            );
          })}
        </svg>

        {current && (
          <div className="explorer-card" style={cardStyle} aria-live="polite">
            <div key={current.slug} className="explorer-card-in">
            <p className="tiny muted">{current.place}</p>
            <h3 className="h-sm">{current.name}</h3>
            <p className="small" style={{ marginTop: 2 }}>{t("shelter.available", { n: current.available })}</p>
            {current.thumbs.length > 0 && (
              <div className="explorer-thumbs">
                {current.thumbs.map((p) => (
                  <Link key={p.id} href={`/pets/${p.id}`} title={p.name}>
                    <Image src={p.photoUrl} alt={p.name} width={64} height={64} />
                  </Link>
                ))}
              </div>
            )}
            <Link href={`/shelters/${current.slug}`} className="link small" style={{ display: "inline-flex", alignItems: "center", gap: 4, marginTop: 12 }}>
              {t("shelter.meet")} <ArrowRight size={14} />
            </Link>
            </div>
          </div>
        )}
      </div>

      <div>
        <div className="row-between" style={{ alignItems: "center", marginBottom: 4 }}>
          <span className="tiny muted">{t("explorer.pick")}</span>
          {!reduced && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setTouring((v) => !v)} aria-pressed={!touring}>
              {touring ? <Pause size={14} /> : <Play size={14} />} {t(touring ? "explorer.stop" : "explorer.tour")}
            </button>
          )}
        </div>
        <ul className="shelter-list">
          {order.map((o) => (
            <li key={o.slug}>
              <Link
                href={`/shelters/${o.slug}`}
                className={o.slug === current?.slug ? "on" : undefined}
                onMouseEnter={() => pick(o.slug)}
                onFocus={() => pick(o.slug)}
                aria-current={o.slug === current?.slug ? "true" : undefined}
              >
                <span>
                  <b>{o.city}</b>
                  <span className="muted small" style={{ display: "block" }}>{o.place === o.city ? o.name : o.place.split(", ").slice(1).join(", ")}</span>
                </span>
                <span className="small" style={{ alignSelf: "center" }}>{t("shelter.available", { n: o.available })}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
