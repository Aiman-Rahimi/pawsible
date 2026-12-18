import bcrypt from "bcryptjs";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { ok, err, handle, readBody } from "@/lib/api";
import { awardPoints } from "@/lib/points";
import { clientIp, isLimited, recordHit } from "@/lib/rate-limit";
import { isUniqueViolation } from "@/lib/errors";

const registerSchema = z.object({
  name: z.string().trim().min(2).max(60),
  email: z.string().trim().toLowerCase().pipe(z.email().max(120)),
  password: z.string().min(8).max(100),
});

export async function POST(req: Request) {
  return handle(async () => {
    const key = `register:${clientIp(req.headers)}`;
    if (await isLimited(key, 5, 3_600_000)) return err("rate_limited", 429);
    await recordHit(key);

    const { name, email, password } = await readBody(req, registerSchema);
    const passwordHash = await bcrypt.hash(password, 12);
    try {
      const user = await prisma.user.create({ data: { name, email, passwordHash }, select: { id: true } });
      await awardPoints(user.id, "PROFILE_COMPLETE");
      return ok({ created: true }, 201);
    } catch (e) {
      if (isUniqueViolation(e)) return err("email_taken", 409);
      throw e;
    }
  });
}
