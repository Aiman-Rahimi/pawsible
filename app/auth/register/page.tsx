import type { Metadata } from "next";
import { Suspense } from "react";
import AuthArt from "@/components/AuthArt";
import RegisterForm from "@/components/RegisterForm";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t("nav.join") };
}

export default async function Register() {
  const { t } = await getT();
  return (
    <div className="auth">
      <div className="auth-form"><div><Suspense><RegisterForm /></Suspense></div></div>
      <AuthArt src="https://images.unsplash.com/photo-1596854407944-bf87f6fdd49e?w=1400&q=80&auto=format&fit=crop" caption={t("auth.art_register")} />
    </div>
  );
}
