"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { useI18n } from "@/components/I18nProvider";
import { useReducedMotion } from "@/components/motion";

export type DeckPet = { id: string; name: string; photoUrl: string | null; line: string; place: string; traits: string[] };
export type DeckAdoption = { id: string; name: string; photoUrl: string | null; place: string; ago: string };

const STEP = 4200;
const OUT = 420;

/**
 * A stack of pet cards that deals itself every few seconds. Drag or swipe the top card,
 * use the arrows, or the arrow keys. Stops on hover, on focus and with reduced motion.
 */
export default function HeroDeck({ pets, adoptions }: { pets: DeckPet[]; adoptions: DeckAdoption[] }) {
  const { t } = useI18n();
  const reduced = useReducedMotion();
  const [top, setTop] = useState(0);
  const [leaving, setLeaving] = useState<null | 1 | -1>(null);
  const [drag, setDrag] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const [chip, setChip] = useState(0);
  const start = useRef<{ x: number; id: number } | null>(null);
  const moved = useRef(false);
  const n = pets.length;
  const running = !paused && !hover && !reduced && n > 1;

  const go = useCallback(
    (dir: 1 | -1) => {
      if (leaving || n < 2) return;
      if (dir === -1) {
        setTop((i) => (i - 1 + n) % n);
        return;
      }
      setLeaving(1);
      window.setTimeout(() => {
        setTop((i) => (i + 1) % n);
        setLeaving(null);
        setDrag(0);
      }, OUT);
    },
    [leaving, n],
  );

  useEffect(() => {
    if (!running) return;
    const id = window.setTimeout(() => go(1), STEP);
    return () => window.clearTimeout(id);
  }, [running, top, go]);

  useEffect(() => {
    if (reduced || paused || adoptions.length < 2) return;
    const id = window.setInterval(() => setChip((c) => (c + 1) % adoptions.length), 3200);
    return () => window.clearInterval(id);
  }, [reduced, paused, adoptions.length]);

  if (!n) return null;

  const onDown = (e: React.PointerEvent) => {
    if (leaving) return;
    start.current = { x: e.clientX, id: e.pointerId };
    moved.current = false;
  };
  const onMove = (e: React.PointerEvent) => {
    if (!start.current || start.current.id !== e.pointerId) return;
    const dx = e.clientX - start.current.x;
    if (Math.abs(dx) > 6) {
      moved.current = true;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    setDrag(dx);
  };
  const onUp = () => {
    if (!start.current) return;
    start.current = null;
    if (Math.abs(drag) > 90) {
      setLeaving(drag > 0 ? 1 : -1);
      window.setTimeout(() => {
        setTop((i) => (i + 1) % n);
        setLeaving(null);
        setDrag(0);
      }, OUT);
    } else setDrag(0);
  };

  const shown = [0, 1, 2].map((k) => pets[(top + k) % n]).slice(0, Math.min(3, n));
  const a = adoptions[chip % Math.max(1, adoptions.length)];

  return (
    <div
      className="deck"
      role="region"
      aria-roledescription={t("deck.role")}
      aria-label={t("home.featured")}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setHover(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
      }}
    >
      <div className="deck-stack">
        {shown
          .map((p, k) => {
            const isTop = k === 0;
            const out = isTop && leaving;
            const style: React.CSSProperties = isTop
              ? {
                  transform: out ? `translateX(${leaving! * 130}%) rotate(${leaving! * 18}deg)` : `translateX(${drag}px) rotate(${drag / 18}deg)`,
                  opacity: out ? 0 : 1,
                  transition: drag && !out ? "none" : undefined,
                  zIndex: 3,
                }
              : { transform: `translateY(${k * 14}px) scale(${1 - k * 0.05}) rotate(${k % 2 ? 3 : -3}deg)`, zIndex: 3 - k };
            return (
              <article
                key={`${p.id}-${(top + k) % n}`}
                className={`deck-card${isTop ? " is-top" : ""}`}
                style={style}
                aria-hidden={!isTop}
                onPointerDown={isTop ? onDown : undefined}
                onPointerMove={isTop ? onMove : undefined}
                onPointerUp={isTop ? onUp : undefined}
                onPointerCancel={isTop ? onUp : undefined}
              >
                {p.photoUrl && <Image src={p.photoUrl} alt="" fill sizes="(min-width: 1024px) 460px, 90vw" priority={k === 0} draggable={false} />}
                {isTop && running && <span className="deck-timer" key={top} style={{ animationDuration: `${STEP}ms` }} aria-hidden />}
                {isTop && drag > 40 && <span className="deck-stamp yes" aria-hidden>{t("deck.like")}</span>}
                {isTop && drag < -40 && <span className="deck-stamp no" aria-hidden>{t("deck.next")}</span>}
                <div className="deck-info">
                  <div>
                    <h3>{p.name}</h3>
                    <p>{p.line}</p>
                    <p className="deck-place">{p.place}</p>
                  </div>
                  {isTop && (
                    <Link
                      href={`/pets/${p.id}`}
                      className="btn btn-butter btn-sm"
                      tabIndex={0}
                      onClick={(e) => moved.current && e.preventDefault()}
                      draggable={false}
                    >
                      {t("deck.meet", { name: p.name })}
                    </Link>
                  )}
                </div>
                {isTop && p.traits.length > 0 && (
                  <ul className="deck-traits" aria-label={t("deck.traits")}>
                    {p.traits.slice(0, 3).map((tr) => <li key={tr}>{tr}</li>)}
                  </ul>
                )}
              </article>
            );
          })
          .reverse()}
      </div>

      <div className="deck-controls">
        <button type="button" className="icon-btn round" onClick={() => go(-1)} aria-label={t("deck.prev")}><ArrowLeft size={18} /></button>
        <span className="deck-count" aria-live={running ? "off" : "polite"}>
          {t("deck.count", { i: top + 1, n })}
        </span>
        <button type="button" className="icon-btn round" onClick={() => go(1)} aria-label={t("deck.next_pet")}><ArrowRight size={18} /></button>
        {!reduced && n > 1 && (
          <button type="button" className="icon-btn round" onClick={() => setPaused((v) => !v)} aria-pressed={paused} aria-label={t(paused ? "motion.play" : "motion.pause")}>
            {paused ? <Play size={16} /> : <Pause size={16} />}
          </button>
        )}
        <span className="deck-hint">{t("deck.hint")}</span>
      </div>

      {a && (
        <Link href={`/pets/${a.id}`} className="deck-chip" key={a.id} aria-label={t("deck.went_home", { name: a.name, place: a.place, ago: a.ago })}>
          {a.photoUrl && <Image src={a.photoUrl} alt="" width={40} height={40} />}
          <span>
            <b>{t("deck.went_home_short", { name: a.name })}</b>
            <span>{a.place} · {a.ago}</span>
          </span>
        </Link>
      )}
    </div>
  );
}
