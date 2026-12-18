"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/I18nProvider";
import { useToast } from "@/components/ToastProvider";
import { api } from "@/lib/client";

const SPECIES = ["Dog", "Cat", "Rabbit", "Bird", "Small pet"];
const FLAGS = ["vaccinated", "neutered", "houseTrained", "goodWithKids", "goodWithPets", "featured"] as const;

export type PetFormValues = {
  name: string; breed: string; species: string; age: number; weight: number | null; gender: string; color: string;
  photoUrl: string; description: string; traits: string[]; locationId: string | null; status?: string;
} & Record<(typeof FLAGS)[number], boolean>;

const EMPTY: PetFormValues = { name: "", breed: "", species: "Dog", age: 1, weight: null, gender: "Unknown", color: "", photoUrl: "", description: "", traits: [], locationId: null, vaccinated: false, neutered: false, houseTrained: false, goodWithKids: false, goodWithPets: false, featured: false };

export default function PetForm({ id, initial, shelters }: { id?: string; initial?: PetFormValues; shelters: { id: string; label: string }[] }) {
  const { t } = useI18n();
  const toast = useToast();
  const router = useRouter();
  const [v, setV] = useState<PetFormValues>(initial ?? EMPTY);
  const [years, setYears] = useState(Math.floor(v.age));
  const [months, setMonths] = useState(Math.round((v.age % 1) * 12));
  const [traits, setTraits] = useState(v.traits.join(", "));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = <K extends keyof PetFormValues>(k: K, val: PetFormValues[K]) => setV((x) => ({ ...x, [k]: val }));

  const upload = async (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    try {
      const { url } = await api<{ url: string }>("/api/upload", t, { method: "POST", body: fd });
      set("photoUrl", url);
    } catch (e) {
      toast((e as Error).message, true);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const payload = {
      ...v,
      age: Math.round((years + months / 12) * 100) / 100,
      color: v.color || null,
      description: v.description || null,
      photoUrl: v.photoUrl || null,
      photos: v.photoUrl ? [v.photoUrl] : [],
      traits: traits.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 8),
    };
    if (!id) delete payload.status;
    try {
      const res = await api<{ pet: { id: string } }>(id ? `/api/pets/${id}` : "/api/pets", t, { method: id ? "PATCH" : "POST", json: payload });
      toast(t("form.saved"));
      router.push(`/pets/${res.pet.id}`);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="stack" style={{ maxWidth: 760 }}>
      <div style={{ display: "grid", gap: 16 }} className="md:grid-cols-2">
        <label className="field"><span className="label">{t("form.name")}</span><input className="input" value={v.name} onChange={(e) => set("name", e.target.value)} required maxLength={60} /></label>
        <label className="field"><span className="label">{t("filter.species")}</span>
          <select className="select" value={v.species} onChange={(e) => set("species", e.target.value)}>{SPECIES.map((s) => <option key={s} value={s}>{t(`species.${s}`)}</option>)}</select>
        </label>
        <label className="field"><span className="label">{t("form.breed")}</span><input className="input" value={v.breed} onChange={(e) => set("breed", e.target.value)} required maxLength={80} /></label>
        <label className="field"><span className="label">{t("pet.sex")}</span>
          <select className="select" value={v.gender} onChange={(e) => set("gender", e.target.value)}>{["Male", "Female", "Unknown"].map((g) => <option key={g} value={g}>{t(`gender.${g}`)}</option>)}</select>
        </label>
        <div className="field"><span className="label">{t("pet.age")}</span>
          <div style={{ display: "flex", gap: 8 }}>
            <label style={{ flex: 1 }}><span className="sr-only">{t("form.years")}</span><input className="input" type="number" min={0} max={40} value={years} onChange={(e) => setYears(Number(e.target.value))} /></label>
            <span className="small muted" style={{ alignSelf: "center" }}>{t("form.years")}</span>
            <label style={{ flex: 1 }}><span className="sr-only">{t("form.months")}</span><input className="input" type="number" min={0} max={11} value={months} onChange={(e) => setMonths(Number(e.target.value))} /></label>
            <span className="small muted" style={{ alignSelf: "center" }}>{t("form.months")}</span>
          </div>
        </div>
        <label className="field"><span className="label">{t("pet.weight")} (kg)</span><input className="input" type="number" min={0} max={150} step={0.1} value={v.weight ?? ""} onChange={(e) => set("weight", e.target.value === "" ? null : Number(e.target.value))} /></label>
        <label className="field"><span className="label">{t("pet.colour")}</span><input className="input" value={v.color} onChange={(e) => set("color", e.target.value)} maxLength={60} /></label>
        <label className="field"><span className="label">{t("form.shelter")}</span>
          <select className="select" value={v.locationId ?? ""} onChange={(e) => set("locationId", e.target.value || null)}>
            <option value="">{t("form.no_shelter")}</option>
            {shelters.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </label>
      </div>
      <label className="field"><span className="label">{t("form.about")}</span><textarea className="textarea" value={v.description} onChange={(e) => set("description", e.target.value)} maxLength={3000} style={{ minHeight: 160 }} /></label>
      <label className="field"><span className="label">{t("form.traits")}</span><span className="hint">{t("form.traits_hint")}</span><input className="input" value={traits} onChange={(e) => setTraits(e.target.value)} /></label>
      <div className="field">
        <span className="label">{t("form.photo")}</span>
        <input className="input" type="url" placeholder="https://" value={v.photoUrl} onChange={(e) => set("photoUrl", e.target.value)} />
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        <span className="hint">{t("form.photo_hint")}</span>
      </div>
      <fieldset style={{ border: 0, padding: 0, margin: 0, display: "grid", gap: 10 }} className="md:grid-cols-2">
        <legend className="label" style={{ marginBottom: 10 }}>{t("form.flags")}</legend>
        {FLAGS.map((f) => <label key={f} className="check"><input type="checkbox" checked={v[f]} onChange={(e) => set(f, e.target.checked)} />{t(`form.flag.${f}`)}</label>)}
      </fieldset>
      {id && (
        <label className="field"><span className="label">{t("form.status")}</span>
          <select className="select" value={v.status} onChange={(e) => set("status", e.target.value)}>
            {["AVAILABLE", "PENDING", "ADOPTED"].map((s) => <option key={s} value={s}>{t(`status.${s}`)}</option>)}
          </select>
          <span className="hint">{t("form.status_hint")}</span>
        </label>
      )}
      {error && <p className="notice err" role="alert">{error}</p>}
      <div style={{ display: "flex", gap: 12 }}>
        <button className="btn btn-primary" disabled={busy}>{id ? t("common.save") : t("form.create")}</button>
        <button type="button" className="btn btn-ghost" onClick={() => router.back()}>{t("common.cancel")}</button>
      </div>
    </form>
  );
}
