import type { ActiveEffect, CharacterSpell } from "../../../packages/types/src/index.js";

export const hasteAttackEffectId = "spell-haste-attacks";

export function hasteAttackEffect(roundsRemaining: number): ActiveEffect {
  return {
    id: hasteAttackEffectId,
    name: "Haste (attacks)",
    target: "attackRolls",
    bonus: 1,
    roundsRemaining,
    description: "+1 to attack rolls and one extra flurry attack; AC, Reflex and speed are not tracked by this effect",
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
