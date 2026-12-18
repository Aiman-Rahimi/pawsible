import prisma from "@/lib/prisma";
import { ok, handle, requireAuth } from "@/lib/api";

export async function GET() {
  return handle(async () => {
    const { user, response } = await requireAuth();
    if (response) return response;
    const [notifications, unreadCount] = await Promise.all([
      prisma.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 30 }),
      prisma.notification.count({ where: { userId: user.id, read: false } }),
    ]);
    return ok({ notifications, unreadCount });
  });
}
