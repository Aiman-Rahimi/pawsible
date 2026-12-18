import prisma from "@/lib/prisma";
import { ok, err, handle, requireAuth } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

// Mark one notification, or "all", as read.
export async function PATCH(_: Request, { params }: Ctx) {
  return handle(async () => {
    const { user, response } = await requireAuth();
    if (response) return response;
    const { id } = await params;
    const where = id === "all" ? { userId: user.id, read: false } : { id, userId: user.id };
    const { count } = await prisma.notification.updateMany({ where, data: { read: true } });
    if (id !== "all" && !count) return err("not_found", 404);
    return ok({ updated: count });
  });
}
