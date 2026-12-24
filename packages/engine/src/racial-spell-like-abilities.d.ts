import type { CharacterAncestry, RacialSpellLikeAbility } from "../../types/src/index.js";

export type AvailableRacialSpellLikeAbility = RacialSpellLikeAbility & {
  casterLevel: number;
  saveDC?: number;
  specialSpend?: { amount: number; label: string; restriction: string };
};

export function normalizeRacialSpellLikeUses(value: unknown, ancestryId: unknown): Record<string, number>;
export function racialSpellLikeAbilities(traits: CharacterAncestry["traits"], context: {
  level: number;
  charisma: number;
  featIds?: string[];
  enhancedGnomeMagicChoice?: string;
}): AvailableRacialSpellLikeAbility[];

