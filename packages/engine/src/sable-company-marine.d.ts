import type { CharacterClass } from "../../types/src/index.js";

export function normalizeSableCompanyMarineChoices(
  ranger: CharacterClass | undefined,
  rangerLevel: number,
  hasMarine: boolean,
  selectedOptions: Record<string, string>,
): Record<string, string>;

export function hippogriffCompanionProfile(
  effectiveLevel: number,
  strengthDexterityBonus: number,
  hasMastery: boolean,
): {
  size: string;
  landSpeed: number;
  flySpeed: number;
  mountedFlySpeed: number | null;
  baseNaturalArmor: number;
  attacks: string;
  abilityScores: Record<string, number>;
};
