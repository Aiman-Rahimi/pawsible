import { describe, expect, it } from "vitest";
import { buildPetOrder, buildPetWhere, parseBrowse } from "@/lib/pets";

describe("parseBrowse", () => {
  it("keeps valid filters", () => {
    expect(parseBrowse(new URLSearchParams("species=Cat&country=MY&age=young&kids=1&page=2"))).toEqual({
      species: "Cat", country: "MY", age: "young", kids: "1", page: 2,
    });
  });
  it("drops invalid values instead of failing", () => {
    const q = parseBrowse(new URLSearchParams("species=Dragon&status=SOLD&page=-4&country=malaysia&sort=random"));
    expect(q).toEqual({ species: undefined, status: undefined, page: undefined, country: undefined, sort: undefined });
  });
  it("reads Next.js searchParams objects", () => {
    expect(parseBrowse({ species: ["Dog", "Cat"], q: "  beagle " })).toMatchObject({ species: "Dog", q: "beagle" });
  });
});

describe("buildPetWhere", () => {
  it("hides adopted pets unless asked", () => {
    expect(buildPetWhere({})).toEqual({ status: { in: ["AVAILABLE", "PENDING"] } });
    expect(buildPetWhere({ status: "ADOPTED" })).toEqual({ status: "ADOPTED" });
    expect(buildPetWhere({ status: "ALL" })).toEqual({});
  });
  it("maps age groups to ranges", () => {
    expect(buildPetWhere({ age: "senior" }).age).toEqual({ gte: 7, lt: 40 });
  });
  it("filters by country through the shelter", () => {
    expect(buildPetWhere({ country: "JP" }).location).toEqual({ country: "JP" });
  });
  it("searches name, breed and city", () => {
    expect(buildPetWhere({ q: "pug" }).OR).toHaveLength(3);
  });
});

describe("buildPetOrder", () => {
  it("defaults to newest", () => {
    expect(buildPetOrder(undefined)).toEqual([{ createdAt: "desc" }]);
    expect(buildPetOrder("oldest")).toEqual([{ createdAt: "asc" }]);
  });
});
