import type { CharacterClass, CharacterOption, CharacterSpell } from "../../types/src/index.js";

export function shamanSpiritMagic(
  shaman: CharacterClass | undefined,
  classLevel: number,
  maximumSpellLevel: number,
  selectedOptions: Record<string, string>,
  spiritOptions: CharacterOption[],
  spells: CharacterSpell[],
): { slots: Array<{ level: number; base: number; bonus: number; count: number }>; spells: CharacterSpell[] } | undefined;

export function normalizeSpiritMagicUses(uses: unknown): Record<number, number>;
