import prisma from "@/lib/prisma";
import { ok, err, handle, readBody, requireRole } from "@/lib/api";
import { browsePets, parseBrowse, petInputSchema } from "@/lib/pets";
import { isDemo } from "@/lib/demo";

// Public, paginated and filterable. Unknown filters are ignored.
export async function GET(req: Request) {
  return handle(async () => ok(await browsePets(parseBrowse(new URL(req.url).searchParams))));
}

export async function POST(req: Request) {
  return handle(async () => {
    const { user, response } = await requireRole(["ADMIN", "MODERATOR"]);
    if (response) return response;
    if (isDemo()) return err("demo_read_only", 403);
    const input = await readBody(req, petInputSchema);
    const pet = await prisma.pet.create({ data: { ...input, shelterId: user.id }, select: { id: true } });
    return ok({ pet }, 201);
  });
}
