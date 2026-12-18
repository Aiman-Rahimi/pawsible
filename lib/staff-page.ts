import "server-only";
import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { getViewer, isStaff } from "@/lib/session";
import { countryName } from "@/lib/format";
import type { Locale } from "@/lib/i18n";

export async function requireStaffPage(next: string) {
  const viewer = await getViewer();
  if (!viewer) redirect(`/auth/login?next=${next}`);
  if (!isStaff(viewer)) redirect("/");
  return viewer;
}

export async function shelterOptions(locale: Locale) {
  const rows = await prisma.shelter.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, city: true, country: true } });
  return rows.map((s) => ({ id: s.id, label: `${s.name} (${s.city}, ${countryName(s.country, locale)})` }));
}
