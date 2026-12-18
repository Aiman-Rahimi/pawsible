"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/I18nProvider";
import { useToast } from "@/components/ToastProvider";
import { api } from "@/lib/client";
import { plural } from "@/lib/i18n/core";

export default function DecisionPanel({ id, petName, applicant, others }: { id: string; petName: string; applicant: string; others: number }) {
  const { t } = useI18n();
  const toast = useToast();
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const decide = async (status: "APPROVED" | "REJECTED") => {
    if (status === "APPROVED" && !confirm(others ? plural(t, "decide.confirm_others", others, { name: applicant, pet: petName }) : t("decide.confirm", { name: applicant, pet: petName }))) return;
    setBusy(true);
    try {
      const res = await api<{ closedCount: number }>(`/api/adoption/${id}`, t, { method: "PATCH", json: { status, reviewNote: note || undefined } });
      toast(status === "APPROVED" ? (res.closedCount ? plural(t, "decide.approved", res.closedCount) : t("decide.approved_alone")) : t("decide.rejected"));
      router.refresh();
    } catch (e) {
      toast((e as Error).message, true);
      setBusy(false);
    }
  };

  return (
    <div style={{ display: "grid", gap: 10, marginTop: 16 }}>
      <label className="field">
        <span className="label small">{t("decide.note")}</span>
        <textarea className="textarea" style={{ minHeight: 70 }} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} placeholder={t("decide.note_ph")} />
      </label>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => decide("APPROVED")}>{t("decide.approve")}</button>
        <button className="btn btn-line btn-sm" disabled={busy} onClick={() => decide("REJECTED")}>{t("decide.reject")}</button>
      </div>
    </div>
  );
}
