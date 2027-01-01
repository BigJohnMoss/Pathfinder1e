export const hatefulRageId = "barbarian-hateful-rager-rage";
export const deepwaterRageId = "barbarian-deepwater-rager-rage";
export const barbarianRageFatigueId = "barbarian-hateful-rager-fatigue";
export const barbarianRageExhaustionId = "barbarian-hateful-rager-exhaustion";
export const isBarbarianRageId = (id) => id === hatefulRageId || id === deepwaterRageId;
export const barbarianRageAbilityBonus = (level) => level >= 20 ? 8 : level >= 11 ? 6 : level >= 1 ? 4 : 0;

export function normalizeBarbarianRage(value) {
  if (!Number.isSafeInteger(value?.roundsSpent) || value.roundsSpent < 1
    || !Number.isSafeInteger(value.extraRounds) || value.extraRounds < 0 || !Array.isArray(value.defeated)) return undefined;
  const defeated = [...new Set(value.defeated.slice(0, 250).flatMap((name) =>
    typeof name === "string" && name.trim() ? [name.trim().toLowerCase().slice(0, 60)] : []))];
  return {
    roundsSpent: Math.min(9999, value.roundsSpent),
    extraRounds: Math.min(defeated.length, value.extraRounds),
    defeated,
    ...(typeof value.canAttackOtherTargets === "boolean" ? { canAttackOtherTargets: value.canAttackOtherTargets } : {}),
    ...(value.roused === true ? { roused: true } : {}),
  };
}

export function endBarbarianRage(effects, rageId, tireless) {
  const rage = effects.find(({ id }) => id === rageId)?.barbarianRage;
  if (!rage) return effects;
  const remaining = effects.filter(({ id }) => id !== rageId);
  const { roused, roundsSpent } = rage;
  if (tireless && !roused) return remaining;
  return [...remaining.filter(({ id }) => id !== barbarianRageFatigueId && id !== barbarianRageExhaustionId), {
    id: roused ? barbarianRageExhaustionId : barbarianRageFatigueId,
    name: roused ? "Exhausted after Roused Anger" : "Fatigued after Rage",
    description: roused ? "Strength and Dexterity take a −6 penalty, and speed is halved."
      : "Strength and Dexterity take a −2 penalty. You cannot charge or start Rage.",
    target: "self",
    bonus: 0,
    roundsRemaining: Math.min(99999, (roused ? 100 : 2) * roundsSpent),
  }];
}
