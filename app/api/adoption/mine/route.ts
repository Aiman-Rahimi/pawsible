import prisma from "@/lib/prisma";
import { ok, handle, requireAuth } from "@/lib/api";

export async function GET() {
  return handle(async () => {
    const { user, response } = await requireAuth();
    if (response) return response;
    const requests = await prisma.adoptionRequest.findMany({
      where: { userId: user.id },
      include: { pet: { select: { id: true, name: true, breed: true, photoUrl: true, status: true } } },
      orderBy: { requestDate: "desc" },
    });
    return ok({ requests });
  });
}
