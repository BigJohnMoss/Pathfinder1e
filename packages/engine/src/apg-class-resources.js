import { resolvedArchetypeResourceAdjustments } from "./archetype-resources.js";

const boundedLevel = (level) => Math.max(1, Math.min(20, Math.trunc(Number(level) || 1)));
const nonNegativeModifier = (modifier) => Math.max(0, Math.trunc(Number(modifier) || 0));
const barbarianRageRounds = (level, constitution, extra = 0) =>
  Math.max(0, 4 + Math.trunc(Number(constitution) || 0) + 2 * (level - 1) + nonNegativeModifier(extra));

export function apgClassResourceMaximums(classId, level, abilityModifiers = {}) {
  const classLevel = boundedLevel(level);
  switch (classId) {
    case "arcanist":
      return { consumeSpells: Math.max(1, nonNegativeModifier(abilityModifiers.charisma)) };
    case "alchemist":
      return { bombs: Math.max(1, classLevel + nonNegativeModifier(abilityModifiers.intelligence)) };
    case "barbarian":
      return { rageRounds: barbarianRageRounds(classLevel, abilityModifiers.constitution) };
    case "cavalier":
      return {
        challenges: Math.min(7, 1 + Math.floor((classLevel - 1) / 3)),
        tactician: classLevel >= 17 ? 3 : classLevel >= 9 ? 2 : 1
      };
    case "inquisitor":
      return {
        judgments: Math.min(7, 1 + Math.floor((classLevel - 1) / 3)),
        ...(classLevel >= 5 ? { baneRounds: classLevel } : {})
      };
    case "paladin":
      return { smiteEvil: Math.min(7, 1 + Math.floor((classLevel - 1) / 3)) };
    case "summoner":
      return {
        summonMonster: Math.max(1, 3 + Math.trunc(Number(abilityModifiers.charisma) || 0)),
        ...(classLevel >= 2 ? { bondSensesRounds: classLevel } : {}),
        ...(classLevel >= 6 ? { makersCall: 1 + Math.floor((classLevel - 6) / 4) } : {})
      };
    case "magus":
      return { arcanePool: Math.max(1, Math.floor(classLevel / 2) + nonNegativeModifier(abilityModifiers.intelligence)) };
    case "monk":
      return classLevel >= 4 ? { kiPool: Math.max(1, Math.floor(classLevel / 2) + nonNegativeModifier(abilityModifiers.wisdom)) } : {};
    case "gunslinger":
      return { grit: Math.max(1, nonNegativeModifier(abilityModifiers.wisdom)) };
    case "samurai":
      return { challenges: Math.min(7, 1 + Math.floor((classLevel - 1) / 3)), resolve: Math.max(1, Math.floor(classLevel / 2)) };
    case "brawler":
      return {
        martialFlexibility: 3 + Math.floor(classLevel / 2),
        ...(classLevel >= 4 ? { knockout: 1 + (classLevel >= 10 ? 1 : 0) + (classLevel >= 16 ? 1 : 0) } : {})
      };
    case "swashbuckler":
      return {
        panache: Math.max(1, nonNegativeModifier(abilityModifiers.charisma)),
        ...(classLevel >= 2 ? { charmedLife: 3 + Math.floor((classLevel - 2) / 4) } : {})
      };
    case "bloodrager":
      return { bloodrageRounds: Math.max(1, 4 + nonNegativeModifier(abilityModifiers.constitution) + 2 * (classLevel - 1)) };
    case "investigator":
      return { inspiration: Math.max(1, Math.floor(classLevel / 2) + nonNegativeModifier(abilityModifiers.intelligence)) };
    case "skald":
      return {
        ragingSongRounds: Math.max(1, 3 + nonNegativeModifier(abilityModifiers.charisma) + 2 * (classLevel - 1)),
        ...(classLevel >= 5 ? { spellKenning: classLevel >= 17 ? 3 : classLevel >= 11 ? 2 : 1 } : {})
      };
    case "warpriest":
      return {
        blessingUses: 3 + Math.floor(classLevel / 2),
        ...(classLevel >= 2 ? { fervor: Math.max(1, Math.floor(classLevel / 2) + nonNegativeModifier(abilityModifiers.wisdom)) } : {})
      };
    case "kineticist":
      return { burn: Math.max(1, 3 + nonNegativeModifier(abilityModifiers.constitution)) };
    case "medium":
      return { influence: 5 };
    case "mesmerist":
      return { mesmeristTrick: Math.max(1, 3 + nonNegativeModifier(abilityModifiers.charisma)) };
    case "occultist":
      return { mentalFocus: Math.max(1, classLevel + nonNegativeModifier(abilityModifiers.intelligence)) };
    case "psychic":
      return { phrenicPool: Math.max(1, Math.floor(classLevel / 2) + nonNegativeModifier(abilityModifiers.intelligence)) };
    case "spiritualist":
      return { bondedManifestation: Math.max(1, 3 + classLevel) };
    default:
      return {};
  }
}

