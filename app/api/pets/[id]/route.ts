import prisma from "@/lib/prisma";
import { ok, err, handle, readBody, requireRole } from "@/lib/api";
import { petUpdateSchema, updatePet } from "@/lib/pets";
import { isDemo } from "@/lib/demo";

type Ctx = { params: Promise<{ id: string }> };

// Public. Applications are not included: who applied for a pet is private.
export async function GET(_: Request, { params }: Ctx) {
  return handle(async () => {
    const { id } = await params;
    const pet = await prisma.pet.findUnique({
      where: { id },
      include: { location: true, _count: { select: { favorites: true } } },
    });
    if (!pet) return err("pet_not_found", 404);
    return ok({ pet });
  });
}

export async function PATCH(req: Request, { params }: Ctx) {
  return handle(async () => {
    const { response } = await requireRole(["ADMIN", "MODERATOR"]);
    if (response) return response;
    if (isDemo()) return err("demo_read_only", 403);
    const { id } = await params;
    const pet = await updatePet(id, await readBody(req, petUpdateSchema));
    return ok({ pet });
  });
}

export async function DELETE(_: Request, { params }: Ctx) {
  return handle(async () => {
    const { response } = await requireRole(["ADMIN"]);
    if (response) return response;
    if (isDemo()) return err("demo_read_only", 403);
    const { id } = await params;
    const { count } = await prisma.pet.deleteMany({ where: { id } });
    if (!count) return err("pet_not_found", 404);
    return ok({ deleted: true });
  });
}
