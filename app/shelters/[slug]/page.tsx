import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PetCard from "@/components/PetCard";
import WorldMap from "@/components/WorldMap";
import prisma from "@/lib/prisma";
import { getT } from "@/lib/i18n/server";
import { getViewer } from "@/lib/session";
import { savedPetIds, sheltersWithCounts } from "@/lib/queries";
import { petCardSelect } from "@/lib/pets";
import { countryName } from "@/lib/format";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = await prisma.shelter.findUnique({ where: { slug: (await params).slug } });
  return s ? { title: `${s.name}, ${s.city}`, description: s.about ?? undefined } : {};
}

export default async function ShelterPage({ params }: Props) {
  const { slug } = await params;
  const [{ t, locale }, viewer, shelter, all] = await Promise.all([
    getT(),
    getViewer(),
    prisma.shelter.findUnique({
      where: { slug },
      include: { pets: { where: { status: { in: ["AVAILABLE", "PENDING"] } }, orderBy: { createdAt: "desc" }, select: petCardSelect } },
    }),
    sheltersWithCounts(),
  ]);
  if (!shelter) notFound();
  const [saved, adopted] = await Promise.all([
    savedPetIds(viewer?.id),
    prisma.pet.count({ where: { locationId: shelter.id, status: "ADOPTED" } }),
  ]);

  return (
    <div className="wrap section-sm">
      <nav className="small muted" style={{ marginBottom: 20 }}><Link href="/shelters" className="link">{t("nav.shelters")}</Link> / {shelter.name}</nav>
      <div style={{ display: "grid", gap: 32, alignItems: "center" }} className="lg:grid-cols-[1fr_1fr]">
        <div>
          <p className="muted">{shelter.city}, {countryName(shelter.country, locale)}</p>
          <h1 className="h-lg" style={{ marginTop: 6 }}>{shelter.name}</h1>
          {shelter.about && <p className="lede" style={{ marginTop: 14 }}>{shelter.about}</p>}
          <div className="stat-row">
            <div><b>{shelter.pets.length}</b><span>{t("shelter.looking")}</span></div>
            <div><b>{adopted}</b><span>{t("shelter.rehomed")}</span></div>
          </div>
          <p className="tiny muted" style={{ marginTop: 20 }}>{t("shelter.sample")}</p>
        </div>
        <div style={{ background: "var(--mist)", borderRadius: 20, padding: 16 }}>
          <WorldMap title={`${shelter.name}, ${shelter.city}`} activeSlug={shelter.slug} pins={all.map((s) => ({ ...s, label: `${s.name}, ${s.city}` }))} />
        </div>
      </div>
      <h2 className="h-md" style={{ margin: "56px 0 24px" }}>{t("shelter.meet")}</h2>
      {shelter.pets.length ? (
        <div className="grid-pets four">
          {shelter.pets.map((p) => <PetCard key={p.id} pet={p} saved={saved.has(p.id)} t={t} locale={locale} />)}
        </div>
      ) : (
        <p className="empty">{t("shelter.none")}</p>
      )}
    </div>
  );
}
