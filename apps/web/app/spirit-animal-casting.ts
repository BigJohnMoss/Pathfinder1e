import type { ActiveEffect, CharacterSpell } from "../../../packages/types/src/index.js";

export const spiritAnimalChargeId = "overseer-spirit-animal-charge";

export type TouchSpellDelivery = {
  label: string;
  accessibleLabel: (spell: CharacterSpell) => string;
  casterLevelBonus: (spell: CharacterSpell) => number | undefined;
  holdCharge: (spell: CharacterSpell, casterLevel: number, saveDc: number) => void;
};

export type TouchSpellCasting = {
  clearCharge: () => void;
  deliveries: TouchSpellDelivery[];
};

export const touchSpellDeliveryBonus = (spell: CharacterSpell) => spell.range?.trim().toLowerCase() === "touch" ? 0 : undefined;

export function spiritAnimalCasterLevelBonus(spell: CharacterSpell) {
  const target = spell.target?.trim().toLowerCase() ?? "";
  const singleCreature = !spell.area && !/\/\s*(?:\d+\s*)?levels?\b|\bper\b|\bone or more\b|\band special\b/i.test(target)
    && (/^(?:one|1)\b.+\b(?:creature|humanoid|animal|outsider|plant|undead|magical beast)\b/.test(target)
      || /\bcreature touched\b/.test(target));
  if (singleCreature && spell.descriptors?.includes("mind-affecting")) return 2;
  if (spell.range?.trim().toLowerCase() === "touch" && !spell.area) return 0;
  return undefined;
}

export function spiritAnimalCharge(spell: CharacterSpell, casterLevel: number, saveDc: number): ActiveEffect {
  return {
    id: spiritAnimalChargeId, name: `Spirit animal holds ${spell.name}`, target: "self",
    bonus: 0, roundsRemaining: 1,
    description: `Touch range · caster level ${casterLevel}${spell.savingThrow && !/^none\b/i.test(spell.savingThrow) ? ` · save DC ${saveDc}` : ""}. Confirm contact at casting and resolve the spirit animal’s touch at the table.`,
  };
}
