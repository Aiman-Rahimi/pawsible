"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { useI18n } from "@/components/I18nProvider";
import { timeAgo } from "@/lib/format";

type N = { id: string; kind: string | null; vars: Record<string, string> | null; title: string; message: string; read: boolean; link: string | null; createdAt: string };

export default function NotificationBell() {
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<N[]>([]);
  const [unread, setUnread] = useState(0);
  const box = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/notifications");
    if (!res.ok) return;
    const { data } = await res.json();
    setItems(data.notifications);
    setUnread(data.unreadCount);
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, 60_000);
    return () => clearInterval(id);
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const text = (n: N, part: "title" | "body") => {
    if (!n.kind) return part === "title" ? n.title : n.message;
    const vars = { ...(n.vars ?? {}), tier: n.vars?.tier ? t(`tier.${n.vars.tier}`) : "" };
    let s = t(`notif.${n.kind}.${part}`, vars);
    if (part === "body" && n.vars?.note) s += ` ${t("notif.note", { note: n.vars.note })}`;
    return s;
  };

  const markAll = async () => {
    await fetch("/api/notifications/all", { method: "PATCH" });
    setItems((xs) => xs.map((x) => ({ ...x, read: true })));
    setUnread(0);
  };

  return (
    <div ref={box} style={{ position: "relative" }}>
      <button className="icon-btn" aria-expanded={open} aria-label={unread ? t("notif.label_unread", { n: unread }) : t("notif.label")} onClick={() => setOpen((o) => !o)}>
        <Bell size={20} />
        {unread > 0 && <span className="badge-dot" aria-hidden>{unread > 9 ? "9+" : unread}</span>}
      </button>
      {open && (
        <div className="menu" style={{ width: "min(92vw, 380px)", padding: 0 }}>
          <div className="row-between" style={{ padding: "14px 16px", borderBottom: "1px solid var(--line)", alignItems: "center" }}>
            <b>{t("notif.heading")}</b>
            {unread > 0 && <button className="btn btn-ghost btn-sm" onClick={markAll}>{t("notif.mark_all")}</button>}
          </div>
          <div style={{ maxHeight: 420, overflowY: "auto" }}>
            {items.length === 0 && <p className="muted small" style={{ padding: 16 }}>{t("notif.empty")}</p>}
            {items.map((n) => (
              <Link
                key={n.id}
                href={n.link ?? "#"}
                onClick={() => {
                  setOpen(false);
                  if (!n.read) fetch(`/api/notifications/${n.id}`, { method: "PATCH" }).then(load);
                }}
                style={{ display: "block", padding: "12px 16px", borderBottom: "1px solid var(--line)", textDecoration: "none", background: n.read ? "#fff" : "#fff8f1" }}
              >
                <b style={{ fontSize: 15 }}>{text(n, "title")}</b>
                <p className="small muted" style={{ marginTop: 2 }}>{text(n, "body")}</p>
                <p className="tiny muted" style={{ marginTop: 4 }}>{timeAgo(n.createdAt, locale)}</p>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
