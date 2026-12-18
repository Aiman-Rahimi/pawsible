"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Heart } from "lucide-react";
import { useI18n } from "@/components/I18nProvider";
import { useToast } from "@/components/ToastProvider";

export default function HeartButton({ petId, petName, saved: initial, className = "heart" }: { petId: string; petName: string; saved: boolean; className?: string }) {
  const { t } = useI18n();
  const toast = useToast();
  const router = useRouter();
  const { status } = useSession();
  const [saved, setSaved] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [pop, setPop] = useState(0);

  const toggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (status !== "authenticated") {
      router.push(`/auth/login?next=${encodeURIComponent(location.pathname + location.search)}`);
      return;
    }
    if (busy) return;
    setBusy(true);
    const next = !saved;
    setSaved(next);
    if (next) setPop((p) => p + 1);
    const res = await fetch(`/api/favorites/${petId}`, { method: next ? "POST" : "DELETE" }).catch(() => null);
    setBusy(false);
    if (!res?.ok) {
      setSaved(!next);
      toast(t("error.server_error"), true);
      return;
    }
    toast(t(next ? "saved.added" : "saved.removed", { name: petName }));
    router.refresh();
  };

  return (
    <button type="button" className={className} aria-pressed={saved} aria-label={t(saved ? "saved.unsave" : "saved.save", { name: petName })} onClick={toggle}>
      <span key={pop} className={pop ? "heart-ico pop" : "heart-ico"}><Heart size={20} /></span>
      {pop > 0 && <span key={`b${pop}`} className="heart-burst" aria-hidden />}
    </button>
  );
}
