import Link from "next/link";
import type { T } from "@/lib/i18n";

export default function DashTabs({ t, current, pending }: { t: T; current: "overview" | "applications"; pending: number }) {
  return (
    <nav className="tabs" aria-label={t("dash.sections")} style={{ marginBottom: 28 }}>
      <Link href="/dashboard" aria-current={current === "overview" ? "page" : undefined}>{t("dash.overview")}</Link>
      <Link href="/dashboard/applications" aria-current={current === "applications" ? "page" : undefined}>{t("dash.applications")} ({pending})</Link>
      <Link href="/pets/new">{t("dash.add_pet")}</Link>
    </nav>
  );
}
