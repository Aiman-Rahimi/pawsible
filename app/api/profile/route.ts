import { z } from "zod";
import prisma from "@/lib/prisma";
import { ok, handle, readBody, requireAuth } from "@/lib/api";

const profileSchema = z.object({
  name: z.string().trim().min(2).max(60),
  bio: z.string().trim().max(300).optional(),
});

export async function PATCH(req: Request) {
  return handle(async () => {
    const { user, response } = await requireAuth();
    if (response) return response;
    const data = await readBody(req, profileSchema);
    await prisma.user.update({ where: { id: user.id }, data: { name: data.name, bio: data.bio || null } });
    return ok({ saved: true });
  });
}
