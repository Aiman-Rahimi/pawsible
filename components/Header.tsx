"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { Heart, LayoutDashboard, LogOut, Menu, User, X, FileText, Trophy } from "lucide-react";
import Logo from "@/components/Logo";
import LanguageSwitch from "@/components/LanguageSwitch";
import NotificationBell from "@/components/NotificationBell";
import { useI18n } from "@/components/I18nProvider";

type Viewer = { name: string; role: string } | null;

export default function Header({ viewer }: { viewer: Viewer }) {
  const { t } = useI18n();
  const path = usePathname();
  const [mobile, setMobile] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const staff = viewer?.role === "ADMIN" || viewer?.role === "MODERATOR";

  useEffect(() => {
    setMobile(false);
    setMenu(false);
  }, [path]);

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !menuRef.current?.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [menu]);

  // Once a day, tell the server we visited. The server decides whether that earns points.
  useEffect(() => {
    if (!viewer) return;
    const today = new Date().toISOString().slice(0, 10);
    if (localStorage.getItem("pawsible_visit") === today) return;
    localStorage.setItem("pawsible_visit", today);
    fetch("/api/rewards/visit", { method: "POST" }).catch(() => {});
  }, [viewer]);

  const links = [
    { href: "/pets", label: t("nav.adopt") },
    { href: "/match", label: t("nav.match") },
    { href: "/shelters", label: t("nav.shelters") },
    { href: "/guide", label: t("nav.guide") },
    { href: "/community", label: t("nav.community") },
    ...(staff ? [{ href: "/dashboard", label: t("nav.dashboard") }] : []),
  ];
  const current = (href: string) => (path === href || path.startsWith(`${href}/`) ? "page" : undefined);

  return (
    <header className="header">
      <div className="wrap">
        <div className="header-row">
          <Link href="/" className="logo" aria-label={t("nav.home")}>
            <Logo />
          </Link>
          <nav className="nav" aria-label={t("nav.main")}>
            {links.map((l) => (
              <Link key={l.href} href={l.href} aria-current={current(l.href)}>{l.label}</Link>
            ))}
          </nav>
          <div className="header-end">
            <LanguageSwitch />
            {viewer ? (
              <>
                <Link href="/favorites" className="icon-btn hide-sm" aria-label={t("nav.saved")} title={t("nav.saved")}>
                  <Heart size={20} />
                </Link>
                <NotificationBell />
                <div ref={menuRef} style={{ position: "relative" }}>
                  <button className="icon-btn" aria-expanded={menu} aria-haspopup="menu" aria-label={t("nav.account")} onClick={() => setMenu((m) => !m)}>
                    <span className="avatar" style={{ width: 34, height: 34, fontSize: 14 }} aria-hidden>{viewer.name[0]?.toUpperCase()}</span>
                  </button>
                  {menu && (
                    <div className="menu" role="menu">
                      <p style={{ padding: "8px 12px 4px" }}><b>{viewer.name}</b></p>
                      <hr />
                      <Link role="menuitem" href="/profile"><User size={18} />{t("nav.profile")}</Link>
                      {!staff && <Link role="menuitem" href="/adoption/mine"><FileText size={18} />{t("nav.my_applications")}</Link>}
                      <Link role="menuitem" href="/favorites"><Heart size={18} />{t("nav.saved")}</Link>
                      <Link role="menuitem" href="/rewards"><Trophy size={18} />{t("nav.rewards")}</Link>
                      {staff && <Link role="menuitem" href="/dashboard"><LayoutDashboard size={18} />{t("nav.dashboard")}</Link>}
                      <hr />
                      <button role="menuitem" className="item" onClick={() => signOut({ callbackUrl: "/" })}><LogOut size={18} />{t("nav.sign_out")}</button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link href="/auth/login" className="btn btn-ghost btn-sm hide-sm">{t("nav.sign_in")}</Link>
                <Link href="/auth/register" className="btn btn-primary btn-sm hide-sm">{t("nav.join")}</Link>
              </>
            )}
            <button className="icon-btn show-sm" aria-expanded={mobile} aria-controls="mobile-nav" aria-label={t("nav.menu")} onClick={() => setMobile((m) => !m)}>
              {mobile ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
        {mobile && (
          <nav id="mobile-nav" className="mobile-nav show-sm" aria-label={t("nav.main")}>
            {links.map((l) => (
              <Link key={l.href} href={l.href} aria-current={current(l.href)}>{l.label}</Link>
            ))}
            {viewer ? (
              <>
                <Link href="/favorites">{t("nav.saved")}</Link>
                {!staff && <Link href="/adoption/mine">{t("nav.my_applications")}</Link>}
                <Link href="/rewards">{t("nav.rewards")}</Link>
              </>
            ) : (
              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                <Link href="/auth/login" className="btn btn-line" style={{ flex: 1 }}>{t("nav.sign_in")}</Link>
                <Link href="/auth/register" className="btn btn-primary" style={{ flex: 1 }}>{t("nav.join")}</Link>
              </div>
            )}
          </nav>
        )}
      </div>
    </header>
  );
}
