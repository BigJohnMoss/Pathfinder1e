import type { CharacterAncestry, RacialSpellLikeAbility } from "../../types/src/index.js";

export type AvailableRacialSpellLikeAbility = RacialSpellLikeAbility & {
  casterLevel: number;
  saveDC?: number;
  spendOptions?: Array<{ amount: number; label: string; restriction?: string; casterLevel?: number; saveDC?: number }>;
};

export function normalizeRacialSpellLikeUses(value: unknown, ancestryId: unknown): Record<string, number>;
export function racialSpellLikeAbilities(traits: Array<Pick<CharacterAncestry["traits"][number], "minimumLevel" | "spellLikeAbilities">>, context: {
  level: number;
  charisma: number;
  featIds?: string[];
  enhancedGnomeMagicChoice?: string;
  heavenlyRadianceChoices?: string[];
}): AvailableRacialSpellLikeAbility[];

