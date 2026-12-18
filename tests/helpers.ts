import prisma from "@/lib/prisma";

export async function resetDb() {
  const tables = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  await prisma.$executeRawUnsafe(`TRUNCATE ${tables.map((t) => `"${t.tablename}"`).join(", ")} CASCADE`);
}

let n = 0;
export async function makeUser(role: "ADMIN" | "MODERATOR" | "ADOPTER" = "ADOPTER", name = "Test Person") {
  n++;
  return prisma.user.create({ data: { name, email: `user${n}-${Date.now()}@test.local`, passwordHash: "x", role } });
}

export async function makePet(shelterId: string, data: Partial<{ name: string; status: "AVAILABLE" | "PENDING" | "ADOPTED" }> = {}) {
  return prisma.pet.create({ data: { name: data.name ?? "Mango", breed: "Pug", species: "Dog", age: 3, shelterId, status: data.status ?? "AVAILABLE" } });
}

export const application = (petId: string, extra: Record<string, unknown> = {}) => ({
  petId,
  homeType: "House" as const,
  message: "We have a quiet home with a garden and lots of time.",
  ...extra,
});
