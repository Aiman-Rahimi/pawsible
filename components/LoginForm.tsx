"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { useI18n } from "@/components/I18nProvider";
import { safeNext } from "@/lib/safe-next";

const DEMO = [
  { key: "adopter", email: "alice@example.com", password: "user123" },
  { key: "staff", email: "admin@pawsible.com", password: "admin123" },
];

export default function LoginForm({ showDemo }: { showDemo: boolean }) {
  const { t } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(params.get("error") ? t("auth.error.CredentialsSignin") : "");
  const [busy, setBusy] = useState(false);

  const login = async (e: string, p: string) => {
    setBusy(true);
    setError("");
    const res = await signIn("credentials", { email: e, password: p, redirect: false });
    if (!res || res.error) {
      setError(t(res?.error === "RateLimited" ? "auth.error.RateLimited" : "auth.error.CredentialsSignin"));
      setBusy(false);
      return;
    }
    router.replace(next);
    router.refresh();
  };

  return (
    <div>
      <h1 className="h-lg">{t("auth.login_title")}</h1>
      <p className="muted" style={{ marginTop: 8 }}>
        {t("auth.no_account")} <Link href={`/auth/register${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`} className="link">{t("nav.join")}</Link>
      </p>
      <form className="stack" style={{ marginTop: 28 }} onSubmit={(e) => { e.preventDefault(); login(email, password); }}>
        <label className="field"><span className="label">{t("auth.email")}</span><input className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <label className="field"><span className="label">{t("auth.password")}</span><input className="input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        {error && <p className="notice err" role="alert">{error}</p>}
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? t("auth.signing_in") : t("nav.sign_in")}</button>
      </form>
      {showDemo && (
        <div className="panel-mist" style={{ marginTop: 28 }}>
          <b>{t("auth.demo_title")}</b>
          <p className="small muted" style={{ marginTop: 4 }}>{t("auth.demo_body")}</p>
          <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
            {DEMO.map((d) => (
              <button key={d.key} type="button" className="btn btn-line btn-sm" disabled={busy} onClick={() => login(d.email, d.password)}>
                {t(`auth.demo.${d.key}`)}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
