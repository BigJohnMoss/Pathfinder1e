export const hatefulRageId = "barbarian-hateful-rager-rage";
export const hatefulRageFatigueId = "barbarian-hateful-rager-fatigue";
export const hatefulRageAbilityBonus = (level) => level >= 20 ? 8 : level >= 11 ? 6 : level >= 1 ? 4 : 0;

export function normalizeHatefulRage(value) {
  if (!Number.isSafeInteger(value?.roundsSpent) || value.roundsSpent < 1
    || !Number.isSafeInteger(value.extraRounds) || value.extraRounds < 0 || !Array.isArray(value.defeated)) return undefined;
  const defeated = [...new Set(value.defeated.slice(0, 250).flatMap((name) =>
    typeof name === "string" && name.trim() ? [name.trim().toLowerCase().slice(0, 60)] : []))];
  return {
    roundsSpent: Math.min(9999, value.roundsSpent),
    extraRounds: Math.min(defeated.length, value.extraRounds),
    defeated,
  };
}

export function endHatefulRage(effects, tireless) {
  const rage = effects.find(({ id }) => id === hatefulRageId);
  if (!rage?.hatefulRage) return effects;
  const remaining = effects.filter(({ id }) => id !== hatefulRageId);
  if (tireless) return remaining;
  return [...remaining.filter(({ id }) => id !== hatefulRageFatigueId), {
    id: hatefulRageFatigueId,
    name: "Fatigued after Rage",
    description: "Strength and Dexterity take a −2 penalty. You cannot charge or start Rage.",
    target: "self",
    bonus: 0,
    roundsRemaining: 2 * rage.hatefulRage.roundsSpent,
  }];
}
