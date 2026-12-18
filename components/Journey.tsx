"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { CalendarDays, Check, Heart, Home, Send } from "lucide-react";
import { useI18n } from "@/components/I18nProvider";
import { useReducedMotion } from "@/components/motion";

type Pic = { name: string; photoUrl: string | null };
const STEP = 5200;

/** The four steps of an adoption, each with a small picture of that screen. Moves on by itself. */
export default function Journey({ pics, shelter }: { pics: Pic[]; shelter: string }) {
  const { t } = useI18n();
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);
  const [hold, setHold] = useState(false);
  const steps = [1, 2, 3, 4];
  const pet = pics[0] ?? { name: "Mango", photoUrl: null };

  useEffect(() => {
    if (reduced || hold) return;
    const id = window.setTimeout(() => setStep((s) => (s + 1) % steps.length), STEP);
    return () => window.clearTimeout(id);
  }, [step, reduced, hold, steps.length]);

  return (
    <div className="journey" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}>
      <div className="journey-steps" role="tablist" aria-label={t("home.how_title")}>
        {steps.map((n, i) => (
          <button
            key={n}
            type="button"
            role="tab"
            id={`jt-${n}`}
            aria-selected={i === step}
            aria-controls="journey-panel"
            className={`journey-step${i === step ? " on" : ""}${i < step ? " done" : ""}`}
            onClick={() => setStep(i)}
            onFocus={() => setHold(true)}
            onBlur={() => setHold(false)}
          >
            <span className="journey-n">{String(n).padStart(2, "0")}</span>
            <span>
              <b>{t(`journey.${n}.title`)}</b>
              <span className="journey-body">{t(`journey.${n}.body`)}</span>
            </span>
            {i === step && !reduced && !hold && <i className="journey-bar" style={{ animationDuration: `${STEP}ms` }} aria-hidden />}
          </button>
        ))}
      </div>

      <div className="journey-stage" id="journey-panel" role="tabpanel" aria-labelledby={`jt-${step + 1}`}>
        <div className="screen" key={step}>
          {step === 0 && (
            <div className="screen-find">
              {pics.slice(0, 3).map((p, i) => (
                <div key={p.name} className={`mini-card${i === 1 ? " liked" : ""}`}>
                  <div className="mini-ph">{p.photoUrl && <Image src={p.photoUrl} alt="" fill sizes="160px" />}</div>
                  <b>{p.name}</b>
                  {i === 1 && <span className="mini-heart"><Heart size={14} fill="currentColor" /></span>}
                </div>
              ))}
            </div>
          )}
          {step === 1 && (
            <div className="screen-form">
              <p className="screen-title">{t("journey.form.title", { name: pics[1]?.name ?? pet.name })}</p>
              <div className="fake-field"><span>{t("journey.form.home")}</span><b className="type">{t("home_type.Apartment")}</b></div>
              <div className="fake-field"><span>{t("journey.form.routine")}</span><b className="type delay">{t("journey.form.routine_value")}</b></div>
              <div className="fake-btn"><Send size={14} /> {t("apply.submit")}</div>
            </div>
          )}
          {step === 2 && (
            <div className="screen-chat">
              <div className="bubble them">
                <b>{shelter}</b>
                {t("journey.chat.them", { name: pics[1]?.name ?? pet.name })}
              </div>
              <div className="bubble me">{t("journey.chat.me")}</div>
              <div className="cal"><CalendarDays size={16} /> {t("journey.chat.slot")}</div>
            </div>
          )}
          {step === 3 && (
            <div className="screen-home">
              <div className="home-ph">{(pics[1] ?? pet).photoUrl && <Image src={(pics[1] ?? pet).photoUrl!} alt="" fill sizes="360px" />}</div>
              <div className="home-msg">
                <span className="tickmark"><Check size={16} /></span>
                <span>
                  <b>{t("journey.home.title", { name: pics[1]?.name ?? pet.name })}</b>
                  <span className="small">{t("journey.home.body")}</span>
                </span>
                <Home size={18} aria-hidden style={{ marginLeft: "auto" }} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
