"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/components/I18nProvider";

const ITEMS = ["home", "time", "money", "landlord", "everyone", "plan"] as const;
const KEY = "pawsible_ready";

/** A short self-check before applying. Kept in this browser only. */
export default function ReadyChecklist({ compact = false }: { compact?: boolean }) {
  const { t } = useI18n();
  const [done, setDone] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      if (Array.isArray(saved)) setDone(saved.filter((x) => ITEMS.includes(x)));
    } catch {}
  }, []);

  const toggle = (k: string) => {
    setDone((d) => {
      const next = d.includes(k) ? d.filter((x) => x !== k) : [...d, k];
      localStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  };

  const n = done.length;
  const pct = n / ITEMS.length;
  const r = 34;
  const c = 2 * Math.PI * r;
  const verdict = n === ITEMS.length ? "all" : n >= 4 ? "close" : n > 0 ? "some" : "none";

  return (
    <div className={`ready${compact ? " compact" : ""}`}>
      <div className="ready-head">
        <svg width="84" height="84" viewBox="0 0 84 84" aria-hidden>
          <circle cx="42" cy="42" r={r} fill="none" stroke="rgba(15,61,46,.12)" strokeWidth="8" />
          <circle cx="42" cy="42" r={r} fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} transform="rotate(-90 42 42)" style={{ transition: "stroke-dashoffset .5s cubic-bezier(.2,.7,.2,1)" }} />
          <text x="42" y="48" textAnchor="middle" fontSize="18" fontWeight="800" fill="currentColor">{n}/{ITEMS.length}</text>
        </svg>
        <div>
          <h3 className="h-sm">{t("ready.title")}</h3>
          <p className="small" aria-live="polite" style={{ marginTop: 4 }}>{t(`ready.verdict.${verdict}`)}</p>
        </div>
      </div>
      <ul className="ready-list">
        {ITEMS.map((k) => (
          <li key={k}>
            <label className={done.includes(k) ? "on" : undefined}>
              <input type="checkbox" checked={done.includes(k)} onChange={() => toggle(k)} />
              <span className="box" aria-hidden />
              <span>
                <b>{t(`ready.${k}.title`)}</b>
                {!compact && <span className="small muted" style={{ display: "block" }}>{t(`ready.${k}.body`)}</span>}
              </span>
            </label>
          </li>
        ))}
      </ul>
      {n === ITEMS.length ? (
        <Link href="/match" className="btn btn-primary" style={{ marginTop: 16 }}>{t("home.match_cta")} <ArrowRight size={18} /></Link>
      ) : compact ? (
        <Link href="/guide" className="link small" style={{ marginTop: 14, display: "inline-block" }}>{t("ready.read_guide")}</Link>
      ) : null}
      <p className="tiny muted" style={{ marginTop: 12 }}>{t("ready.private")}</p>
    </div>
  );
}
