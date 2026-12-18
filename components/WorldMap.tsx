import Link from "next/link";
import { landDots, MAP, project } from "@/lib/geo";

type Pin = { slug: string; name: string; city: string; lat: number; lng: number; label: string };

const dots = landDots();

/** Dot map of the world with a pin per shelter. Server-rendered SVG, no map tiles or API keys. */
export default function WorldMap({ pins, title, dotColor = "#c9d6cc", activeSlug }: { pins: Pin[]; title: string; dotColor?: string; activeSlug?: string }) {
  const s = 10;
  return (
    <div className="map-wrap">
      <svg viewBox={`0 0 ${MAP.cols * s} ${MAP.rows * s}`} role="img" aria-label={title}>
        <title>{title}</title>
        <g fill={dotColor}>
          {dots.map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x * s + s / 2} cy={y * s + s / 2} r={s * 0.32} />
          ))}
        </g>
        {pins.map((p) => {
          const { x, y } = project(p.lat, p.lng);
          const active = p.slug === activeSlug;
          return (
            <Link key={p.slug} href={`/shelters/${p.slug}`} className="map-pin" aria-label={p.label}>
              <circle className="halo" cx={x * s} cy={y * s} r={s * 1.4} />
              <circle className="dot" cx={x * s} cy={y * s} r={active ? s * 1.05 : s * 0.8} fill={active ? "#c43f74" : "#0f3d2e"} stroke="#ffd84d" strokeWidth={s * 0.3} />
              <title>{p.label}</title>
            </Link>
          );
        })}
      </svg>
    </div>
  );
}
