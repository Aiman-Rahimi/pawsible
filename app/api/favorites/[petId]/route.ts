import prisma from "@/lib/prisma";
import { ok, err, handle, requireAuth } from "@/lib/api";
import { awardPoints } from "@/lib/points";
import { isUniqueViolation } from "@/lib/errors";

type Ctx = { params: Promise<{ petId: string }> };

export async function POST(_: Request, { params }: Ctx) {
  return handle(async () => {
    const { user, response } = await requireAuth();
    if (response) return response;
    const { petId } = await params;
    const pet = await prisma.pet.findUnique({ where: { id: petId }, select: { id: true } });
    if (!pet) return err("pet_not_found", 404);
    try {
      await prisma.favorite.create({ data: { userId: user.id, petId } });
    } catch (e) {
      if (!isUniqueViolation(e)) throw e;
      return ok({ favorited: true });
    }
    await awardPoints(user.id, "PET_FAVORITED", { petId });
    return ok({ favorited: true });
  });
}

export async function DELETE(_: Request, { params }: Ctx) {
  return handle(async () => {
    const { user, response } = await requireAuth();
    if (response) return response;
    const { petId } = await params;
    await prisma.favorite.deleteMany({ where: { userId: user.id, petId } });
    return ok({ favorited: false });
  });
}
