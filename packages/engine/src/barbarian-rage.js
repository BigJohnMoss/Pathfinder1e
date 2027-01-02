import { roundsPerMinute } from "./resist-energy.js";
import { endGiantBaiterTargets } from "./giant-baiter.js";
import { giantUnderfootId } from "./giant-underfoot.js";
import { shortenScarredDuration } from "./scarred-tolerance.js";

export const controlledRageId = "barbarian-urban-controlled-rage";
export const controlledRageAbilities = ["strength", "dexterity", "constitution"];
export const dreadnoughtRageId = "barbarian-dreadnought-rage";
export const deadCalmCooldownId = "barbarian-dreadnought-cooldown";
export const ordinaryRageId = "barbarian-rage";
export const hatefulRageId = "barbarian-hateful-rager-rage";
export const deepwaterRageId = "barbarian-deepwater-rager-rage";
export const barbarianRageFatigueId = "barbarian-hateful-rager-fatigue";
export const barbarianRageExhaustionId = "barbarian-hateful-rager-exhaustion";
export const ragingDrunkNauseaId = "barbarian-raging-drunk-nausea";
export const ragingDrunkMoveId = "barbarian-raging-drunk-move";
export const giveMeFireRoundId = "barbarian-shoanti-burn-rider-give-me-fire";
export const flameRunnerRoundId = "barbarian-shoanti-burn-rider-flame-runner";
export const cinderDanceStaggeredId = "barbarian-shoanti-burn-rider-cinder-dance";
export const ferociousBeastFatiguePrefix = "ferocious-beast-fatigue-";
export const ferociousBeastFatigueId = (companionId) => (ferociousBeastFatiguePrefix + companionId).slice(0, 80);

export function barbarianRageRoundCost({ titanic, ferociousBeast } = {}) {
  return 1 + Number(Boolean(titanic)) + (ferociousBeast ? (ferociousBeast.adjacent ? 1 : 2) : 0);
}
export const isBarbarianRageId = (id) => id === ordinaryRageId || id === hatefulRageId || id === deepwaterRageId || id === dreadnoughtRageId || id === controlledRageId;
export function barbarianRageAbilityBonus(level, features = []) {
  if (level >= 20 && features.some(({ id }) => id === "mighty-rage-20")) return 8;
  if (level >= 11 && features.some(({ id }) => id === "greater-rage-11")) return 6;
  return level >= 1 ? 4 : 0;
}

export function controlledRageAllocations(bonus) {
  if (![4, 6, 8].includes(bonus)) return [];
  const allocations = [];
  for (let strength = bonus; strength >= 0; strength -= 2) {
    for (let dexterity = bonus - strength; dexterity >= 0; dexterity -= 2) {
      allocations.push({ strength, dexterity, constitution: bonus - strength - dexterity });
    }
  }
  return allocations;
}

export function limitControlledRageAllocation(allocation, bonus) {
  if (!allocation) return { strength: bonus, dexterity: 0, constitution: 0 };
  const strength = Math.min(allocation.strength, bonus);
  const dexterity = Math.min(allocation.dexterity, bonus - strength);
  const constitution = Math.min(allocation.constitution, bonus - strength - dexterity);
  return { strength, dexterity, constitution };
}

function normalizeControlledRageAllocation(value) {
  if (!value || !controlledRageAbilities.every((ability) => Number.isInteger(value[ability])
    && value[ability] >= 0 && value[ability] <= 8 && value[ability] % 2 === 0)) return undefined;
  const { strength, dexterity, constitution } = value;
  return [4, 6, 8].includes(strength + dexterity + constitution) ? { strength, dexterity, constitution } : undefined;
}

