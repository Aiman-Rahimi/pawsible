import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import PetCard from "@/components/PetCard";
import prisma from "@/lib/prisma";
import { getT } from "@/lib/i18n/server";
import { getViewer } from "@/lib/session";
import { petCardSelect } from "@/lib/pets";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t("nav.saved") };
}

export default async function Saved() {
  const viewer = await getViewer();
  if (!viewer) redirect("/auth/login?next=/favorites");
  const [{ t, locale }, rows] = await Promise.all([
    getT(),
    prisma.favorite.findMany({ where: { userId: viewer.id }, orderBy: { createdAt: "desc" }, select: { pet: { select: petCardSelect } } }),
  ]);
  return (
    <div className="wrap section-sm">
      <h1 className="h-lg">{t("saved.title")}</h1>
      <p className="muted" style={{ marginTop: 6, marginBottom: 32 }}>{t("saved.sub", { n: rows.length })}</p>
      {rows.length ? (
        <div className="grid-pets four">
          {rows.map(({ pet }) => <PetCard key={pet.id} pet={pet} saved t={t} locale={locale} />)}
        </div>
      ) : (
        <div className="empty">
          <h2 className="h-sm">{t("saved.empty_title")}</h2>
          <p className="muted" style={{ marginTop: 6 }}>{t("saved.empty_body")}</p>
          <Link href="/pets" className="btn btn-primary" style={{ marginTop: 16 }}>{t("mine.browse")}</Link>
        </div>
      )}
    </div>
  );
}
