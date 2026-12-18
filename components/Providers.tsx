"use client";
import { SessionProvider } from "next-auth/react";
import { I18nProvider } from "@/components/I18nProvider";
import { ToastProvider } from "@/components/ToastProvider";
import type { Locale } from "@/lib/i18n";

export default function Providers({ locale, messages, children }: { locale: Locale; messages: Record<string, string>; children: React.ReactNode }) {
  return (
    <SessionProvider refetchOnWindowFocus={false}>
      <I18nProvider locale={locale} messages={messages}>
        <ToastProvider>{children}</ToastProvider>
      </I18nProvider>
    </SessionProvider>
  );
}
