import { describe, expect, it } from "vitest";
import { energyOf, rankPets, scorePet, type Answers, type MatchPet } from "@/lib/match";

const pet = (p: Partial<MatchPet> = {}): MatchPet => ({
  species: "Dog", age: 3, weight: 10, traits: [], goodWithKids: true, goodWithPets: true, houseTrained: true, ...p,
});
const answers = (a: Partial<Answers> = {}): Answers => ({
  species: "any", home: "house", activity: "balanced", kids: false, otherPets: false, firstTime: false, ...a,
});

describe("energyOf", () => {
  it("reads energy from traits", () => {
    expect(energyOf(pet({ traits: ["Energetic", "Active"] }))).toBe("active");
    expect(energyOf(pet({ traits: ["Calm", "Gentle"] }))).toBe("calm");
    expect(energyOf(pet({ traits: ["Friendly"] }))).toBe("balanced");
  });
  it("treats puppies as more energetic but not kittens", () => {
    expect(energyOf(pet({ age: 0.4, traits: ["Playful"] }))).toBe("active");
    expect(energyOf(pet({ species: "Cat", age: 0.4, traits: ["Playful"] }))).toBe("balanced");
  });
});

describe("scorePet", () => {
  it("leaves out other species", () => {
    expect(scorePet(pet({ species: "Cat" }), answers({ species: "Dog" }))).toBeNull();
  });
  it("gives a perfect score when nothing conflicts", () => {
    expect(scorePet(pet(), answers())!.score).toBe(100);
  });
  it("flags a pet not tested with children when there are children", () => {
    const r = scorePet(pet({ goodWithKids: false }), answers({ kids: true }))!;
    expect(r.score).toBe(75);
    expect(r.reasons).toContainEqual({ key: "match.r.kids_unknown", good: false });
  });
  it("penalises a big dog in a flat", () => {
    const r = scorePet(pet({ weight: 30 }), answers({ home: "flat" }))!;
    expect(r.reasons).toContainEqual({ key: "match.r.flat_big", good: false });
    expect(r.score).toBeLessThan(scorePet(pet({ weight: 8 }), answers({ home: "flat" }))!.score);
  });
  it("treats a calmer pet than expected as fine, and a livelier one as a problem", () => {
    const calm = scorePet(pet({ traits: ["Calm", "Gentle"] }), answers({ activity: "active" }))!;
    const lively = scorePet(pet({ traits: ["Energetic", "Active"] }), answers({ activity: "calm" }))!;
    expect(calm.reasons.find((r) => r.key.startsWith("match.r.energy"))!.good).toBe(true);
    expect(lively.reasons.find((r) => r.key.startsWith("match.r.energy"))!.good).toBe(false);
    expect(calm.score).toBeGreaterThan(lively.score);
  });
  it("lists good reasons before concerns", () => {
    const r = scorePet(pet({ goodWithKids: false }), answers({ kids: true, otherPets: true }))!;
    const firstBad = r.reasons.findIndex((x) => !x.good);
    expect(r.reasons.slice(firstBad).every((x) => !x.good)).toBe(true);
  });
});

describe("rankPets", () => {
  it("orders by score", () => {
    const pets = [{ ...pet({ goodWithKids: false }), id: "a" }, { ...pet(), id: "b" }];
    expect(rankPets(pets, answers({ kids: true })).map((x) => x.pet.id)).toEqual(["b", "a"]);
  });
});
