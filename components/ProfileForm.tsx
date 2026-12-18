"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/I18nProvider";
import { useToast } from "@/components/ToastProvider";
import { api } from "@/lib/client";

export default function ProfileForm({ name: n, bio: b }: { name: string; bio: string }) {
  const { t } = useI18n();
  const toast = useToast();
  const router = useRouter();
  const [name, setName] = useState(n);
  const [bio, setBio] = useState(b);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          await api("/api/profile", t, { method: "PATCH", json: { name, bio } });
          toast(t("profile.saved"));
          router.refresh();
        } catch (err) {
          toast((err as Error).message, true);
        } finally {
          setBusy(false);
        }
      }}
    >
      <label className="field"><span className="label">{t("profile.name")}</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={60} required autoComplete="name" /></label>
      <label className="field"><span className="label">{t("profile.bio")}</span><span className="hint">{t("profile.bio_hint")}</span><textarea className="textarea" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={300} /></label>
      <button className="btn btn-primary" disabled={busy}>{t("common.save")}</button>
    </form>
  );
}
