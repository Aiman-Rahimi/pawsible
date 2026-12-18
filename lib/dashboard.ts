import "server-only";
import prisma from "@/lib/prisma";

/** Staff overview. Every figure comes from the database. */
export async function dashboardData() {
  const since = new Date();
  since.setUTCMonth(since.getUTCMonth() - 5, 1);
  since.setUTCHours(0, 0, 0, 0);

  const [pending, available, onHold, adopted30, users, monthly, species, decided, queue] = await Promise.all([
    prisma.adoptionRequest.count({ where: { status: "PENDING" } }),
    prisma.pet.count({ where: { status: "AVAILABLE" } }),
    prisma.pet.count({ where: { status: "PENDING" } }),
    prisma.adoptionRequest.count({ where: { status: "APPROVED", decidedAt: { gte: new Date(Date.now() - 30 * 86_400_000) } } }),
    prisma.user.count({ where: { role: "ADOPTER" } }),
    prisma.$queryRaw<{ month: Date; received: bigint; approved: bigint }[]>`
      SELECT DATE_TRUNC('month', request_date) AS month,
             COUNT(*) AS received,
             COUNT(*) FILTER (WHERE status = 'APPROVED') AS approved
      FROM adoption_requests
      WHERE request_date >= ${since}
      GROUP BY 1 ORDER BY 1`,
    prisma.pet.groupBy({ by: ["species"], where: { status: "AVAILABLE" }, _count: { _all: true } }),
    prisma.adoptionRequest.findMany({ where: { decidedAt: { not: null }, status: { in: ["APPROVED", "REJECTED"] } }, select: { requestDate: true, decidedAt: true }, take: 500, orderBy: { decidedAt: "desc" } }),
    prisma.pointsQueue.count({ where: { status: { in: ["PENDING", "FAILED"] } } }),
  ]);

  // Fill months with no applications so the chart has no gaps.
  const months: { month: string; received: number; approved: number }[] = [];
  for (let i = 0; i < 6; i++) {
    const d = new Date(since);
    d.setUTCMonth(since.getUTCMonth() + i);
    const row = monthly.find((m) => new Date(m.month).getUTCFullYear() === d.getUTCFullYear() && new Date(m.month).getUTCMonth() === d.getUTCMonth());
    months.push({ month: d.toISOString(), received: Number(row?.received ?? 0), approved: Number(row?.approved ?? 0) });
  }

  const days = decided.map((r) => (r.decidedAt!.getTime() - r.requestDate.getTime()) / 86_400_000).sort((a, b) => a - b);
  const medianDays = days.length ? days[Math.floor(days.length / 2)] : null;

  return {
    pending, available, onHold, adopted30, users, months, medianDays, queue,
    species: species.map((s) => ({ species: s.species, count: s._count._all })).sort((a, b) => b.count - a.count),
  };
}
