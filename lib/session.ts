import { cache } from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import type { Role } from "@/types";

export type Viewer = { id: string; name: string; email: string; role: Role; points: number };

/**
 * The signed-in person, read fresh from the database once per request.
 * The JWT only carries the id, so a role change or a deleted account takes effect at once.
 */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const session = await getServerSession(authOptions);
  const id = (session?.user as { id?: string } | undefined)?.id;
  if (!id) return null;
  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, name: true, email: true, role: true, points: true },
  });
  return user ? { ...user, role: user.role as Role } : null;
});

export const isStaff = (v: { role: Role } | null | undefined) => v?.role === "ADMIN" || v?.role === "MODERATOR";
