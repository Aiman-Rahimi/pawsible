"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/I18nProvider";
import { api } from "@/lib/client";

const HOMES = ["House", "Apartment", "Condo", "Farm", "Other"] as const;

export default function ApplicationForm({ petId, petName }: { petId: string; petName: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [homeType, setHome] = useState<string>("");
  const [hasYard, setYard] = useState<string>("");
  const [experience, setExperience] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!homeType) return setError(t("apply.need_home"));
    setBusy(true);
    try {
      await api("/api/adoption", t, {
        method: "POST",
        json: { petId, homeType, hasYard: hasYard === "" ? undefined : hasYard === "yes", experience: experience || undefined, message },
      });
      router.push(`/adoption/mine?sent=${encodeURIComponent(petName)}`);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="stack" style={{ maxWidth: 640 }} noValidate>
      <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
        <legend className="label" style={{ marginBottom: 10 }}>{t("apply.home")}</legend>
        <div className="choice-group">
          {HOMES.map((h) => (
            <label key={h} className="choice">
              <input type="radio" name="homeType" value={h} checked={homeType === h} onChange={() => setHome(h)} />
              <span>{t(`home_type.${h}`)}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset style={{ border: 0, padding: 0, margin: "24px 0 0" }}>
        <legend className="label" style={{ marginBottom: 10 }}>{t("apply.yard")}</legend>
        <div className="choice-group">
          {["yes", "no"].map((v) => (
            <label key={v} className="choice">
              <input type="radio" name="hasYard" value={v} checked={hasYard === v} onChange={() => setYard(v)} />
              <span>{t(v === "yes" ? "common.yes" : "common.no")}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="field" style={{ marginTop: 24 }}>
        <span className="label">{t("apply.experience")}</span>
        <span className="hint">{t("apply.experience_hint")}</span>
        <textarea className="textarea" value={experience} maxLength={2000} onChange={(e) => setExperience(e.target.value)} />
      </label>
      <label className="field" style={{ marginTop: 24 }}>
        <span className="label">{t("apply.message", { name: petName })}</span>
        <span className="hint">{t("apply.message_hint")}</span>
        <textarea className="textarea" value={message} minLength={20} maxLength={2000} required onChange={(e) => setMessage(e.target.value)} style={{ minHeight: 160 }} />
        <span className="hint" aria-live="polite">{message.trim().length < 20 ? t("apply.chars_left", { n: 20 - message.trim().length }) : t("apply.chars_ok")}</span>
      </label>
      {error && <p className="notice err" role="alert">{error}</p>}
      <div style={{ display: "flex", gap: 12, marginTop: 24 }}>
        <button className="btn btn-primary" disabled={busy || message.trim().length < 20}>{busy ? t("common.sending") : t("apply.submit")}</button>
        <button type="button" className="btn btn-ghost" onClick={() => router.back()}>{t("common.cancel")}</button>
      </div>
      <p className="tiny muted">{t("apply.privacy")}</p>
    </form>
  );
}
