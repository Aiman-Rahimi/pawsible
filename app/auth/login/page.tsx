import type { Metadata } from "next";
import { Suspense } from "react";
import AuthArt from "@/components/AuthArt";
import LoginForm from "@/components/LoginForm";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t("nav.sign_in") };
}

export default async function Login() {
  const { t } = await getT();
  return (
    <div className="auth">
      <div className="auth-form"><div><Suspense><LoginForm showDemo={process.env.DEMO_MODE === "true" || process.env.NODE_ENV !== "production"} /></Suspense></div></div>
      <AuthArt src="https://images.unsplash.com/photo-1517849845537-4d257902454a?w=1400&q=80&auto=format&fit=crop" caption={t("auth.art_login")} />
    </div>
  );
}
