"use client";
import { useRef } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useI18n } from "@/components/I18nProvider";

/** A row you can scroll sideways with the buttons, a trackpad, a swipe, or by dragging with the mouse. */
export default function Rail({ children, label }: { children: React.ReactNode; label: string }) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);

  const by = (dir: number) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <div className="rail-wrap">
      <div className="rail-btns">
        <button type="button" className="icon-btn round" onClick={() => by(-1)} aria-label={t("rail.prev")}><ArrowLeft size={18} /></button>
        <button type="button" className="icon-btn round" onClick={() => by(1)} aria-label={t("rail.next")}><ArrowRight size={18} /></button>
      </div>
      <div
        ref={ref}
        className="rail"
        role="region"
        aria-label={label}
        tabIndex={0}
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse" || !ref.current) return;
          drag.current = { x: e.clientX, left: ref.current.scrollLeft, moved: false };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || !ref.current) return;
          const dx = e.clientX - d.x;
          if (Math.abs(dx) > 5) {
            d.moved = true;
            ref.current.classList.add("dragging");
          }
          ref.current.scrollLeft = d.left - dx;
        }}
        onPointerUp={() => {
          ref.current?.classList.remove("dragging");
          window.setTimeout(() => (drag.current = null), 0);
        }}
        onPointerLeave={() => {
          ref.current?.classList.remove("dragging");
          drag.current = null;
        }}
        onClickCapture={(e) => {
          if (drag.current?.moved) {
            e.preventDefault();
            e.stopPropagation();
          }
        }}
      >
        {children}
      </div>
    </div>
  );
}
