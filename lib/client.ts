"use client";
import type { T } from "@/lib/i18n";

/** fetch wrapper for our JSON API. Throws the translated error so callers can show it. */
export async function api<R = unknown>(url: string, t: T, init?: RequestInit & { json?: unknown }): Promise<R> {
  const res = await fetch(url, {
    ...init,
    headers: init?.json !== undefined ? { "Content-Type": "application/json", ...init?.headers } : init?.headers,
    body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body,
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const code = body.error ?? "server_error";
    const text = t(`error.${code}`);
    throw new Error(text === `error.${code}` ? t("error.server_error") : text);
  }
  return body.data as R;
}
