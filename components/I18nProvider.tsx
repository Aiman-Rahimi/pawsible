"use client";
import { createContext, useContext, useMemo } from "react";
import { fill } from "@/lib/i18n/core";
import type { Locale, T } from "@/lib/i18n";

type Ctx = { locale: Locale; t: T };
const I18n = createContext<Ctx | null>(null);

export function I18nProvider({ locale, messages, children }: { locale: Locale; messages: Record<string, string>; children: React.ReactNode }) {
  const value = useMemo<Ctx>(() => ({ locale, t: (key, vars) => fill(messages[key] ?? key, vars) }), [locale, messages]);
  return <I18n.Provider value={value}>{children}</I18n.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18n);
  if (!ctx) throw new Error("useI18n outside I18nProvider");
  return ctx;
}
