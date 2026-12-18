import { createHash } from "crypto";
import prisma from "@/lib/prisma";

/** Hashed so the table never holds an email or IP address in plain text. */
function digest(key: string) {
  return createHash("sha256").update(`${process.env.NEXTAUTH_SECRET ?? ""}:${key}`).digest("hex").slice(0, 40);
}

export async function isLimited(key: string, max: number, windowMs: number) {
  const count = await prisma.rateHit.count({
    where: { key: digest(key), createdAt: { gte: new Date(Date.now() - windowMs) } },
  });
  return count >= max;
}

export async function recordHit(key: string) {
  await prisma.rateHit.create({ data: { key: digest(key) } });
  if (Math.random() < 0.02) {
    await prisma.rateHit.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 86_400_000) } } });
  }
}

export async function clearHits(key: string) {
  await prisma.rateHit.deleteMany({ where: { key: digest(key) } });
}

export function clientIp(headers: Headers | Record<string, unknown> | undefined) {
  const raw =
    headers instanceof Headers ? headers.get("x-forwarded-for") : (headers?.["x-forwarded-for"] as string | undefined);
  return raw?.split(",")[0]?.trim() || "local";
}
