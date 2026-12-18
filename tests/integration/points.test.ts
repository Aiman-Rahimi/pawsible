import { beforeEach, describe, expect, it } from "vitest";
import prisma from "@/lib/prisma";
import { awardPoints, getLeaderboard, processPointsQueue } from "@/lib/points";
import { makeUser, resetDb } from "../helpers";

beforeEach(resetDb);

describe("awardPoints", () => {
  it("adds points and logs the activity", async () => {
    const u = await makeUser();
    expect(await awardPoints(u.id, "PROFILE_COMPLETE")).toMatchObject({ status: "success", newTotal: 50 });
    expect(await prisma.activityLog.count({ where: { userId: u.id } })).toBe(1);
  });

  it("pays a one-time award once even when triggered at the same moment", async () => {
    const u = await makeUser();
    const results = await Promise.all(Array.from({ length: 5 }, () => awardPoints(u.id, "PROFILE_COMPLETE")));
    expect(results.filter((r) => r.status === "success")).toHaveLength(1);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: u.id } })).points).toBe(50);
    // Repeats of a one-time award are suspicious, so they are logged.
    expect(await prisma.securityLog.count({ where: { userId: u.id } })).toBe(4);
  });

  it("does not lose points when different awards arrive together", async () => {
    const u = await makeUser();
    await Promise.all(["a", "b", "c", "d"].map((petId) => awardPoints(u.id, "PET_FAVORITED", { petId })));
    expect((await prisma.user.findUniqueOrThrow({ where: { id: u.id } })).points).toBe(40);
  });

  it("pays a saved-pet award once per pet", async () => {
    const u = await makeUser();
    await awardPoints(u.id, "PET_FAVORITED", { petId: "p1" });
    expect(await awardPoints(u.id, "PET_FAVORITED", { petId: "p1" })).toMatchObject({ status: "cancelled" });
    expect(await awardPoints(u.id, "PET_FAVORITED")).toMatchObject({ status: "cancelled" });
  });

  it("pays the daily visit once per day", async () => {
    const u = await makeUser();
    expect((await awardPoints(u.id, "DAILY_VISIT")).status).toBe("success");
    expect((await awardPoints(u.id, "DAILY_VISIT")).status).toBe("cancelled");
  });

  it("moves the user up a tier and tells them", async () => {
    const u = await makeUser();
    await awardPoints(u.id, "PROFILE_COMPLETE");
    const r = await awardPoints(u.id, "FIRST_REQUEST");
    expect(r).toMatchObject({ status: "success", rankChanged: true, rewardTier: "kind-heart" });
    expect(await prisma.notification.count({ where: { userId: u.id, kind: "rank_up" } })).toBe(1);
  });

  it("ignores unknown users", async () => {
    expect(await awardPoints("nobody", "DAILY_VISIT")).toMatchObject({ status: "cancelled", reason: "unknown_user" });
  });
});

describe("retry queue", () => {
  it("replays each queued award once", async () => {
    const u = await makeUser();
    await prisma.pointsQueue.create({ data: { userId: u.id, activityType: "REVIEW_LEFT", points: 25 } });
    const [a, b] = await Promise.all([processPointsQueue(), processPointsQueue()]);
    expect([...a, ...b].filter((r) => r.status === "processed")).toHaveLength(1);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: u.id } })).points).toBe(25);
  });
});

describe("leaderboard", () => {
  it("ranks adopters only and hides surnames", async () => {
    const a = await makeUser("ADOPTER", "Alice Chen");
    const b = await makeUser("ADOPTER", "Bob Thompson");
    const staff = await makeUser("ADMIN", "Sarah Mitchell");
    await prisma.user.update({ where: { id: a.id }, data: { points: 100 } });
    await prisma.user.update({ where: { id: b.id }, data: { points: 300 } });
    await prisma.user.update({ where: { id: staff.id }, data: { points: 900 } });
    const board = await getLeaderboard();
    expect(board.map((r) => r.name)).toEqual(["Bob T.", "Alice C."]);
  });
});
