"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { useI18n } from "@/components/I18nProvider";
import { api } from "@/lib/client";
import { safeNext } from "@/lib/safe-next";

export default function RegisterForm() {
  const { t } = useI18n();
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div>
      <h1 className="h-lg">{t("auth.register_title")}</h1>
      <p className="muted" style={{ marginTop: 8 }}>
        {t("auth.have_account")} <Link href={`/auth/login${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`} className="link">{t("nav.sign_in")}</Link>
      </p>
      <form
        className="stack"
        style={{ marginTop: 28 }}
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          try {
            await api("/api/auth/register", t, { method: "POST", json: form });
            const res = await signIn("credentials", { email: form.email, password: form.password, redirect: false });
            if (res?.error) throw new Error(t("auth.error.CredentialsSignin"));
            router.replace(next);
            router.refresh();
          } catch (err) {
            setError((err as Error).message);
            setBusy(false);
          }
        }}
      >
        <label className="field"><span className="label">{t("auth.name")}</span><input className="input" autoComplete="name" value={form.name} onChange={set("name")} minLength={2} maxLength={60} required /></label>
        <label className="field"><span className="label">{t("auth.email")}</span><input className="input" type="email" autoComplete="email" value={form.email} onChange={set("email")} required /></label>
        <label className="field">
          <span className="label">{t("auth.password")}</span>
          <input className="input" type="password" autoComplete="new-password" value={form.password} onChange={set("password")} minLength={8} maxLength={100} required aria-describedby="pw-hint" />
          <span id="pw-hint" className="hint">{t("auth.password_hint")}</span>
        </label>
        {error && <p className="notice err" role="alert">{error}</p>}
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? t("common.sending") : t("auth.create")}</button>
        <p className="tiny muted">{t("auth.register_note")}</p>
      </form>
    </div>
  );
}