export function normalizeBarbarianRage(value) {
  if (!Number.isSafeInteger(value?.roundsSpent) || value.roundsSpent < 1
    || !Number.isSafeInteger(value.extraRounds) || value.extraRounds < 0 || !Array.isArray(value.defeated)) return undefined;
  const tacticianFeats = Array.isArray(value.tacticianFeats) ? [...new Set(value.tacticianFeats.filter((id) =>
    typeof id === "string" && /^[a-z0-9-]{1,100}$/.test(id)))].slice(0, 3) : [];
  const defeated = [...new Set(value.defeated.slice(0, 250).flatMap((name) =>
    typeof name === "string" && name.trim() ? [name.trim().toLowerCase().slice(0, 60)] : []))];
  const controlledAllocation = normalizeControlledRageAllocation(value.controlledAllocation);
  const ferociousBeast = value.ferociousBeast;
  return {
    roundsSpent: Math.min(9999, value.roundsSpent),
    extraRounds: Math.min(defeated.length, value.extraRounds),
    defeated,
    ...(tacticianFeats.length ? { tacticianFeats } : {}),
    ...(controlledAllocation ? { controlledAllocation } : {}),
    ...(typeof value.canAttackOtherTargets === "boolean" ? { canAttackOtherTargets: value.canAttackOtherTargets } : {}),
    ...(value.roused === true ? { roused: true } : {}),
    ...(value.sympathetic === true ? { sympathetic: true } : {}),
    ...(value.brutePaidDaily === true ? { brutePaidDaily: true } : {}),
    ...(value.flameRunnerSpent === true ? { flameRunnerSpent: true } : {}),
    ...(value.titanic === true ? { titanic: true } : {}),
    ...(typeof ferociousBeast?.companionId === "string" && /^[a-z0-9][a-z0-9-]{0,99}$/.test(ferociousBeast.companionId)
      ? { ferociousBeast: { companionId: ferociousBeast.companionId, adjacent: ferociousBeast.adjacent === true } } : {}),
    ...(Number.isSafeInteger(value.bruteDrinks) && value.bruteDrinks > 0
      ? { bruteDrinks: Math.min(9999, value.bruteDrinks, value.roundsSpent) } : {}),
  };
}

export function endBarbarianRage(effects, rageId, tireless, internalFortitude = false, instantDispassion = false, scarredTolerance = false) {
  const rage = effects.find(({ id }) => id === rageId)?.barbarianRage;
  if (!rage) return effects;
  const remaining = endGiantBaiterTargets(effects.filter(({ id }) => id !== rageId))
    .map((effect) => effect.id === giantUnderfootId ? { ...effect, giantUnderfoot: undefined } : effect);
  const { roused, roundsSpent, bruteDrinks, titanic } = rage;
  if (bruteDrinks && !internalFortitude) {
    const existing = remaining.findIndex(({ id }) => id === ragingDrunkNauseaId);
    const nausea = {
      id: ragingDrunkNauseaId, name: "Nauseated after Raging Drunk", target: "self", bonus: 0,
      roundsRemaining: Math.max(bruteDrinks, remaining[existing]?.roundsRemaining ?? 0),
      description: "You can take only one move action each turn.",
    };
    if (existing < 0) remaining.push(nausea);
    else remaining[existing] = nausea;
  }
  if (rageId === dreadnoughtRageId && !instantDispassion && !remaining.some(({ id }) => id === deadCalmCooldownId)) {
    remaining.push({
      id: deadCalmCooldownId, name: "Dead Calm recovery", target: "self", bonus: 0,
      roundsRemaining: roundsPerMinute, description: "Wait one minute before entering Dead Calm again.",
    });
  }
  if (rage.ferociousBeast && !tireless) {
    const id = ferociousBeastFatigueId(rage.ferociousBeast.companionId);
    const existing = remaining.findIndex((effect) => effect.id === id);
    const fatigue = {
      id, name: "Fatigued after Ferocious Beast", target: "allies", bonus: 0,
      roundsRemaining: Math.max(remaining[existing]?.roundsRemaining ?? 0, Math.min(99999, 2 * roundsSpent)),
      description: "The animal companion takes a −2 penalty to Strength and Dexterity and cannot run or charge.",
    };
    if (existing < 0) remaining.push(fatigue);
    else remaining[existing] = fatigue;
  }
  const exhausted = roused || titanic;
  if ((tireless || rageId === dreadnoughtRageId) && !exhausted) return remaining;
  const fatigueDuration = (roused ? 100 : 2) * roundsSpent;
  return [...remaining.filter(({ id }) => id !== barbarianRageFatigueId && id !== barbarianRageExhaustionId), {
    id: exhausted ? barbarianRageExhaustionId : barbarianRageFatigueId,
    name: roused ? "Exhausted after Roused Anger" : titanic ? "Exhausted after Titanic Rage" : "Fatigued after Rage",
    description: exhausted ? "Strength and Dexterity take a −6 penalty, and speed is halved."
      : "Strength and Dexterity take a −2 penalty. You cannot charge or start Rage.",
    target: "self",
    bonus: 0,
    roundsRemaining: Math.min(99999, scarredTolerance ? shortenScarredDuration(fatigueDuration) : fatigueDuration),
  }];
}
