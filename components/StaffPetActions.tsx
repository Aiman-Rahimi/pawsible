"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/components/I18nProvider";
import { useToast } from "@/components/ToastProvider";
import { api } from "@/lib/client";

export default function StaffPetActions({ petId, canDelete, status }: { petId: string; canDelete: boolean; status: string }) {
  const { t } = useI18n();
  const toast = useToast();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<unknown>, done: string, after?: () => void) => {
    setBusy(true);
    try {
      await fn();
      toast(done);
      after ? after() : router.refresh();
    } catch (e) {
      toast((e as Error).message, true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="panel-mist" style={{ display: "grid", gap: 10 }}>
      <b>{t("staff.tools")}</b>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        <Link href={`/pets/${petId}/edit`} className="btn btn-line btn-sm">{t("staff.edit")}</Link>
        <Link href={`/dashboard?pet=${petId}`} className="btn btn-line btn-sm">{t("staff.applications")}</Link>
        {status === "AVAILABLE" && (
          <button className="btn btn-line btn-sm" disabled={busy} onClick={() => run(() => api(`/api/pets/${petId}`, t, { method: "PATCH", json: { status: "PENDING" } }), t("staff.held"))}>{t("staff.hold")}</button>
        )}
        {status !== "AVAILABLE" && (
          <button className="btn btn-line btn-sm" disabled={busy} onClick={() => {
            if (status === "ADOPTED" && !confirm(t("staff.reopen_confirm"))) return;
            run(() => api(`/api/pets/${petId}`, t, { method: "PATCH", json: { status: "AVAILABLE" } }), t("staff.reopened"));
          }}>{t("staff.reopen")}</button>
        )}
        {canDelete && (
          <button className="btn btn-danger btn-sm" disabled={busy} onClick={() => {
            if (!confirm(t("staff.delete_confirm"))) return;
            run(() => api(`/api/pets/${petId}`, t, { method: "DELETE" }), t("staff.deleted"), () => router.push("/pets"));
          }}>{t("staff.delete")}</button>
        )}
      </div>
    </div>
  );
}
