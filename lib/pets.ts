import { z } from "zod";
import type { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { SYSTEM_NOTES } from "@/lib/adoptions";

export const SPECIES = ["Dog", "Cat", "Rabbit", "Bird", "Small pet"] as const;
export const AGE_GROUPS = { young: [0, 1], adult: [1, 7], senior: [7, 40] } as const;
export const SORTS = ["newest", "oldest", "youngest"] as const;

/** Query string for browsing. Anything unknown is ignored rather than causing an error. */
export const browseSchema = z.object({
  q: z.string().trim().max(60).optional().catch(undefined),
  species: z.enum(SPECIES).optional().catch(undefined),
  country: z.string().regex(/^[A-Z]{2}$/).optional().catch(undefined),
  shelter: z.string().max(60).optional().catch(undefined),
  age: z.enum(["young", "adult", "senior"]).optional().catch(undefined),
  kids: z.literal("1").optional().catch(undefined),
  pets: z.literal("1").optional().catch(undefined),
  status: z.enum(["AVAILABLE", "PENDING", "ADOPTED", "ALL"]).optional().catch(undefined),
  sort: z.enum(SORTS).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(500).optional().catch(undefined),
});

export type BrowseQuery = z.infer<typeof browseSchema>;

export function parseBrowse(params: URLSearchParams | Record<string, string | string[] | undefined>) {
  const obj: Record<string, string> = {};
  const entries = params instanceof URLSearchParams ? [...params.entries()] : Object.entries(params);
  for (const [k, v] of entries) {
    const value = Array.isArray(v) ? v[0] : v;
    if (value) obj[k] = value;
  }
  return browseSchema.parse(obj);
}

export function buildPetWhere(q: BrowseQuery): Prisma.PetWhereInput {
  const where: Prisma.PetWhereInput = {};
  if (q.status && q.status !== "ALL") where.status = q.status;
  else if (!q.status) where.status = { in: ["AVAILABLE", "PENDING"] };
  if (q.species) where.species = q.species;
  if (q.kids) where.goodWithKids = true;
  if (q.pets) where.goodWithPets = true;
  if (q.age) {
    const [min, max] = AGE_GROUPS[q.age];
    where.age = { gte: min, lt: max };
  }
  if (q.country || q.shelter) {
    where.location = { ...(q.country && { country: q.country }), ...(q.shelter && { slug: q.shelter }) };
  }
  if (q.q) {
    where.OR = [
      { name: { contains: q.q, mode: "insensitive" } },
      { breed: { contains: q.q, mode: "insensitive" } },
      { location: { city: { contains: q.q, mode: "insensitive" } } },
    ];
  }
  return where;
}

export function buildPetOrder(sort: BrowseQuery["sort"]): Prisma.PetOrderByWithRelationInput[] {
  if (sort === "oldest") return [{ createdAt: "asc" }];
  if (sort === "youngest") return [{ age: "asc" }, { createdAt: "desc" }];
  return [{ createdAt: "desc" }];
}

export const petCardSelect = {
  id: true,
  name: true,
  breed: true,
  species: true,
  age: true,
  gender: true,
  photoUrl: true,
  status: true,
  traits: true,
  goodWithKids: true,
  goodWithPets: true,
  createdAt: true,
  location: { select: { slug: true, name: true, city: true, country: true } },
} satisfies Prisma.PetSelect;

export type PetCardData = Prisma.PetGetPayload<{ select: typeof petCardSelect }>;

export async function browsePets(q: BrowseQuery, perPage = 12) {
  const where = buildPetWhere(q);
  const page = q.page ?? 1;
  const [total, pets] = await Promise.all([
    prisma.pet.count({ where }),
    prisma.pet.findMany({ where, orderBy: buildPetOrder(q.sort), skip: (page - 1) * perPage, take: perPage, select: petCardSelect }),
  ]);
  return { pets, total, page, totalPages: Math.max(1, Math.ceil(total / perPage)) };
}

const urlish = z.string().url().max(500).refine((u) => u.startsWith("https://"), "https only");

export const petInputSchema = z.object({
  name: z.string().trim().min(1).max(60),
  breed: z.string().trim().min(1).max(80),
  species: z.enum(SPECIES),
  age: z.number().min(0).max(40),
  weight: z.number().min(0).max(150).nullable().optional(),
  gender: z.enum(["Male", "Female", "Unknown"]),
  color: z.string().trim().max(60).nullable().optional(),
  photoUrl: urlish.nullable().optional(),
  photos: z.array(urlish).max(8).optional(),
  description: z.string().trim().max(3000).nullable().optional(),
  traits: z.array(z.string().trim().min(1).max(30)).max(8).optional(),
  vaccinated: z.boolean().default(false),
  neutered: z.boolean().default(false),
  houseTrained: z.boolean().default(false),
  goodWithKids: z.boolean().default(false),
  goodWithPets: z.boolean().default(false),
  featured: z.boolean().default(false),
  locationId: z.string().max(40).nullable().optional(),
});

export const petUpdateSchema = petInputSchema.partial().extend({
  status: z.enum(["AVAILABLE", "PENDING", "ADOPTED"]).optional(),
});

/**
 * Staff edit a pet. If an adopted pet is put back up for adoption (the adoption fell through),
 * the approved application is closed so the pet can be approved for someone else.
 */
export async function updatePet(id: string, data: z.infer<typeof petUpdateSchema>) {
  return prisma.$transaction(async (tx) => {
    const current = await tx.pet.findUnique({ where: { id }, select: { status: true } });
    if (!current) throw new AppError("pet_not_found", 404);
    if (data.status === "ADOPTED" && current.status !== "ADOPTED") {
      // Adoption is recorded by approving an application, so the history stays complete.
      throw new AppError("adopt_via_application", 409);
    }
    if (current.status === "ADOPTED" && data.status && data.status !== "ADOPTED") {
      await tx.adoptionRequest.updateMany({
        where: { petId: id, status: "APPROVED" },
        data: { status: "CANCELLED", reviewNote: SYSTEM_NOTES.fellThrough, decidedAt: new Date() },
      });
    }
    return tx.pet.update({ where: { id }, data, select: { id: true, status: true } });
  });
}
