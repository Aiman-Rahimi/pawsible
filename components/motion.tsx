"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Pause, Play } from "lucide-react";
import { useI18n } from "@/components/I18nProvider";

/** True when the visitor asked their system for less motion. */
export function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return reduced;
}

/** Fades sections in as they scroll into view. Content stays visible if scripts never run. */
export function RevealObserver() {
  const path = usePathname();
  useEffect(() => {
    const els = [...document.querySelectorAll<HTMLElement>("[data-reveal]:not(.in)")];
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [path]);
  return null;
}

/** Counts up to a real number the first time it is seen. */
export function CountUp({ value, locale }: { value: number; locale: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(value);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const dur = 1200;
      const tick = (now: number) => {
        const p = Math.min(1, (now - t0) / dur);
        setShown(Math.round(value * (1 - Math.pow(1 - p, 3))));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      setShown(0);
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value]);
  return <span ref={ref}>{new Intl.NumberFormat(locale === "ms" ? "ms-MY" : "en-GB").format(shown)}</span>;
}

/** An endless strip that scrolls sideways. The copy for screen readers is read once. */
export function Marquee({ children, label, speed = 50 }: { children: React.ReactNode; label: string; speed?: number }) {
  const { t } = useI18n();
  const [paused, setPaused] = useState(false);
  return (
    <div className={`marquee${paused ? " paused" : ""}`} role="region" aria-label={label}>
      <div className="marquee-track" style={{ animationDuration: `${speed}s` }}>
        <div className="marquee-set">{children}</div>
        <div className="marquee-set" aria-hidden inert>{children}</div>
      </div>
      <button type="button" className="marquee-btn" onClick={() => setPaused((p) => !p)} aria-pressed={paused} aria-label={t(paused ? "motion.play" : "motion.pause")}>
        {paused ? <Play size={14} /> : <Pause size={14} />}
      </button>
    </div>
  );
}
