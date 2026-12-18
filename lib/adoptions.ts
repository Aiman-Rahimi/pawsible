import { z } from "zod";
import prisma from "@/lib/prisma";
import { AppError, isUniqueViolation } from "@/lib/errors";
import { notify } from "@/lib/notify";
import { awardPoints } from "@/lib/points";
import type { Role } from "@/types";

export const HOME_TYPES = ["House", "Apartment", "Condo", "Farm", "Other"] as const;
export const MAX_OPEN_APPLICATIONS = 5;

/** Notes the system writes itself. Stored in English, shown translated (see SYSTEM_NOTE_KEYS). */
export const SYSTEM_NOTES = {
  chosen: "Another family was chosen for this pet.",
  fellThrough: "The adoption did not go ahead.",
} as const;
export const SYSTEM_NOTE_KEYS: Record<string, string> = {
  [SYSTEM_NOTES.chosen]: "mine.sys.chosen",
  [SYSTEM_NOTES.fellThrough]: "mine.sys.fell_through",
};

export const applicationSchema = z.object({
  petId: z.string().min(1).max(40),
  message: z.string().trim().min(20).max(2000),
  experience: z.string().trim().max(2000).optional(),
  homeType: z.enum(HOME_TYPES),
  hasYard: z.boolean().optional(),
});

export const decisionSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED"]),
  reviewNote: z.string().trim().max(1000).optional(),
});

type Actor = { id: string; role: Role };

/**
 * An adopter applies for a pet. Applying no longer puts the pet on hold:
 * several people may apply, and staff pick one.
 */
export async function submitApplication(actor: Actor, input: z.infer<typeof applicationSchema>) {
  if (actor.role !== "ADOPTER") throw new AppError("staff_cannot_apply", 403);

  const request = await prisma.$transaction(async (tx) => {
    const pet = await tx.pet.findUnique({ where: { id: input.petId }, select: { id: true, name: true, status: true, shelterId: true } });
    if (!pet) throw new AppError("pet_not_found", 404);
    if (pet.status !== "AVAILABLE") throw new AppError("pet_not_available", 409);

    const open = await tx.adoptionRequest.count({ where: { userId: actor.id, status: "PENDING" } });
    if (open >= MAX_OPEN_APPLICATIONS) throw new AppError("too_many_open", 409);

    let created;
    try {
      created = await tx.adoptionRequest.create({
        data: { ...input, userId: actor.id },
        include: { pet: { select: { id: true, name: true, breed: true, photoUrl: true, status: true } } },
      });
    } catch (e) {
      // The partial unique index allows one open application per person and pet.
      if (isUniqueViolation(e)) throw new AppError("already_applied", 409);
      throw e;
    }
    await notify(tx, pet.shelterId, "application_received", { pet: pet.name }, "/dashboard");
    return created;
  });

  await awardPoints(actor.id, "FIRST_REQUEST");
  return request;
}

/**
 * Staff approve or turn down a pending application.
 * Approving marks the pet adopted and closes every other open application for it,
 * all in one transaction. Both updates are conditional, so two staff deciding at once
 * cannot approve two people or pay the points twice.
 */
export async function decideApplication(actor: Actor, requestId: string, input: z.infer<typeof decisionSchema>) {
  if (actor.role !== "ADMIN" && actor.role !== "MODERATOR") throw new AppError("forbidden", 403);
  const now = new Date();

  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.adoptionRequest.findUnique({
      where: { id: requestId },
      select: { id: true, userId: true, petId: true, pet: { select: { name: true } } },
    });
    if (!existing) throw new AppError("request_not_found", 404);

    // Lock the pet first. Every decision for this pet then runs one after another,
    // in the same lock order, so two staff deciding at once cannot deadlock.
    await tx.$queryRaw`SELECT id FROM pets WHERE id = ${existing.petId} FOR UPDATE`;

    const claimed = await tx.adoptionRequest.updateMany({
      where: { id: requestId, status: "PENDING" },
      data: { status: input.status, reviewNote: input.reviewNote || null, decidedAt: now, decidedById: actor.id },
    });
    if (!claimed.count) throw new AppError("already_decided", 409);

    const vars = { pet: existing.pet.name, note: input.reviewNote ?? "" };
    let closed: string[] = [];

    if (input.status === "APPROVED") {
      const pet = await tx.pet.updateMany({
        where: { id: existing.petId, status: { not: "ADOPTED" } },
        data: { status: "ADOPTED" },
      });
      if (!pet.count) throw new AppError("pet_already_adopted", 409);

      const others = await tx.adoptionRequest.findMany({
        where: { petId: existing.petId, status: "PENDING", id: { not: requestId } },
        select: { id: true, userId: true },
      });
      closed = others.map((o) => o.userId);
      if (others.length) {
        await tx.adoptionRequest.updateMany({
          where: { id: { in: others.map((o) => o.id) }, status: "PENDING" },
          data: { status: "REJECTED", reviewNote: SYSTEM_NOTES.chosen, decidedAt: now, decidedById: actor.id },
        });
        // The staff note is for the chosen applicant only, so it is not passed on here.
        await notify(tx, closed, "application_closed", { pet: existing.pet.name }, "/adoption/mine");
      }
      await notify(tx, existing.userId, "application_approved", vars, "/adoption/mine");
    } else {
      await notify(tx, existing.userId, "application_rejected", vars, "/adoption/mine");
    }

    const request = await tx.adoptionRequest.findUniqueOrThrow({
      where: { id: requestId },
      include: { pet: { select: { id: true, name: true, status: true } } },
    });
    return { request, closedCount: closed.length, userId: existing.userId };
  });

  if (input.status === "APPROVED") {
    await awardPoints(result.userId, "REQUEST_APPROVED", { requestId, petId: result.request.petId });
  }
  return result;
}

/** An adopter withdraws their own application while it is still waiting. */
export async function withdrawApplication(actor: Actor, requestId: string) {
  const request = await prisma.adoptionRequest.findUnique({ where: { id: requestId }, select: { userId: true } });
  if (!request) throw new AppError("request_not_found", 404);
  if (request.userId !== actor.id) throw new AppError("forbidden", 403);

  const updated = await prisma.adoptionRequest.updateMany({
    where: { id: requestId, status: "PENDING" },
    data: { status: "CANCELLED", decidedAt: new Date() },
  });
  if (!updated.count) throw new AppError("not_pending", 409);
}
