import { z } from "zod";
import prisma from "@/lib/prisma";
import { ok, err, handle, paginate, readBody, requireAuth } from "@/lib/api";
import { applicationSchema, submitApplication } from "@/lib/adoptions";
import { isStaff } from "@/lib/session";
import { maskEmail } from "@/lib/demo";
import { isLimited, recordHit } from "@/lib/rate-limit";

const statusSchema = z.enum(["PENDING", "APPROVED", "REJECTED", "CANCELLED"]).optional().catch(undefined);

// Staff see every application, adopters see their own.
export async function GET(req: Request) {
  return handle(async () => {
    const { user, response } = await requireAuth();
    if (response) return response;
    const url = new URL(req.url);
    const { page, limit, skip } = paginate(url, 20);
    const status = statusSchema.parse(url.searchParams.get("status") ?? undefined);
    const where = { ...(!isStaff(user) && { userId: user.id }), ...(status && { status }) };

    const [total, requests] = await Promise.all([
      prisma.adoptionRequest.count({ where }),
      prisma.adoptionRequest.findMany({
        where,
        skip,
        take: limit,
        orderBy: { requestDate: "desc" },
        include: {
          user: { select: { id: true, name: true, email: true } },
          pet: { select: { id: true, name: true, breed: true, photoUrl: true, status: true } },
        },
      }),
    ]);
    const safe = requests.map((r) => ({ ...r, user: { ...r.user, email: maskEmail(r.user.email) } }));
    return ok({ requests: safe, total, page, limit, totalPages: Math.ceil(total / limit) });
  });
}

export async function POST(req: Request) {
  return handle(async () => {
    const { user, response } = await requireAuth();
    if (response) return response;
    const key = `apply:${user.id}`;
    if (await isLimited(key, 10, 86_400_000)) return err("rate_limited", 429);
    const input = await readBody(req, applicationSchema);
    const request = await submitApplication(user, input);
    await recordHit(key);
    return ok({ request }, 201);
  });
}
