import prisma from "@/lib/prisma";
import { ok, handle, requireRole } from "@/lib/api";
import { processPointsQueue } from "@/lib/points";

export async function GET() {
  return handle(async () => {
    const { response } = await requireRole(["ADMIN"]);
    if (response) return response;
    const queue = await prisma.pointsQueue.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
    return ok({ queue });
  });
}

export async function POST() {
  return handle(async () => {
    const { response } = await requireRole(["ADMIN"]);
    if (response) return response;
    return ok({ results: await processPointsQueue() });
  });
}
