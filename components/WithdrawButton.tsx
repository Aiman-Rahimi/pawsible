"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/I18nProvider";
import { useToast } from "@/components/ToastProvider";
import { api } from "@/lib/client";

export default function WithdrawButton({ id, petName }: { id: string; petName: string }) {
  const { t } = useI18n();
  const toast = useToast();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      className="btn btn-danger btn-sm"
      disabled={busy}
      onClick={async () => {
        if (!confirm(t("mine.withdraw_confirm", { name: petName }))) return;
        setBusy(true);
        try {
          await api(`/api/adoption/${id}`, t, { method: "DELETE" });
          toast(t("mine.withdrawn"));
          router.refresh();
        } catch (e) {
          toast((e as Error).message, true);
          setBusy(false);
        }
      }}
    >
      {t("mine.withdraw")}
    </button>
  );
}
