import { rollDice } from "./dice.js";

const natureSpiritId = "shaman-spirit-nature";
export const spiritOfNatureEffectId = "shaman-spirit-of-nature";

export function spiritOfNatureFastHealing(spirits, shamanLevel) {
  const greaterSpirit = (spirits.primary === natureSpiritId && shamanLevel >= 8) ||
    (spirits.wandering === natureSpiritId && shamanLevel >= (spirits.wanderingGreaterAt ?? 12)) ||
    (spirits.wanderingSecond === natureSpiritId && shamanLevel >= (spirits.wanderingSecondGreaterAt ?? Infinity));
  if (!greaterSpirit) return 0;
  return shamanLevel >= 15 ? 3 : 1;
}

export function spiritOfNatureEffect(fastHealing, random) {
  return {
    id: spiritOfNatureEffectId,
    name: "Spirit of Nature",
    target: "self",
    bonus: 0,
    fastHealing,
    roundsRemaining: rollDice(1, 4, 0, random).total,
    description: `Fast healing ${fastHealing}`,
  };
}
