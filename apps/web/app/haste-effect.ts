import type { ActiveEffect, CharacterSpell } from "../../../packages/types/src/index.js";

export const hasteAttackEffectId = "spell-haste-attacks";

export function hasteAttackEffect(roundsRemaining: number): ActiveEffect {
  return {
    id: hasteAttackEffectId,
    name: "Haste",
    target: "attackRolls",
    bonus: 1,
    roundsRemaining,
    description: "+1 on attacks and one extra flurry attack; +1 dodge to AC, CMD and Reflex when you retain Dexterity to AC. Adds up to 30 ft. to existing land, climb and burrow speeds, capped at double.",
  };
}

export function refreshHasteAttackEffect(current: ActiveEffect[], rounds: number): ActiveEffect[] {
  return [
    ...current.filter(({ id }) => id !== hasteAttackEffectId),
    hasteAttackEffect(Math.max(rounds, ...current.filter(({ id }) => id === hasteAttackEffectId).map(({ roundsRemaining }) => roundsRemaining))),
  ].slice(-20);
}

export function hasteSelfCastEffect(spell: CharacterSpell, casterLevel?: number) {
  if (spell.id !== "haste" || casterLevel === undefined || casterLevel < 1) return;
  return hasteAttackEffect(casterLevel);
}
