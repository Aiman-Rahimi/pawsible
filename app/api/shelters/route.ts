import prisma from "@/lib/prisma";
import { ok, handle } from "@/lib/api";

export async function GET() {
  return handle(async () => {
    const shelters = await prisma.shelter.findMany({
      orderBy: { name: "asc" },
      select: {
        slug: true, name: true, city: true, country: true, lat: true, lng: true,
        _count: { select: { pets: { where: { status: "AVAILABLE" } } } },
      },
    });
    return ok({ shelters });
  });
}
