import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import en from "@/lib/i18n/en";
import ms from "@/lib/i18n/ms";
import { makeT, translate } from "@/lib/i18n";
import { formatAge, formatWeight, placeName } from "@/lib/format";
import { safeNext } from "@/lib/safe-next";
import { getNextReward, getRewardTier, publicName } from "@/lib/points";

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = path.join(dir, f);
    return statSync(p).isDirectory() ? sourceFiles(p) : /\.tsx?$/.test(f) ? [p] : [];
  });
}

describe("translations", () => {
  it("has every English key in Malay, and no extras", () => {
    expect(Object.keys(ms).sort()).toEqual(Object.keys(en).sort());
  });
  it("has a translation for every literal key used in the code", () => {
    const used = new Set<string>();
    for (const file of [...sourceFiles("app"), ...sourceFiles("components"), ...sourceFiles("lib")]) {
      for (const m of readFileSync(file, "utf8").matchAll(/\bt\(\s*"([a-z_]+\.[A-Za-z0-9_.]+)"/g)) used.add(m[1]);
    }
    const missing = [...used].filter((k) => !(k in en));
    expect(missing).toEqual([]);
  });
  it("keeps the same placeholders in both languages", () => {
    const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    for (const k of Object.keys(en) as (keyof typeof en)[]) expect(vars(ms[k]), k).toEqual(vars(en[k]));
  });
  it("fills placeholders and falls back to the key", () => {
    expect(translate("ms", "pet.apply", { name: "Mango" })).toBe("Mohon untuk ambil Mango");
    expect(translate("en", "no.such.key")).toBe("no.such.key");
  });
});

describe("format", () => {
  const t = makeT("en");
  it("shows months for young animals", () => {
    expect(formatAge(0.25, t)).toBe("3 months");
    expect(formatAge(0.05, t)).toBe("1 month");
    expect(formatAge(1, t)).toBe("1 year");
    expect(formatAge(4, t)).toBe("4 years");
  });
  it("shows kg and lb", () => {
    expect(formatWeight(10, "en")).toBe("10 kg (22 lb)");
    expect(formatWeight(null, "en")).toBeNull();
  });
  it("does not repeat a city-state", () => {
    expect(placeName("Singapore", "SG", "en")).toBe("Singapore");
    expect(placeName("Lisbon", "PT", "en")).toBe("Lisbon, Portugal");
  });
});

describe("safeNext", () => {
  it("allows same-site paths only", () => {
    expect(safeNext("/pets/1/apply")).toBe("/pets/1/apply");
    expect(safeNext("https://evil.example")).toBe("/");
    expect(safeNext("//evil.example")).toBe("/");
    expect(safeNext("/\\evil.example")).toBe("/");
    expect(safeNext(null)).toBe("/");
  });
});

describe("reward tiers", () => {
  it("picks the highest tier reached", () => {
    expect(getRewardTier(0).key).toBe("new-friend");
    expect(getRewardTier(400).key).toBe("home-hero");
    expect(getRewardTier(5000).key).toBe("pawsible-legend");
  });
  it("reports progress to the next tier", () => {
    expect(getNextReward(275)).toMatchObject({ pointsNeeded: 125, progress: 50 });
    expect(getNextReward(1200)).toMatchObject({ tier: null, progress: 100 });
  });
  it("shows only a first name and initial in public", () => {
    expect(publicName("Nur Aisyah Rahman")).toBe("Nur R.");
    expect(publicName("Cher")).toBe("Cher");
  });
});
