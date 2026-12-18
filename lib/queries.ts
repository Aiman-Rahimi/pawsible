import "server-only";
import prisma from "@/lib/prisma";
import { petCardSelect } from "@/lib/pets";
import { getLeaderboard, publicName } from "@/lib/points";

export async function savedPetIds(userId: string | undefined) {
  if (!userId) return new Set<string>();
  const rows = await prisma.favorite.findMany({ where: { userId }, select: { petId: true } });
  return new Set(rows.map((r) => r.petId));
}

/** Real counts only. Nothing on the home page is a made-up number. */
export async function homeData() {
  const [deck, newest, waiting, available, adopted, shelters, bySpecies, adoptions, stories, thumbs] = await Promise.all([
    prisma.pet.findMany({ where: { featured: true, status: "AVAILABLE" }, orderBy: { createdAt: "desc" }, take: 8, select: petCardSelect }),
    prisma.pet.findMany({ where: { status: "AVAILABLE" }, orderBy: { createdAt: "desc" }, take: 8, select: petCardSelect }),
    prisma.pet.findMany({ where: { status: "AVAILABLE" }, orderBy: { createdAt: "asc" }, take: 8, select: petCardSelect }),
    prisma.pet.count({ where: { status: "AVAILABLE" } }),
    prisma.adoptionRequest.count({ where: { status: "APPROVED" } }),
    sheltersWithCounts(),
    prisma.pet.groupBy({ by: ["species"], where: { status: "AVAILABLE" }, _count: { _all: true } }),
    recentAdoptions(14),
    happyTails(6),
    shelterThumbs(),
  ]);
  const countries = new Set(shelters.map((s) => s.country)).size;
  const speciesPhotos = await speciesCovers(bySpecies.map((s) => s.species));
  return {
    deck,
    newest,
    waiting,
    available,
    adopted,
    shelters: shelters.map((s) => ({ ...s, thumbs: thumbs[s.id] ?? [] })),
    countries,
    adoptions,
    stories,
    species: bySpecies
      .map((s) => ({ species: s.species, count: s._count._all, photo: speciesPhotos[s.species] ?? null }))
      .sort((a, b) => b.count - a.count),
  };
}

/** Pets that went home most recently. Only the pet, the city and the date are public. */
export async function recentAdoptions(take: number) {
  const rows = await prisma.adoptionRequest.findMany({
    where: { status: "APPROVED", decidedAt: { not: null } },
    orderBy: { decidedAt: "desc" },
    take,
    select: { id: true, decidedAt: true, pet: { select: { id: true, name: true, photoUrl: true, location: { select: { city: true, country: true } } } } },
  });
  return rows.map((r) => ({ id: r.id, at: r.decidedAt!, pet: r.pet }));
}

/** Updates posted by adopters. The adopter is shown as first name and initial only. */
export async function happyTails(take: number, skip = 0) {
  const rows = await prisma.review.findMany({
    where: { comment: { not: null } },
    orderBy: { createdAt: "desc" },
    take,
    skip,
    select: {
      id: true, comment: true, createdAt: true,
      user: { select: { name: true } },
      pet: { select: { id: true, name: true, species: true, photoUrl: true, location: { select: { city: true, country: true } } } },
    },
  });
  return rows.map(({ user, ...r }) => ({ ...r, by: publicName(user.name) }));
}

async function speciesCovers(species: string[]) {
  const rows = await Promise.all(
    species.map((sp) => prisma.pet.findFirst({ where: { species: sp, status: "AVAILABLE", photoUrl: { not: null } }, orderBy: { createdAt: "asc" }, select: { species: true, photoUrl: true } })),
  );
  return Object.fromEntries(rows.filter(Boolean).map((r) => [r!.species, r!.photoUrl]));
}

/** Up to three available pets per shelter, for the map preview. */
async function shelterThumbs() {
  const rows = await prisma.pet.findMany({
    where: { status: "AVAILABLE", locationId: { not: null }, photoUrl: { not: null } },
    orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
    select: { id: true, name: true, photoUrl: true, locationId: true },
  });
  const out: Record<string, { id: string; name: string; photoUrl: string }[]> = {};
  for (const r of rows) {
    const list = (out[r.locationId!] ??= []);
    if (list.length < 3) list.push({ id: r.id, name: r.name, photoUrl: r.photoUrl! });
  }
  return out;
}

export async function communityData() {
  const [stories, adoptions, helpers, adopted, families, storyCount, shelters] = await Promise.all([
    happyTails(30),
    recentAdoptions(14),
    getLeaderboard(8),
    prisma.adoptionRequest.count({ where: { status: "APPROVED" } }),
    prisma.adoptionRequest.findMany({ where: { status: "APPROVED" }, distinct: ["userId"], select: { userId: true } }).then((r) => r.length),
    prisma.review.count({ where: { comment: { not: null } } }),
    sheltersWithCounts(),
  ]);
  return { stories, adoptions, helpers, adopted, families, storyCount, shelters };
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

/** Every species with a cover photo and the number available now. */
export async function speciesOverview() {
  const groups = await prisma.pet.groupBy({ by: ["species"], where: { status: "AVAILABLE" }, _count: { _all: true } });
  const photos = await speciesCovers(groups.map((g) => g.species));
  return groups.map((g) => ({ key: g.species, count: g._count._all, photoUrl: (photos[g.species] as string | null) ?? null }));
}
