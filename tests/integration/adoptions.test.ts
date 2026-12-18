import { beforeEach, describe, expect, it } from "vitest";
import prisma from "@/lib/prisma";
import { decideApplication, submitApplication, withdrawApplication, MAX_OPEN_APPLICATIONS } from "@/lib/adoptions";
import { updatePet } from "@/lib/pets";
import { AppError } from "@/lib/errors";
import { application, makePet, makeUser, resetDb } from "../helpers";

const code = (p: Promise<unknown>) => p.then(() => "ok", (e) => (e instanceof AppError ? e.code : `unexpected: ${e}`));

beforeEach(resetDb);

describe("submitting an application", () => {
  it("creates it, keeps the pet open and tells the shelter", async () => {
    const staff = await makeUser("MODERATOR");
    const pet = await makePet(staff.id);
    const alice = await makeUser();

    const req = await submitApplication(alice, application(pet.id));
    expect(req.status).toBe("PENDING");
    expect((await prisma.pet.findUniqueOrThrow({ where: { id: pet.id } })).status).toBe("AVAILABLE");
    expect(await prisma.notification.count({ where: { userId: staff.id, kind: "application_received" } })).toBe(1);
  });

  it("lets several people apply for the same pet", async () => {
    const staff = await makeUser("MODERATOR");
    const pet = await makePet(staff.id);
    for (let i = 0; i < 3; i++) await submitApplication(await makeUser(), application(pet.id));
    expect(await prisma.adoptionRequest.count({ where: { petId: pet.id } })).toBe(3);
  });

  it("refuses a second open application from the same person, even when sent at once", async () => {
    const staff = await makeUser("MODERATOR");
    const pet = await makePet(staff.id);
    const alice = await makeUser();
    const results = await Promise.all([1, 2, 3].map(() => code(submitApplication(alice, application(pet.id)))));
    expect(results.filter((r) => r === "ok")).toHaveLength(1);
    expect(results.filter((r) => r === "already_applied")).toHaveLength(2);
  });

  it("allows applying again after withdrawing", async () => {
    const staff = await makeUser("MODERATOR");
    const pet = await makePet(staff.id);
    const alice = await makeUser();
    const first = await submitApplication(alice, application(pet.id));
    await withdrawApplication(alice, first.id);
    await expect(submitApplication(alice, application(pet.id))).resolves.toMatchObject({ status: "PENDING" });
  });

  it("refuses staff, pets that are not available, and more than the open limit", async () => {
    const staff = await makeUser("ADMIN");
    const held = await makePet(staff.id, { status: "PENDING" });
    const alice = await makeUser();
    expect(await code(submitApplication(staff, application(held.id)))).toBe("staff_cannot_apply");
    expect(await code(submitApplication(alice, application(held.id)))).toBe("pet_not_available");
    expect(await code(submitApplication(alice, application("missing")))).toBe("pet_not_found");

    for (let i = 0; i < MAX_OPEN_APPLICATIONS; i++) await submitApplication(alice, application((await makePet(staff.id)).id));
    expect(await code(submitApplication(alice, application((await makePet(staff.id)).id)))).toBe("too_many_open");
  });

  it("awards first-application points only once", async () => {
    const staff = await makeUser("MODERATOR");
    const alice = await makeUser();
    await submitApplication(alice, application((await makePet(staff.id)).id));
    await submitApplication(alice, application((await makePet(staff.id)).id));
    expect((await prisma.user.findUniqueOrThrow({ where: { id: alice.id } })).points).toBe(100);
  });
});

