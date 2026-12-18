import { z } from "zod";
import prisma from "@/lib/prisma";
import { ok, err, handle, readBody, requireAuth } from "@/lib/api";
import { awardPoints, publicName } from "@/lib/points";
import { isUniqueViolation } from "@/lib/errors";

// "Updates from home": short notes from the family who adopted the pet.
const updateSchema = z.object({ comment: z.string().trim().min(10).max(1500) });

type Ctx = { params: Promise<{ petId: string }> };

export async function GET(_: Request, { params }: Ctx) {
  return handle(async () => {
    const { petId } = await params;
    const reviews = await prisma.review.findMany({
      where: { petId },
      select: { id: true, comment: true, createdAt: true, user: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    });
    return ok({ reviews: reviews.map((r) => ({ ...r, user: { name: publicName(r.user.name) } })) });
  });
}

export async function POST(req: Request, { params }: Ctx) {
  return handle(async () => {
    const { user, response } = await requireAuth();
    if (response) return response;
    const { petId } = await params;
    const { comment } = await readBody(req, updateSchema);
    const adopted = await prisma.adoptionRequest.findFirst({ where: { userId: user.id, petId, status: "APPROVED" } });
    if (!adopted) return err("only_adopter", 403);
    try {
      const review = await prisma.review.create({ data: { userId: user.id, petId, comment }, select: { id: true } });
      await awardPoints(user.id, "REVIEW_LEFT", { petId });
      return ok({ review }, 201);
    } catch (e) {
      if (isUniqueViolation(e)) return err("already_posted", 409);
      throw e;
    }
  });
}