export function applyArchetypeResourceAdjustments(maximums, archetypes, level, abilityModifiers = {}, context = {}) {
  const classLevel = boundedLevel(level);
  const startingMaximums = { ...maximums };
  if ("rageRounds" in startingMaximums) {
    const replacesRage = (archetypes ?? []).some((archetype) =>
      archetype.replacements?.some(({ featureIds, progressionKeys }) =>
        featureIds?.includes("rage-1") || progressionKeys?.includes("rage")));
    if (replacesRage) delete startingMaximums.rageRounds;
    else if (context.barbarianRage) startingMaximums.rageRounds = barbarianRageRounds(classLevel,
      context.barbarianRage.constitution, context.barbarianRage.extraRounds);
  }
  return (archetypes ?? []).flatMap(resolvedArchetypeResourceAdjustments).reduce((current, adjustment) => {
    if (!adjustment?.resourceId || classLevel < (adjustment.minimumLevel ?? 1) || (adjustment.requiredOptionId && !context.selectedOptionIds?.includes(adjustment.requiredOptionId))) return current;
    const effectiveClassLevel = adjustment.effectiveLevelClassIds?.length
      ? adjustment.effectiveLevelClassIds.reduce((total, classId, index) => total + Math.max(0, Math.trunc(context.classLevels?.[classId] ?? (classId === context.classId || (index === 0 && !context.classId) ? classLevel : 0))), 0)
      : classLevel;
    const progressionLevel = adjustment.advancementOptionId && context.selectedOptionIds?.includes(adjustment.advancementOptionId)
      ? boundedLevel(context.casterLevel ?? classLevel)
      : boundedLevel(effectiveClassLevel);
    const interval = Math.max(1, Math.trunc(adjustment.interval ?? 1));
    const intervals = Math.floor((progressionLevel - (adjustment.minimumLevel ?? 1)) / interval);
    const rageContext = adjustment.resourceId === "rageRounds" ? context.barbarianRage : undefined;
    const abilityModifier = adjustment.abilityModifier === "constitution" && rageContext
      ? rageContext.constitution : abilityModifiers[adjustment.abilityModifier];
    const modifier = Math.trunc(Number(abilityModifier) || 0);
    const abilityBonus = (adjustment.signedAbilityModifier ? modifier : Math.max(0, modifier)) * (adjustment.abilityMultiplier ?? 1);
    const tableMaximum = adjustment.maximumByLevel?.filter(entry => entry.level <= progressionLevel).sort((left, right) => left.level - right.level).at(-1)?.maximum;
    const base = adjustment.baseByLevel?.findLast((step) => step.level <= progressionLevel)?.base ?? adjustment.base;
    const bonusUses = (adjustment.bonusUseOptionIds ?? []).filter((id) => context.selectedOptionIds?.includes(id)).length
      + (rageContext && adjustment.operation !== "add" ? nonNegativeModifier(rageContext.extraRounds) : 0);
    const calculated = Math.max(
      adjustment.minimum ?? 0,
      Math.min(
        adjustment.maximum ?? Number.MAX_SAFE_INTEGER,
        (tableMaximum ?? (base +
          (adjustment.levelDivisor ? Math.floor(progressionLevel / adjustment.levelDivisor) : adjustment.levelMultiplier ? progressionLevel * adjustment.levelMultiplier : intervals * (adjustment.perInterval ?? 0)) +
          abilityBonus)) + bonusUses,
      ),
    );
    const previous = current[adjustment.resourceId] ?? 0;
    return {
      ...current,
      [adjustment.resourceId]: adjustment.operation === "add" ? previous + calculated : calculated,
    };
  }, startingMaximums);
}

export function normalizeClassResourceUses(uses, maximums) {
  if (!uses || typeof uses !== "object" || Array.isArray(uses)) return {};
  return Object.fromEntries(Object.entries(maximums).map(([resourceId, maximum]) => {
    const value = Number.isInteger(uses[resourceId]) ? uses[resourceId] : 0;
    return [resourceId, Math.max(0, Math.min(maximum, value))];
  }));
}

export function normalizeClassResourcesByClass(usesByClass, classLevels, abilityModifiers = {}, archetypesByClass = {}, contextsByClass = {}) {
  if (!usesByClass || typeof usesByClass !== "object" || Array.isArray(usesByClass)) return {};
  return Object.fromEntries(classLevels.flatMap(({ classId, level }) => {
    const maximums = applyArchetypeResourceAdjustments(apgClassResourceMaximums(classId, level, abilityModifiers), archetypesByClass[classId], level, abilityModifiers, contextsByClass[classId]);
    return Object.keys(maximums).length > 0
      ? [[classId, normalizeClassResourceUses(usesByClass[classId], maximums)]]
      : [];
  }));
}
