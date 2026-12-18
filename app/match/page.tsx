import type { Metadata } from "next";
import Matcher from "@/components/Matcher";
import prisma from "@/lib/prisma";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t("match.title") };
}

export default async function MatchPage() {
  const [{ t }, pets] = await Promise.all([
    getT(),
    prisma.pet.findMany({
      where: { status: "AVAILABLE" },
      take: 200,
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, breed: true, species: true, age: true, weight: true, traits: true, goodWithKids: true, goodWithPets: true, houseTrained: true, photoUrl: true, location: { select: { city: true } } },
    }),
  ]);
  const species = [...new Set(pets.map((p) => p.species))];
  return (
    <div className="wrap section-sm">
      <h1 className="h-lg">{t("match.title")}</h1>
      <p className="lede" style={{ marginTop: 10, marginBottom: 40 }}>{t("match.lede")}</p>
      <Matcher species={species} pets={pets.map(({ location, ...p }) => ({ ...p, city: location?.city ?? null }))} />
    </div>
  );
}
