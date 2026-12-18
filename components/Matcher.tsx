"use client";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, Info } from "lucide-react";
import { useI18n } from "@/components/I18nProvider";
import { rankPets, type Answers, type MatchPet } from "@/lib/match";

type Pet = MatchPet & { id: string; name: string; breed: string; photoUrl: string | null; city: string | null };

const DEFAULTS: Answers = { species: "any", home: "flat", activity: "balanced", kids: false, otherPets: false, firstTime: true };

/** Moves rows to their new place smoothly when the order changes (FLIP). */
function useFlip(order: string) {
  const list = useRef<HTMLOListElement>(null);
  const last = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const next = new Map<string, number>();
    el.querySelectorAll<HTMLElement>("[data-id]").forEach((row) => {
      const id = row.dataset.id!;
      const top = row.getBoundingClientRect().top;
      next.set(id, top);
      const before = last.current.get(id);
      if (!reduce && before !== undefined && before !== top) {
        row.animate([{ transform: `translateY(${before - top}px)` }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,.7,.2,1)" });
      }
    });
    last.current = next;
  }, [order]);
  return list;
}

export default function Matcher({ pets, species }: { pets: Pet[]; species: string[] }) {
  const { t } = useI18n();
  const [a, setA] = useState<Answers>(DEFAULTS);
  const ranked = useMemo(() => rankPets(pets, a).slice(0, 12), [pets, a]);
  const list = useFlip(ranked.map((r) => r.pet.id).join());
  const set = <K extends keyof Answers>(k: K, v: Answers[K]) => setA((x) => ({ ...x, [k]: v }));

  const radio = <K extends keyof Answers>(k: K, options: { v: Answers[K]; label: string }[]) => (
    <div className="choice-group">
      {options.map((o) => (
        <label key={String(o.v)} className="choice">
          <input type="radio" name={k} checked={a[k] === o.v} onChange={() => set(k, o.v)} />
          <span>{o.label}</span>
        </label>
      ))}
    </div>
  );
  const yesNo = [{ v: true, label: t("common.yes") }, { v: false, label: t("common.no") }];

  return (
    <div className="match-layout">
      <form className="match-q stack" onSubmit={(e) => e.preventDefault()} aria-label={t("match.questions")}>
        <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="label" style={{ marginBottom: 10 }}>1. {t("match.q.species")}</legend>
          {radio("species", [{ v: "any" as const, label: t("match.any") }, ...species.map((s) => ({ v: s as Answers["species"], label: t(`species.${s}.plural`) }))])}
        </fieldset>
        <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="label" style={{ marginBottom: 10 }}>2. {t("match.q.home")}</legend>
          {radio("home", [{ v: "flat" as const, label: t("match.flat") }, { v: "house" as const, label: t("match.house") }])}
        </fieldset>
        <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="label" style={{ marginBottom: 10 }}>3. {t("match.q.activity")}</legend>
          {radio("activity", (["calm", "balanced", "active"] as const).map((v) => ({ v, label: t(`match.activity.${v}`) })))}
        </fieldset>
        <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="label" style={{ marginBottom: 10 }}>4. {t("match.q.kids")}</legend>
          {radio("kids", yesNo)}
        </fieldset>
        <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="label" style={{ marginBottom: 10 }}>5. {t("match.q.pets")}</legend>
          {radio("otherPets", yesNo)}
        </fieldset>
        <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="label" style={{ marginBottom: 10 }}>6. {t("match.q.first")}</legend>
          {radio("firstTime", yesNo)}
        </fieldset>
        <p className="tiny muted" style={{ display: "flex", gap: 6 }}><Info size={14} aria-hidden style={{ flexShrink: 0, marginTop: 2 }} />{t("match.how")}</p>
      </form>

      <section aria-live="polite" aria-label={t("match.results")}>
        <p className="muted small" style={{ marginBottom: 8 }}>{t("match.showing", { n: ranked.length })}</p>
        {ranked.length === 0 && <p className="empty">{t("match.none")}</p>}
        <ol ref={list} style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {ranked.map(({ pet, result }) => (
            <li key={pet.id} data-id={pet.id}>
              <Link href={`/pets/${pet.id}`} className="match-row">
                <div style={{ position: "relative", aspectRatio: "1", borderRadius: 12, overflow: "hidden", background: "var(--mist)" }}>
                  {pet.photoUrl && <Image src={pet.photoUrl} alt="" fill sizes="150px" />}
                </div>
                <div>
                  <h3 className="h-sm">{pet.name}</h3>
                  <p className="small muted">{pet.breed}{pet.city && ` · ${pet.city}`}</p>
                  <ul style={{ listStyle: "none", padding: 0, margin: "10px 0 0", display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {result.reasons.slice(0, 4).map((r) => (
                      <li key={r.key} className={`chip ${r.good ? "good" : "warn"}`}>
                        {r.good && <Check size={14} aria-hidden />}{t(r.key)}
                      </li>
                    ))}
                  </ul>
                </div>
                <div style={{ textAlign: "right", minWidth: 90 }} className="hide-sm">
                  <span className="score">{result.score}%</span>
                  <div className="meter"><i style={{ width: `${result.score}%` }} /></div>
                  <span className="tiny muted">{t("match.fit")}</span>
                </div>
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
