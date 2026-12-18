import "server-only";
import prisma from "@/lib/prisma";
import { petCardSelect } from "@/lib/pets";

export async function savedPetIds(userId: string | undefined) {
  if (!userId) return new Set<string>();
  const rows = await prisma.favorite.findMany({ where: { userId }, select: { petId: true } });
  return new Set(rows.map((r) => r.petId));
}

/** Real counts only. Nothing on the home page is a made-up number. */
export async function homeData() {
  const [featured, newest, available, adopted, shelters, bySpecies] = await Promise.all([
    prisma.pet.findMany({ where: { featured: true, status: "AVAILABLE" }, orderBy: { createdAt: "desc" }, take: 6, select: petCardSelect }),
    prisma.pet.findMany({ where: { status: "AVAILABLE" }, orderBy: { createdAt: "desc" }, take: 8, select: petCardSelect }),
    prisma.pet.count({ where: { status: "AVAILABLE" } }),
    prisma.adoptionRequest.count({ where: { status: "APPROVED" } }),
    sheltersWithCounts(),
    prisma.pet.groupBy({ by: ["species"], where: { status: "AVAILABLE" }, _count: { _all: true } }),
  ]);
  const countries = new Set(shelters.map((s) => s.country)).size;
  return {
    featured,
    newest,
    available,
    adopted,
    shelters,
    countries,
    species: bySpecies.map((s) => ({ species: s.species, count: s._count._all })).sort((a, b) => b.count - a.count),
  };
}

export async function sheltersWithCounts() {
  const rows = await prisma.shelter.findMany({
    orderBy: [{ country: "asc" }, { name: "asc" }],
    select: {
      id: true, slug: true, name: true, city: true, country: true, lat: true, lng: true, about: true,
      _count: { select: { pets: { where: { status: "AVAILABLE" } } } },
    },
  });
  return rows.map(({ _count, ...s }) => ({ ...s, available: _count.pets }));
}

export async function countriesWithPets() {
  const rows = await prisma.shelter.findMany({ where: { pets: { some: {} } }, select: { country: true }, distinct: ["country"] });
  return rows.map((r) => r.country);
}
