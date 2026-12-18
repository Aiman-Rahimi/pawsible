/**
 * Pet matching. Pure and deterministic, so it can run in the browser as answers change
 * and be unit tested. Each reason says why a pet fits or might not.
 */
export type Answers = {
  species: "any" | "Dog" | "Cat" | "Rabbit" | "Bird" | "Small pet";
  home: "flat" | "house";
  activity: "calm" | "balanced" | "active";
  kids: boolean;
  otherPets: boolean;
  firstTime: boolean;
};

export type MatchPet = {
  species: string;
  age: number;
  weight: number | null;
  traits: string[];
  goodWithKids: boolean;
  goodWithPets: boolean;
  houseTrained: boolean;
};

export type Reason = { key: string; good: boolean };

const ACTIVE = ["energetic", "active", "playful", "curious", "adventurous", "athletic"];
const CALM = ["calm", "gentle", "mellow", "quiet", "relaxed", "laid-back", "lazy", "cuddly"];
const NEEDS_EXPERIENCE = ["protective", "stubborn", "anxious", "shy", "independent"];

export function energyOf(pet: Pick<MatchPet, "traits" | "age" | "species">): "calm" | "balanced" | "active" {
  const traits = pet.traits.map((t) => t.toLowerCase());
  let score = traits.filter((t) => ACTIVE.includes(t)).length - traits.filter((t) => CALM.includes(t)).length;
  // Only dogs need the owner to supply the exercise, so age only shifts a dog's energy.
  if (pet.species === "Dog" && pet.age < 1.5) score += 1;
  if (pet.age >= 8) score -= 1;
  const needed = pet.species === "Dog" ? 2 : 3; // a playful kitten is not a high-energy pet in the same way
  return score >= needed ? "active" : score <= -1 ? "calm" : "balanced";
}

const LEVEL = { calm: 0, balanced: 1, active: 2 } as const;

export function scorePet(pet: MatchPet, a: Answers): { score: number; reasons: Reason[] } | null {
  if (a.species !== "any" && pet.species !== a.species) return null;

  const reasons: Reason[] = [];
  let score = 0;

  if (a.kids) {
    reasons.push({ key: pet.goodWithKids ? "match.r.kids_ok" : "match.r.kids_unknown", good: pet.goodWithKids });
    score += pet.goodWithKids ? 25 : 0;
  } else score += 25;

  if (a.otherPets) {
    reasons.push({ key: pet.goodWithPets ? "match.r.pets_ok" : "match.r.pets_unknown", good: pet.goodWithPets });
    score += pet.goodWithPets ? 20 : 0;
  } else score += 20;

  // A pet with more energy than your day allows is a real problem. A calmer pet than expected is not.
  const energy = energyOf(pet);
  const over = LEVEL[energy] - LEVEL[a.activity];
  score += over > 0 ? [30, 12, 0][over] : 30 + over * 4;
  reasons.push({ key: `match.r.energy_${energy}`, good: over <= 0 });

  const big = pet.species === "Dog" && (pet.weight ?? 0) >= 25;
  if (a.home === "flat") {
    const fits = !big;
    score += fits ? 15 : 3;
    reasons.push({ key: fits ? "match.r.flat_ok" : "match.r.flat_big", good: fits });
  } else score += 15;

  if (a.firstTime) {
    const tricky = pet.traits.some((t) => NEEDS_EXPERIENCE.includes(t.toLowerCase()));
    score += tricky ? 0 : 10;
    reasons.push({ key: tricky ? "match.r.needs_experience" : "match.r.first_ok", good: !tricky });
    if (pet.houseTrained) reasons.push({ key: "match.r.house_trained", good: true });
  } else score += 10;

  // Good news first, then the things to think about.
  reasons.sort((x, y) => Number(y.good) - Number(x.good));
  return { score, reasons };
}

const goodCount = (r: Reason[]) => r.filter((x) => x.good).length;

export function rankPets<P extends MatchPet>(pets: P[], a: Answers) {
  return pets
    .map((pet) => ({ pet, result: scorePet(pet, a) }))
    .filter((x): x is { pet: P; result: NonNullable<ReturnType<typeof scorePet>> } => x.result !== null)
    .sort((x, y) => y.result.score - x.result.score || goodCount(y.result.reasons) - goodCount(x.result.reasons));
}
