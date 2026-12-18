import type { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { notify } from "@/lib/notify";
import type { ActivityType } from "@/types";

export const POINT_VALUES: Record<ActivityType, number> = {
  PROFILE_COMPLETE: 50,
  FIRST_REQUEST: 100,
  REQUEST_APPROVED: 200,
  DAILY_VISIT: 5,
  PET_FAVORITED: 10,
  REVIEW_LEFT: 25,
};

/** How often each activity may earn points. */
const RULES: Record<ActivityType, { once?: true; daily?: true; per?: "petId" | "requestId"; warn?: true }> = {
  PROFILE_COMPLETE: { once: true, warn: true },
  FIRST_REQUEST: { once: true },
  REQUEST_APPROVED: { per: "requestId", warn: true },
  DAILY_VISIT: { daily: true },
  PET_FAVORITED: { per: "petId" },
  REVIEW_LEFT: { per: "petId" },
};

export const REWARD_TIERS = [
  { key: "new-friend", minPoints: 0 },
  { key: "kind-heart", minPoints: 150 },
  { key: "home-hero", minPoints: 400 },
  { key: "shelter-champion", minPoints: 750 },
  { key: "pawsible-legend", minPoints: 1200 },
] as const;

export type RewardTier = (typeof REWARD_TIERS)[number];

export function getRewardTier(points: number): RewardTier {
  return [...REWARD_TIERS].reverse().find((t) => points >= t.minPoints) ?? REWARD_TIERS[0];
}

export function getNextReward(points: number) {
  const next = REWARD_TIERS.find((t) => t.minPoints > points);
  if (!next) return { tier: null, pointsNeeded: 0, progress: 100 };
  const current = getRewardTier(points);
  const progress = Math.min(99, Math.round(((points - current.minPoints) / (next.minPoints - current.minPoints)) * 100));
  return { tier: next, pointsNeeded: next.minPoints - points, progress };
}

type Meta = { petId?: string; requestId?: string };

function startOfUtcDay() {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

async function alreadyAwarded(tx: Prisma.TransactionClient, userId: string, type: ActivityType, meta: Meta) {
  const rule = RULES[type];
  const where: Prisma.ActivityLogWhereInput = { userId, type };
  if (rule.daily) where.createdAt = { gte: startOfUtcDay() };
  if (rule.per) {
    const value = meta[rule.per];
    if (!value) return true; // a per-target award without its target is never valid
    where.metadata = { path: [rule.per], equals: value };
  }
  return !!(await tx.activityLog.findFirst({ where, select: { id: true } }));
}

export type AwardResult =
  | { status: "success"; points: number; newTotal: number; rewardTier: string; rankChanged: boolean }
  | { status: "cancelled"; reason: "duplicate_activity" | "unknown_user" }
  | { status: "queued"; reason: "database_unreachable" };

/**
 * Awards points for an activity, at most as often as RULES allows.
 * The user row is locked for the length of the transaction, so two requests arriving
 * together cannot both pass the duplicate check or overwrite each other's total.
 */
export async function awardPoints(userId: string, type: ActivityType, meta: Meta = {}): Promise<AwardResult> {
  const points = POINT_VALUES[type];
  try {
    return await prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<{ points: number }[]>`SELECT points FROM users WHERE id = ${userId} FOR UPDATE`;
      if (!locked.length) return { status: "cancelled", reason: "unknown_user" } as const;

      if (await alreadyAwarded(tx, userId, type, meta)) {
        if (RULES[type].warn) {
          await tx.securityLog.create({
            data: { userId, activityType: type, reason: "Duplicate activity trigger", metadata: meta },
          });
        }
        return { status: "cancelled", reason: "duplicate_activity" } as const;
      }

      const before = locked[0].points;
      const newTotal = before + points;
      const tier = getRewardTier(newTotal);
      const rankChanged = tier.key !== getRewardTier(before).key;

      await tx.activityLog.create({ data: { userId, type, points, description: type, metadata: meta } });
      await tx.user.update({ where: { id: userId }, data: { points: newTotal, rewardTier: tier.key } });
      if (rankChanged) await notify(tx, userId, "rank_up", { tier: tier.key, points: newTotal }, "/rewards");

      return { status: "success", points, newTotal, rewardTier: tier.key, rankChanged } as const;
    });
  } catch (error) {
    // Alternative flow: the database failed mid-award. Keep the award and tell the admins.
    console.error("[awardPoints] queued for retry:", error);
    try {
      await prisma.pointsQueue.create({ data: { userId, activityType: type, points, metadata: meta } });
      const admins = await prisma.user.findMany({ where: { role: "ADMIN" }, select: { id: true } });
      await notify(prisma, admins.map((a) => a.id), "points_queued", { type }, "/dashboard");
    } catch (queueError) {
      console.error("[awardPoints] could not queue:", queueError);
    }
    return { status: "queued", reason: "database_unreachable" };
  }
}

/** Replays queued awards. Each item is claimed inside its own transaction, so a double click cannot pay twice. */
export async function processPointsQueue() {
  const pending = await prisma.pointsQueue.findMany({ where: { status: "PENDING" }, orderBy: { createdAt: "asc" } });
  const results: { id: string; status: "processed" | "failed" | "skipped" }[] = [];

  for (const item of pending) {
    try {
      const done = await prisma.$transaction(async (tx) => {
        const claimed = await tx.pointsQueue.updateMany({
          where: { id: item.id, status: "PENDING" },
          data: { status: "PROCESSED", processedAt: new Date() },
        });
        if (!claimed.count) return false;
        const user = await tx.user.update({ where: { id: item.userId }, data: { points: { increment: item.points } } });
        await tx.user.update({ where: { id: item.userId }, data: { rewardTier: getRewardTier(user.points).key } });
        await tx.activityLog.create({
          data: {
            userId: item.userId,
            type: item.activityType as ActivityType,
            points: item.points,
            description: item.activityType,
            metadata: (item.metadata as Prisma.InputJsonValue) ?? {},
          },
        });
        return true;
      });
      results.push({ id: item.id, status: done ? "processed" : "skipped" });
    } catch {
      const attempts = item.attempts + 1;
      await prisma.pointsQueue.update({
        where: { id: item.id },
        data: { attempts, status: attempts >= 5 ? "FAILED" : "PENDING" },
      });
      results.push({ id: item.id, status: "failed" });
    }
  }
  return results;
}

/** Public ranking. Only a first name and initial are shown, never a full name or email. */
export async function getLeaderboard(limit = 10) {
  const users = await prisma.user.findMany({
    where: { role: "ADOPTER", points: { gt: 0 } },
    orderBy: [{ points: "desc" }, { createdAt: "asc" }],
    take: limit,
    select: {
      id: true,
      name: true,
      points: true,
      _count: { select: { adoptionRequests: { where: { status: "APPROVED" } } } },
    },
  });
  return users.map((u, i) => ({
    id: u.id,
    name: publicName(u.name),
    points: u.points,
    rank: i + 1,
    adoptions: u._count.adoptionRequests,
    tier: getRewardTier(u.points).key,
  }));
}

export function publicName(name: string) {
  const [first, ...rest] = name.trim().split(/\s+/);
  const last = rest.at(-1);
  return last ? `${first} ${last[0].toUpperCase()}.` : first;
}
