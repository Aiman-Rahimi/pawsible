import prisma from "@/lib/prisma";
import { ok, handle, requireAuth } from "@/lib/api";
import { petCardSelect } from "@/lib/pets";

export async function GET() {
  return handle(async () => {
    const { user, response } = await requireAuth();
    if (response) return response;
    const favorites = await prisma.favorite.findMany({
      where: { userId: user.id },
      select: { petId: true, pet: { select: petCardSelect } },
      orderBy: { createdAt: "desc" },
    });
    return ok({ favorites });
  });
}