describe("deciding", () => {
  async function scene(applicants = 3) {
    const staff = await makeUser("MODERATOR");
    const pet = await makePet(staff.id);
    const people = await Promise.all(Array.from({ length: applicants }, () => makeUser()));
    const reqs = [];
    for (const p of people) reqs.push(await submitApplication(p, application(pet.id)));
    return { staff, pet, people, reqs };
  }

  it("approving adopts the pet and closes the other applications", async () => {
    const { staff, pet, people, reqs } = await scene(3);
    const { closedCount } = await decideApplication(staff, reqs[0].id, { status: "APPROVED", reviewNote: "Lovely visit" });
    expect(closedCount).toBe(2);

    expect((await prisma.pet.findUniqueOrThrow({ where: { id: pet.id } })).status).toBe("ADOPTED");
    const after = await prisma.adoptionRequest.findMany({ where: { petId: pet.id }, orderBy: { requestDate: "asc" } });
    expect(after.map((r) => r.status)).toEqual(["APPROVED", "REJECTED", "REJECTED"]);
    expect(after[0]).toMatchObject({ decidedById: staff.id, reviewNote: "Lovely visit" });
    expect(await prisma.notification.count({ where: { userId: people[1].id, kind: "application_closed" } })).toBe(1);
    // 100 for the first application + 200 for approval.
    expect((await prisma.user.findUniqueOrThrow({ where: { id: people[0].id } })).points).toBe(300);
  });

  it("two staff approving different people at the same moment: exactly one wins", async () => {
    const { staff, pet, reqs } = await scene(2);
    const other = await makeUser("ADMIN");
    const results = await Promise.all([
      code(decideApplication(staff, reqs[0].id, { status: "APPROVED" })),
      code(decideApplication(other, reqs[1].id, { status: "APPROVED" })),
    ]);
    expect(results.filter((r) => r === "ok")).toHaveLength(1);
    expect(results.find((r) => r !== "ok")).toMatch(/already_decided|pet_already_adopted/);
    expect(await prisma.adoptionRequest.count({ where: { petId: pet.id, status: "APPROVED" } })).toBe(1);
  });

  it("the same approval clicked twice pays points once", async () => {
    const { staff, people, reqs } = await scene(1);
    const results = await Promise.all([1, 2].map(() => code(decideApplication(staff, reqs[0].id, { status: "APPROVED" }))));
    expect(results.sort()).toEqual(["already_decided", "ok"]);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: people[0].id } })).points).toBe(300);
  });

  it("cannot change a decision once made", async () => {
    const { staff, reqs } = await scene(1);
    await decideApplication(staff, reqs[0].id, { status: "REJECTED" });
    expect(await code(decideApplication(staff, reqs[0].id, { status: "APPROVED" }))).toBe("already_decided");
  });

  it("only staff can decide", async () => {
    const { people, reqs } = await scene(1);
    expect(await code(decideApplication(people[0], reqs[0].id, { status: "APPROVED" }))).toBe("forbidden");
  });

  it("re-opening an adopted pet closes the approved adoption", async () => {
    const { staff, pet, reqs } = await scene(1);
    await decideApplication(staff, reqs[0].id, { status: "APPROVED" });
    await updatePet(pet.id, { status: "AVAILABLE" });
    expect((await prisma.adoptionRequest.findUniqueOrThrow({ where: { id: reqs[0].id } })).status).toBe("CANCELLED");
    expect(await code(updatePet(pet.id, { status: "ADOPTED" }))).toBe("adopt_via_application");
  });
});

describe("withdrawing", () => {
  it("only the applicant can withdraw, and only while waiting", async () => {
    const staff = await makeUser("MODERATOR");
    const pet = await makePet(staff.id);
    const alice = await makeUser();
    const bob = await makeUser();
    const req = await submitApplication(alice, application(pet.id));
    expect(await code(withdrawApplication(bob, req.id))).toBe("forbidden");
    await withdrawApplication(alice, req.id);
    expect(await code(withdrawApplication(alice, req.id))).toBe("not_pending");
  });
});

describe("privacy", () => {
  it("does not pass the chosen applicant's note to the others", async () => {
    const staff = await makeUser("MODERATOR");
    const pet = await makePet(staff.id);
    const [a, b] = [await makeUser(), await makeUser()];
    const ra = await submitApplication(a, application(pet.id));
    await submitApplication(b, application(pet.id));
    await decideApplication(staff, ra.id, { status: "APPROVED", reviewNote: "Pick-up at 10am, 12 Jalan Ampang" });
    const toB = await prisma.notification.findFirstOrThrow({ where: { userId: b.id, kind: "application_closed" } });
    expect(JSON.stringify(toB)).not.toContain("Jalan Ampang");
  });
});
