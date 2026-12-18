"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/I18nProvider";
import { useToast } from "@/components/ToastProvider";
import { api } from "@/lib/client";

/** Shown to the person who adopted the pet, once, so they can post an update from home. */
export default function FamilyUpdateForm({ petId, petName }: { petId: string; petName: string }) {
  const { t } = useI18n();
  const toast = useToast();
  const router = useRouter();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="panel stack"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          await api(`/api/reviews/${petId}`, t, { method: "POST", json: { comment: text } });
          toast(t("updates.posted"));
          router.refresh();
        } catch (err) {
          toast((err as Error).message, true);
        } finally {
          setBusy(false);
        }
      }}
    >
      <label className="field">
        <span className="label">{t("updates.form_label", { name: petName })}</span>
        <textarea className="textarea" value={text} onChange={(e) => setText(e.target.value)} minLength={10} maxLength={1500} required />
        <span className="hint">{t("updates.form_hint")}</span>
      </label>
      <button className="btn btn-primary" disabled={busy || text.trim().length < 10}>{t("updates.post")}</button>
    </form>
  );
}
