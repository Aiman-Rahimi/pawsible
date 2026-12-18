"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { useI18n } from "@/components/I18nProvider";
import { useReducedMotion } from "@/components/motion";

export type Story = { id: string; petId: string; pet: string; photoUrl: string | null; text: string; by: string; place: string; ago: string };
const STEP = 6500;

/** Updates from adopters, one at a time. */
export default function StoryCarousel({ stories }: { stories: Story[] }) {
  const { t } = useI18n();
  const reduced = useReducedMotion();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const n = stories.length;
  const running = !paused && !hover && !reduced && n > 1;

  useEffect(() => {
    if (!running) return;
    const id = window.setTimeout(() => setI((v) => (v + 1) % n), STEP);
    return () => window.clearTimeout(id);
  }, [i, running, n]);

  if (!n) return null;
  const s = stories[i];

  return (
    <div
      className="stories"
      role="region"
      aria-roledescription={t("deck.role")}
      aria-label={t("community.stories_title")}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <div className="story-ph">
        {stories.map((st, k) =>
          st.photoUrl ? (
            <Image key={st.id} src={st.photoUrl} alt={k === i ? t("story.photo_alt", { name: st.pet }) : ""} fill sizes="(min-width: 1024px) 520px, 100vw" className={k === i ? "on" : undefined} />
          ) : null,
        )}
        <span className="story-tag">{t("story.went_home", { name: s.pet })}</span>
      </div>
      <figure className="story-body" key={s.id}>
        <blockquote>
          <p>{s.text}</p>
        </blockquote>
        <figcaption>
          <b>{s.by}</b>
          <span className="muted">{t("story.with", { name: s.pet })} · {s.place} · {s.ago}</span>
        </figcaption>
        <Link href={`/pets/${s.petId}`} className="link small" style={{ marginTop: 18, display: "inline-block" }}>{t("story.read_more", { name: s.pet })}</Link>
      </figure>
      <div className="story-nav">
        <button type="button" className="icon-btn round" onClick={() => setI((v) => (v - 1 + n) % n)} aria-label={t("story.prev")}><ArrowLeft size={18} /></button>
        <div className="story-dots" aria-hidden>
          {stories.map((st, k) => (
            <span key={st.id} className={k === i ? "on" : undefined}>
              {k === i && running && <i style={{ animationDuration: `${STEP}ms` }} />}
            </span>
          ))}
        </div>
        <button type="button" className="icon-btn round" onClick={() => setI((v) => (v + 1) % n)} aria-label={t("story.next")}><ArrowRight size={18} /></button>
        {!reduced && (
          <button type="button" className="icon-btn round" onClick={() => setPaused((v) => !v)} aria-pressed={paused} aria-label={t(paused ? "motion.play" : "motion.pause")}>
            {paused ? <Play size={16} /> : <Pause size={16} />}
          </button>
        )}
        <span className="sr-only" aria-live="polite">{t("deck.count", { i: i + 1, n })}</span>
      </div>
    </div>
  );
}
