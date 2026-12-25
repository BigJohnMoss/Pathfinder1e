import type { CharacterClass, CharacterOption, CharacterSpell } from "../../types/src/index.js";
export const bondedSpiritFeatureId: string;
export const bondedHexFeatureId: string;
export function normalizeSpiritGuideChoices(
  selectedOptions: Record<string, string>, enabled: boolean, oracleLevel: number,
  spirits: CharacterOption[], hexes: CharacterOption[],
): Record<string, string>;
export function oracleBondedSpiritSpells(
  characterClass: CharacterClass | undefined, oracleLevel: number, maximumSpellLevel: number,
  selections: Record<string, string>, spirits: CharacterOption[], spells: CharacterSpell[],
): CharacterSpell[];
