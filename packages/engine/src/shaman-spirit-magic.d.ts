import type { CharacterClass, CharacterOption, CharacterSpell } from "../../types/src/index.js";

export function shamanSpiritMagic(
  shaman: CharacterClass | undefined,
  classLevel: number,
  maximumSpellLevel: number,
  selectedOptions: Record<string, string>,
  spiritOptions: CharacterOption[],
  spells: CharacterSpell[],
): { slots: Array<{ level: number; base: number; bonus: number; count: number }>; spells: CharacterSpell[] } | undefined;

export function spiritMagicSpellList(
  spiritOptions: CharacterOption[], selectedIds: Set<string>, maximumSpellLevel: number,
  spells: CharacterSpell[], classId: string,
): CharacterSpell[];
export const fluidMagicSpellPrefix: string;
export const grimoireSpellPrefix: string;
export const occultGrimoireFeatureId: string;
export const pastPathfinderFocusId: string;
export const pastPathfinderSpiritIds: readonly string[];
export function shamanFluidMagicSpells(...args: Parameters<typeof shamanSpiritMagic>): CharacterSpell[];
export function shamanAdditionalPreparedSpells(...args: Parameters<typeof shamanSpiritMagic>): CharacterSpell[];

export function normalizeSpiritMagicUses(uses: unknown, maximumUses?: number): Record<number, number>;
