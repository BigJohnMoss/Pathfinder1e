import { alignmentsWithinOneStep } from "./cleric-alignment.js";
import { normalizeResistEnergy } from "./resist-energy.js";
import { normalizeRacialSpellLikeUses } from "./racial-spell-like-abilities.js";
import { normalizeCompanionState } from "./companions.js";
import { normalizeSpiritMagicUses } from "./shaman-spirit-magic.js";
import { archetypeCompanionEffectiveLevel, inferArchetypeCompanionGrants, inferredArchetypeCompanionGrantDetails, resolvedArchetypeCompanionGrants } from "./archetype-companions.js";
import { inferArchetypeResourceAdjustments, resolvedArchetypeResourceAdjustments } from "./archetype-resources.js";
import { inferArchetypeTemporaryHitPointActions, inferredArchetypeTemporaryHitPointActionDetails } from "./archetype-temporary-hit-points.js";
import { inferArchetypeRerollActions, inferredArchetypeRerollActionDetails } from "./archetype-rerolls.js";
import { inferArchetypeSpellLikeAbilityActions, inferredArchetypeSpellLikeAbilityDetails } from "./archetype-spell-like-abilities.js";
import { inferArchetypeResourceSpellActions, inferredArchetypeResourceSpellActionDetails } from "./archetype-resource-spells.js";
import { inferArchetypeResourceActions, inferredArchetypeResourceActionDetails } from "./archetype-resource-actions.js";
import { inferArchetypeTimedEffectActions, inferredArchetypeTimedEffectActionDetails } from "./archetype-timed-effects.js";
import { inferArchetypeChannelEnergyActions, inferredArchetypeChannelEnergyActionDetails } from "./archetype-channel-energy.js";
import { inferArchetypeResourceDamageActions, inferredArchetypeResourceDamageActionDetails } from "./archetype-resource-damage.js";
import { inferArchetypeSaveEffectActions, inferredArchetypeSaveEffectActionDetails } from "./archetype-save-effects.js";
import { inferArchetypePassiveTeamworkSharings, inferArchetypeTeamworkSharingActions, inferredArchetypeTeamworkSharingDetails } from "./archetype-teamwork-sharing.js";
import { inferArchetypeMartialFlexibilityActions, inferredArchetypeMartialFlexibilityDetails } from "./archetype-martial-flexibility.js";
import { inferArchetypeRemovesSpellcasting, inferArchetypeSpellcastingAbility, inferArchetypeSpellcastingProfile, inferArchetypeSpellcastingProgression, inferredArchetypeSpellcastingAbilityDetails, inferredArchetypeSpellcastingRemovalDetails } from "./archetype-spellcasting.js";
import { inferArchetypeSpellAdditions, inferredArchetypeSpellAdditionDetails } from "./archetype-spell-additions.js";
import { inferArchetypeSpellAccess, inferredArchetypeSpellAccessDetails } from "./archetype-spell-access.js";
import { archetypeSpellModifiers, inferArchetypeSpellModifiers, inferredArchetypeSpellModifierDetails } from "./archetype-spell-modifiers.js";
import { spellHasDescriptor } from "./spell-modifiers.js";
import { archetypeWildEmpathyChecks, inferArchetypeWildEmpathyAdjustments, inferredArchetypeWildEmpathyDetails } from "./archetype-wild-empathy.js";
import { inferArchetypeReplacementFeatureIds } from "./archetype-replacements.js";
import { archetypeSkillAbilityOverrides, effectiveArchetypeSkillAbility, inferArchetypeSkillAbilityOverrides } from "./archetype-skill-abilities.js";
import { inferArchetypeFeatAlternatives, inferArchetypeFeatChoices, inferArchetypeGrantedFeats, inferredArchetypeFeatAlternativeDetails, inferredArchetypeFeatChoiceDetails, inferredArchetypeGrantedFeatDetails } from "./archetype-feats.js";
import { archetypeSkillBonusAdjustments, inferredArchetypeSkillBonusDetails, inferArchetypeSkillBonusAdjustments } from "./archetype-skills.js";
import { archetypeInitiativeBonusAdjustments, archetypeReplacementBoilerplate, archetypeRuleSentences, inferredArchetypeInitiativeBonusDetails, inferArchetypeInitiativeBonusAdjustments } from "./archetype-initiative.js";
import { archetypeSaveBonusAdjustments, inferredArchetypeSaveBonusDetails, inferArchetypeSaveBonusAdjustments } from "./archetype-saves.js";
import { archetypeCombatModifierAdjustments, inferredArchetypeCombatModifierDetails, inferArchetypeCombatModifierAdjustments } from "./archetype-combat.js";
import { archetypeSenseAdjustments, inferredArchetypeSenseDetails, inferArchetypeSenseAdjustments } from "./archetype-senses.js";
import { archetypeLandSpeedAdjustments, inferredArchetypeLandSpeedDetails, inferArchetypeLandSpeedAdjustments } from "./archetype-movement.js";
import { archetypeDefenseAdjustments, archetypeDefenses, inferredArchetypeDefenseDetails, inferArchetypeDefenseAdjustments } from "./archetype-defenses.js";
import { archetypeArmorConditionedBenefits, inferredArchetypeArmorConditionedDefenseDetails } from "./archetype-armor-conditioned-defense.js";
import { archetypeWeaponProficiencyRules, inferredArchetypeWeaponProficiencyRuleDetails } from "./archetype-weapon-proficiencies.js";
import { archetypeFixedOptionGrantDetails, fixedOptionIdsThroughLevel } from "./archetype-fixed-options.js";
import { archetypeDeedRules, inferredArchetypeDeedRuleDetails, namedDeeds } from "./archetype-deeds.js";
import { archetypePerformanceRules, inferredArchetypePerformanceRuleDetails, namedPerformances } from "./archetype-performances.js";
import { archetypeSkillCheckRules, inferredArchetypeSkillCheckDetails, inferArchetypeSkillCheckRules } from "./archetype-skill-checks.js";
import { archetypeAbilityScoreAdjustments, inferredArchetypeAbilityScoreDetails, inferArchetypeAbilityScoreAdjustments } from "./archetype-abilities.js";
import { characterAlignmentLabel, characterAlignments, inferArchetypeAllowedAlignments, inferredArchetypeAlignmentDetails } from "./archetype-alignment.js";
import { characterPrecisionDamageRules, inferArchetypePrecisionDamageAdjustments, inferredArchetypePrecisionDamageDetails, precisionDamageAtLevel } from "./archetype-precision-damage.js";
import { calculateFavoredTerrainBonuses, inferArchetypeFavoredTerrainChoices, inferredArchetypeFavoredTerrainChoiceDetails } from "./archetype-favored-terrain.js";
import { inferArchetypeFavoredEnemyChoices, inferredArchetypeFavoredEnemyChoiceDetails } from "./archetype-favored-enemy.js";
import { drunkenRageStateId, drunkenSwingId, normalizeDrunkenRage } from "./drunken-rage.js";
import { isBarbarianRageId, normalizeBarbarianRage } from "./barbarian-rage.js";
import { isHeldBreathEffect, normalizeDeepwaterBreath } from "./deepwater-breath.js";
import { normalizeSharptoothBleed, sharptoothBleedPrefix } from "./sharptooth-bleed.js";
import { hideFromConstructsId, normalizeConstructDetection } from "./hide-from-constructs.js";
import { giantBaiterEffectId, normalizeGiantBaiter } from "./giant-baiter.js";
import { giantUnderfootId, normalizeGiantUnderfoot } from "./giant-underfoot.js";
import { isScarredCondition, normalizeScarredToleranceSave } from "./scarred-tolerance.js";
import { improvisedWeaponPrefix, normalizeImprovisedWeapon } from "./improvised-weapon.js";
import { inferArchetypeNatureBondRules, inferredArchetypeNatureBondDetails } from "./archetype-nature-bond.js";
import { inferArchetypeOmissions, inferredArchetypeOmissionDetails } from "./archetype-omissions.js";
export { animalCompanionProgression, familiarProgression, normalizeCompanionState } from "./companions.js";
export { archetypeCompanionEffectiveLevel, inferArchetypeCompanionGrants, inferredArchetypeCompanionGrantDetails, resolvedArchetypeCompanionGrants };
export { eidolonProgression } from "./eidolon.js";
export { drakeCompanionProgression } from "./drake.js";
export { phantomFocusDetails, phantomProgression } from "./phantom.js";
export { confirmCriticalThreat, parseCriticalThreatRange, parseDiceExpression, resolveAttackRoll, resolveCombatManeuver, rollD20Check, rollDice, rollDiceExpression } from "./dice.js";
export { monkFlurryAttackOffsets } from "./monk-flurry.js";
export { inferArchetypeResourceAdjustments };
export { resolvedArchetypeResourceAdjustments };
export { inferArchetypeTemporaryHitPointActions };
export { inferArchetypeRerollActions };
export { inferArchetypeSpellLikeAbilityActions };
export { inferArchetypeResourceSpellActions };
export { inferArchetypeResourceActions };
export { inferArchetypeTimedEffectActions };
export { inferArchetypeChannelEnergyActions };
export { inferArchetypeResourceDamageActions };
export { inferArchetypeSaveEffectActions };
export { inferArchetypePassiveTeamworkSharings, inferArchetypeTeamworkSharingActions, inferArchetypeMartialFlexibilityActions };
export { inferArchetypeSpellcastingAbility };
export { inferArchetypeSpellcastingProfile };
export { inferArchetypeSpellcastingProgression };
export { inferArchetypeRemovesSpellcasting, inferredArchetypeSpellcastingRemovalDetails };
export { inferArchetypeSpellAdditions };
export { archetypeSkillAbilityOverrides, effectiveArchetypeSkillAbility, inferArchetypeSkillAbilityOverrides };
export { inferArchetypeGrantedFeats };
export { inferArchetypeFeatChoices };
export { inferredArchetypeFeatChoiceDetails };
export { inferArchetypeFeatAlternatives };
export { inferredArchetypeFeatAlternativeDetails };
export { archetypeSkillBonusAdjustments, inferArchetypeSkillBonusAdjustments };
export { archetypeInitiativeBonusAdjustments, inferArchetypeInitiativeBonusAdjustments };
export { archetypeSaveBonusAdjustments, inferArchetypeSaveBonusAdjustments };
export { archetypeCombatModifierAdjustments, inferArchetypeCombatModifierAdjustments };
export { archetypeSenseAdjustments, inferArchetypeSenseAdjustments };
export { archetypeLandSpeedAdjustments, inferArchetypeLandSpeedAdjustments };
export { archetypeArmorConditionedBenefits, archetypeDefenseAdjustments, archetypeDefenses, inferArchetypeDefenseAdjustments };
export { archetypeWeaponProficiencyRules };
export { fixedOptionIdsThroughLevel };
export { archetypeDeedRules, namedDeeds };
export { archetypePerformanceRules, namedPerformances };
export { archetypeSkillCheckRules, inferArchetypeSkillCheckRules };
export { archetypeAbilityScoreAdjustments, inferArchetypeAbilityScoreAdjustments };
export { characterAlignmentLabel, characterAlignments, inferArchetypeAllowedAlignments };
export { characterPrecisionDamageRules, inferArchetypePrecisionDamageAdjustments, precisionDamageAtLevel };
export { calculateFavoredTerrainBonuses, inferArchetypeFavoredTerrainChoices, inferredArchetypeFavoredTerrainChoiceDetails };
export { inferArchetypeFavoredEnemyChoices, inferredArchetypeFavoredEnemyChoiceDetails };
export { inferArchetypeNatureBondRules, inferredArchetypeNatureBondDetails };
export { inferArchetypeOmissions, inferredArchetypeOmissionDetails };
export { extendedSpellDuration, isPersonalRangeSpell, isTransmutationSpell, spellHasDescriptor, spellHasSchool } from "./spell-modifiers.js";
export { inferArchetypeSpellAccess, inferredArchetypeSpellAccessDetails } from "./archetype-spell-access.js";
export { archetypeSpellModifiers, inferArchetypeSpellModifiers, inferredArchetypeSpellModifierDetails } from "./archetype-spell-modifiers.js";
export { archetypeWildEmpathyChecks, inferArchetypeWildEmpathyAdjustments, inferredArchetypeWildEmpathyDetails } from "./archetype-wild-empathy.js";
export { inferArchetypeReplacementFeatureIds } from "./archetype-replacements.js";

export const adjustedCompanionLevel = (level, adjustment) => Math.max(
  adjustment.minimumEffectiveLevel ?? 1,
  Math.floor(level * adjustment.multiplier) + (adjustment.levelAdjustment ?? 0),
);

export function baseAttackBonus(progression, level) {
  assertLevel(level);
  if (progression === "full") return level;
  if (progression === "three-quarters") return Math.floor(level * 0.75);
  if (progression === "half") return Math.floor(level * 0.5);
  throw new Error(`Unknown BAB progression: ${progression}`);
}

export function savingThrow(progression, level) {
  assertLevel(level);
  if (progression === "good") return 2 + Math.floor(level / 2);
  if (progression === "poor") return Math.floor(level / 3);
  throw new Error(`Unknown save progression: ${progression}`);
}

function assertClassLevel(characterClass, level) {
  assertLevel(level);
  const maximumLevel = characterClass.maximumLevel ?? 20;
  if (level > maximumLevel)
    throw new RangeError(
      `${characterClass.name ?? "Class"} has a maximum level of ${maximumLevel}.`,
    );
}

export function classBaseAttackBonus(characterClass, level) {
  assertClassLevel(characterClass, level);
  return (
    characterClass.baseAttackBonusByLevel?.[level - 1] ??
    baseAttackBonus(characterClass.babProgression, level)
  );
}

export function classSavingThrow(characterClass, save, level) {
  assertClassLevel(characterClass, level);
  return (
    characterClass.savesByLevel?.[level - 1]?.[save] ??
    savingThrow(characterClass.saves[save], level)
  );
}

const divineSpellcastingClassIds = new Set([
  "cleric",
  "druid",
  "oracle",
  "paladin",
  "ranger",
]);

export function spellcastingTradition(characterClass) {
  if (!characterClass?.spellcasting) return null;
  return (
    characterClass.spellcasting.tradition ??
    (divineSpellcastingClassIds.has(characterClass.id) ? "divine" : "arcane")
  );
}

export function effectiveSpellcastingLevels(
  classes,
  classLevels,
  prestigeTargets = {},
) {
  const classesById = new Map(
    classes.map((characterClass) => [characterClass.id, characterClass]),
  );
  const levels = Object.fromEntries(
    classLevels.flatMap((entry) =>
      classesById.get(entry.classId)?.spellcasting
        ? [[entry.classId, entry.level]]
        : [],
    ),
  );
  for (const entry of classLevels) {
    const prestigeClass = classesById.get(entry.classId);
    const advancement = prestigeClass?.spellcastingAdvancement;
    if (!advancement) continue;
    const amount = advancement.levels.filter(
      (level) => level <= entry.level,
    ).length;
    if (amount === 0) continue;
    const eligible = classLevels
      .map((candidate) => candidate.classId)
      .filter((classId) => {
        if (classId === entry.classId) return false;
        const tradition = spellcastingTradition(classesById.get(classId));
        return (
          tradition &&
          (advancement.tradition === "any" ||
            advancement.tradition === tradition)
        );
      });
    const targetCount = advancement.targetCount ?? 1;
    const requested = Array.isArray(prestigeTargets[entry.classId])
      ? prestigeTargets[entry.classId]
      : [];
    const targets = advancement.targetTraditions
      ? advancement.targetTraditions
          .flatMap((requiredTradition, targetIndex) => {
            const candidates = eligible.filter(
              (classId) =>
                spellcastingTradition(classesById.get(classId)) ===
                requiredTradition,
            );
            const requestedClassId = requested[targetIndex];
            if (requestedClassId && candidates.includes(requestedClassId))
              return [requestedClassId];
            return candidates.length === 1 ? [candidates[0]] : [];
          })
          .filter(
            (classId, index, selected) => selected.indexOf(classId) === index,
          )
      : [
          ...new Set(requested.filter((classId) => eligible.includes(classId))),
        ].slice(0, targetCount);
    if (
      !advancement.targetTraditions &&
      targets.length === 0 &&
      eligible.length === targetCount
    )
      targets.push(...eligible);
    for (const classId of targets)
      levels[classId] = Math.min(20, (levels[classId] ?? 0) + amount);
  }
  return levels;
}

export function abilityModifier(score) {
  if (!Number.isInteger(score) || score < 1)
    throw new RangeError("Ability score must be a positive integer.");
  return Math.floor((score - 10) / 2);
}

export const abilityNames = [
  "strength",
  "dexterity",
  "constitution",
  "intelligence",
  "wisdom",
  "charisma",
];
const pointBuyCosts = {
  7: -4,
  8: -2,
  9: -1,
  10: 0,
  11: 1,
  12: 2,
  13: 3,
  14: 5,
  15: 7,
  16: 10,
  17: 13,
  18: 17,
};

export function abilityScorePointCost(score) {
  if (!Number.isInteger(score) || pointBuyCosts[score] === undefined)
    throw new RangeError(
      "Point-buy ability score must be an integer from 7 to 18.",
    );
  return pointBuyCosts[score];
}

export function pointBuySummary(abilities, budget = 15) {
  if (![10, 15, 20, 25].includes(budget))
    throw new RangeError("Point-buy budget must be 10, 15, 20, or 25.");
  const spent = abilityNames.reduce(
    (total, ability) => total + abilityScorePointCost(abilities[ability]),
    0,
  );
  return { budget, spent, remaining: budget - spent, valid: spent <= budget };
}

export function abilityBoostCount(level) {
  assertLevel(level);
  return Math.floor(level / 4);
}

export function normalizeAbilityBoosts(boosts, level) {
  const count = abilityBoostCount(level);
  return Array.isArray(boosts)
    ? boosts.filter((ability) => abilityNames.includes(ability)).slice(0, count)
    : [];
}

export function abilityModifiers(abilities) {
  return Object.fromEntries(
    abilityNames.map((name) => [name, abilityModifier(abilities[name])]),
  );
}

const combatSizeModifiers = { fine: 8, diminutive: 4, tiny: 2, small: 1, medium: 0, large: -1, huge: -2, gargantuan: -4, colossal: -8 };
export const creatureSizes = Object.freeze(Object.keys(combatSizeModifiers));

export function combatManeuverSize(size, extraCategories = 0, targetCategories = 1) {
  const found = creatureSizes.indexOf(size.toLowerCase());
  const current = found === -1 ? creatureSizes.indexOf("medium") : found;
  const largest = creatureSizes.length - 1;
  const effective = Math.min(largest, current + Math.max(0, Math.trunc(extraCategories)));
  const effectiveSize = creatureSizes[effective];
  return {
    effectiveSize,
    largestTarget: creatureSizes[Math.min(largest, effective + Math.max(0, Math.trunc(targetCategories)))],
    sizeBonus: combatSizeModifiers[creatureSizes[current]] - combatSizeModifiers[effectiveSize],
  };
}

export function combatSizeModifier(size) {
  const key = size.toLowerCase();
  return Object.hasOwn(combatSizeModifiers, key) ? combatSizeModifiers[key] : 0;
}

export function combatManeuverAbilityModifier(modifiers, size, agile = false) {
  return agile || ["fine", "diminutive", "tiny"].includes(size.toLowerCase())
    ? modifiers.dexterity
    : modifiers.strength;
}

export function characterCombatStats(characterClass, level, abilities, size = "medium") {
  assertClassLevel(characterClass, level);
  const modifiers = abilityModifiers(abilities);
  const bab = classBaseAttackBonus(characterClass, level);
  const sizeModifier = combatSizeModifier(size);
  const maneuverAbility = combatManeuverAbilityModifier(modifiers, size);
  const baseSaves = Object.fromEntries(
    Object.keys(characterClass.saves).map((save) => [
      save,
      classSavingThrow(characterClass, save, level),
    ]),
  );
  return {
    abilityModifiers: modifiers,
    baseAttackBonus: bab,
    saves: {
      fortitude: baseSaves.fortitude + modifiers.constitution,
      reflex: baseSaves.reflex + modifiers.dexterity,
      will: baseSaves.will + modifiers.wisdom,
    },
    initiative: modifiers.dexterity,
    armorClass: {
      normal: 10 + modifiers.dexterity + sizeModifier,
      touch: 10 + modifiers.dexterity + sizeModifier,
      flatFooted: 10 + Math.min(0, modifiers.dexterity) + sizeModifier,
    },
    combatManeuverBonus: bab + maneuverAbility - sizeModifier,
    combatManeuverDefense: 10 + bab + modifiers.strength + modifiers.dexterity - sizeModifier,
    averageHitPoints: averageHitPoints(
      characterClass.hitDie,
      level,
      modifiers.constitution,
    ),
  };
}

export function averageHitPoints(hitDie, level, constitutionModifier = 0) {
  assertLevel(level);
  if (!Number.isInteger(hitDie) || ![6, 8, 10, 12].includes(hitDie))
    throw new RangeError("Hit Die must be d6, d8, d10, or d12.");
  if (!Number.isInteger(constitutionModifier))
    throw new RangeError("Constitution modifier must be an integer.");
  const laterLevelGain = Math.max(
    1,
    Math.floor(hitDie / 2) + 1 + constitutionModifier,
  );
  return (
    Math.max(1, hitDie + constitutionModifier) + (level - 1) * laterLevelGain
  );
}

export function multiclassAverageHitPoints(
  classes,
  classLevels,
  constitutionModifier = 0,
) {
  if (
    !Array.isArray(classes) ||
    !Array.isArray(classLevels) ||
    classLevels.length === 0 ||
    !Number.isInteger(constitutionModifier)
  ) {
    throw new RangeError(
      "Valid class levels and a Constitution modifier are required.",
    );
  }
  const classesById = new Map(
    classes.map((characterClass) => [characterClass.id, characterClass]),
  );
  let firstCharacterLevel = true;
  return classLevels.reduce((total, entry) => {
    const characterClass = classesById.get(entry?.classId);
    if (!characterClass || !Number.isInteger(entry.level) || entry.level < 1)
      throw new RangeError("Each class level entry must be valid.");
    const laterLevelGain = Math.max(
      1,
      Math.floor(characterClass.hitDie / 2) + 1 + constitutionModifier,
    );
    const classHitPoints = firstCharacterLevel
      ? Math.max(1, characterClass.hitDie + constitutionModifier) +
        (entry.level - 1) * laterLevelGain
      : entry.level * laterLevelGain;
    firstCharacterLevel = false;
    return total + classHitPoints;
  }, 0);
}

const maximumLoads = [
  10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 115, 130, 150, 175, 200,
  230, 260, 300, 350, 400, 460, 520, 600, 700, 800, 920, 1040, 1200, 1400,
];
const bipedalLoadMultipliers = { fine: 1 / 8, diminutive: 1 / 4, tiny: 1 / 2, small: 3 / 4, medium: 1, large: 2, huge: 4, gargantuan: 8, colossal: 16 };

export function carryingCapacity(strength, size = "medium") {
  if (!Number.isInteger(strength) || strength < 1)
    throw new RangeError("Strength must be a positive integer.");
  const multiplier = Math.pow(4, Math.floor(Math.max(0, strength - 20) / 10));
  const tableStrength = strength <= 29 ? strength : 20 + ((strength - 20) % 10);
  const maximum = maximumLoads[tableStrength - 1];
  const key = size.toLowerCase();
  const sizeMultiplier = Object.hasOwn(bipedalLoadMultipliers, key) ? bipedalLoadMultipliers[key] : 1;
  const scale = multiplier * sizeMultiplier;
  return {
    light: Math.floor(maximum / 3) * scale,
    medium: Math.floor(maximum * 2 / 3) * scale,
    heavy: maximum * scale,
  };
}

export function encumbrance(strength, items, size = "medium") {
  const capacity = carryingCapacity(strength, size);
  const carriedWeight = items.reduce(
    (total, item) => total + item.weight * item.quantity,
    0,
  );
  const load =
    carriedWeight <= capacity.light
      ? "light"
      : carriedWeight <= capacity.medium
        ? "medium"
        : carriedWeight <= capacity.heavy
          ? "heavy"
          : "overloaded";
  return { carriedWeight, capacity, load };
}

const archetypeLevel = (archetype, classLevels = {}) =>
  Math.max(0, Number(classLevels?.[archetype?.classId]) || 0);

const adjustmentAppliesAtLevel = (adjustment, level) =>
  level >= (adjustment.minimumLevel ?? 1) &&
  (adjustment.maximumLevel === undefined || level <= adjustment.maximumLevel);

const adjustmentBonusAtLevel = (adjustment, level) => {
  const tableBonus = adjustment.bonusByLevel?.filter(step => step.level <= level).sort((left, right) => left.level - right.level).at(-1)?.bonus;
  if (tableBonus !== undefined) return tableBonus;
  const interval = Math.max(1, adjustment.interval ?? 1);
  const increases = Math.floor((level - (adjustment.minimumLevel ?? 1)) / interval);
  const calculated = adjustment.levelDivisor
    ? adjustment.base + Math.floor(level / adjustment.levelDivisor) * (adjustment.levelMultiplier ?? 1)
    : adjustment.base + increases * (adjustment.perInterval ?? 0);
  return Math.min(
    adjustment.maximum ?? Number.POSITIVE_INFINITY,
    Math.max(adjustment.minimum ?? Number.NEGATIVE_INFINITY, calculated),
  );
};

export function archetypeConditionalModifiers(archetypes = [], classLevels = {}, abilityModifiers = {}, selectedOptionIds = []) {
  const selections = new Set(selectedOptionIds);
  return (archetypes ?? []).flatMap((archetype) => {
    const level = archetypeLevel(archetype, classLevels);
    return [
      ...(archetype?.conditionalModifiers ?? []),
      ...archetypeInitiativeBonusAdjustments(archetype).filter((modifier) => modifier.condition),
      ...archetypeSaveBonusAdjustments(archetype).filter((modifier) => modifier.condition),
      ...archetypeCombatModifierAdjustments(archetype).filter((modifier) => modifier.condition),
      ...archetypeLandSpeedAdjustments(archetype).filter((modifier) => modifier.condition).map((modifier) => ({ ...modifier, base: modifier.bonus, label: "Land speed" })),
      ...archetypeAbilityScoreAdjustments(archetype).filter((modifier) => modifier.condition),
    ].flatMap((modifier) => {
      if (!adjustmentAppliesAtLevel(modifier, level) || (modifier.requiredOptionId && !selections.has(modifier.requiredOptionId))) return [];
      const bonus = adjustmentBonusAtLevel(modifier, level) + (modifier.abilityModifier ? abilityModifiers[modifier.abilityModifier] ?? 0 : 0);
      return [{
        label: modifier.label,
        condition: modifier.condition,
        bonus,
        source: archetype.name,
      }];
    });
  });
}

export function archetypeAbilityScoreBonuses(archetypes = [], classLevels = {}) {
  const result = Object.fromEntries(["strength", "dexterity", "constitution", "intelligence", "wisdom", "charisma"].map((ability) => [ability, 0]));
  for (const ability of Object.keys(result)) {
    let stackable = 0;
    const typed = new Map();
    for (const archetype of archetypes ?? []) {
      const level = archetypeLevel(archetype, classLevels);
      for (const adjustment of archetypeAbilityScoreAdjustments(archetype)) {
        if (adjustment.ability !== ability || adjustment.condition || !adjustmentAppliesAtLevel(adjustment, level)) continue;
        const bonus = adjustmentBonusAtLevel(adjustment, level);
        if (!adjustment.bonusType || ["circumstance", "untyped"].includes(adjustment.bonusType)) stackable += bonus;
        else typed.set(adjustment.bonusType, Math.max(typed.get(adjustment.bonusType) ?? 0, bonus));
      }
    }
    result[ability] = stackable + [...typed.values()].reduce((total, bonus) => total + bonus, 0);
  }
  return result;
}

export function archetypeInitiativeBonus(archetypes = [], classLevels = {}) {
  return (archetypes ?? []).reduce((total, archetype) => {
    const level = archetypeLevel(archetype, classLevels);
    return total + archetypeInitiativeBonusAdjustments(archetype)
      .filter((adjustment) => !adjustment.condition && adjustmentAppliesAtLevel(adjustment, level))
      .reduce((subtotal, adjustment) => subtotal + adjustmentBonusAtLevel(adjustment, level), 0);
  }, 0);
}

function activeArchetypeSaveAdjustments(archetypes, classLevels, abilityModifiers) {
  return archetypes.flatMap((archetype) => {
    const level = archetypeLevel(archetype, classLevels);
    return archetypeSaveBonusAdjustments(archetype)
      .filter((adjustment) => adjustmentAppliesAtLevel(adjustment, level))
      .map((adjustment) => ({ ...adjustment, source: archetype.name,
        bonus: adjustmentBonusAtLevel(adjustment, level) + (abilityModifiers[adjustment.abilityModifier] ?? 0),
      }));
  });
}

export function archetypeSavingThrowBonuses(archetypes = [], classLevels = {}, abilityModifiers = {}) {
  const saves = { fortitude: 0, reflex: 0, will: 0 };
  for (const { condition, saveTargets, bonus } of activeArchetypeSaveAdjustments(archetypes ?? [], classLevels, abilityModifiers)) {
    if (!condition) for (const save of saveTargets) saves[save] += bonus;
  }
  return saves;
}

export function archetypeConditionalSavingThrowBonuses(archetypes = [], classLevels = {}, abilityModifiers = {}) {
  const checks = new Map();
  for (const { condition, saveTargets, bonus, source } of activeArchetypeSaveAdjustments(archetypes, classLevels, abilityModifiers)) {
    if (!condition || !bonus) continue;
    for (const save of saveTargets) {
      const key = `${save}:${condition.toLowerCase()}`;
      const check = checks.get(key) ?? { save, condition, bonus: 0, sources: [] };
      check.bonus += bonus;
      if (!check.sources.includes(source)) check.sources.push(source);
      checks.set(key, check);
    }
  }
  return [...checks.values()].filter(({ bonus }) => bonus !== 0);
}

export function archetypeCombatBonuses(archetypes = [], classLevels = {}, temporaryBonuses = []) {
  const buckets = Object.fromEntries(["attackRolls", "damageRolls", "armorClass", "cmb", "cmd"].map((target) => [target, { stackable: 0, typed: new Map() }]));
  const add = (target, adjustment, bonus) => {
    const type = adjustment.bonusType;
    if (!type || ["circumstance", "dodge", "untyped"].includes(type)) buckets[target].stackable += bonus;
    else buckets[target].typed.set(type, Math.max(buckets[target].typed.get(type) ?? 0, bonus));
  };
  for (const archetype of archetypes ?? []) {
    const level = archetypeLevel(archetype, classLevels);
    for (const adjustment of archetypeCombatModifierAdjustments(archetype)) {
      if (adjustment.condition || !adjustmentAppliesAtLevel(adjustment, level)) continue;
      const bonus = adjustmentBonusAtLevel(adjustment, level);
      for (const target of adjustment.combatTargets) if (target !== "armorClass") add(target, adjustment, bonus);
    }
  }
  for (const { target, bonusType, bonus } of temporaryBonuses) if (target !== "armorClass") add(target, { bonusType }, bonus);
  const total = (target) => buckets[target].stackable + [...buckets[target].typed.values()].reduce((sum, bonus) => sum + bonus, 0);
  const armorAdjustments = archetypes.flatMap((archetype) => {
    const level = archetypeLevel(archetype, classLevels);
    return archetypeCombatModifierAdjustments(archetype).filter((adjustment) => !adjustment.condition && adjustment.combatTargets.includes("armorClass") && adjustmentAppliesAtLevel(adjustment, level)).map((adjustment) => ({ adjustment, bonus: adjustmentBonusAtLevel(adjustment, level) }));
  });
  for (const { target, bonusType, bonus } of temporaryBonuses) {
    if (target === "armorClass") armorAdjustments.push({ adjustment: { bonusType }, bonus });
  }
  const stackedArmorTotal = (rows) => {
    let stackable = 0;
    const typed = new Map();
    for (const { adjustment, bonus } of rows) {
      const type = adjustment.bonusType;
      if (!type || ["circumstance", "dodge", "untyped"].includes(type)) stackable += bonus;
      else typed.set(type, Math.max(typed.get(type) ?? 0, bonus));
    }
    return stackable + [...typed.values()].reduce((sum, bonus) => sum + bonus, 0);
  };
  const appliesToArmorPart = (adjustment, part) => {
    if (adjustment.armorClassParts?.length) return adjustment.armorClassParts.includes(part);
    if (part === "normal") return true;
    if (part === "touch") return !["armor", "natural-armor", "shield"].includes(adjustment.bonusType);
    return adjustment.bonusType !== "dodge";
  };
  const armorClass = Object.fromEntries(["normal", "touch", "flatFooted"].map((part) => [part, stackedArmorTotal(armorAdjustments.filter(({ adjustment }) => appliesToArmorPart(adjustment, part)))]));
  return {
    attackRolls: total("attackRolls"),
    damageRolls: total("damageRolls"),
    armorClass,
    combatManeuverBonus: total("cmb"),
    combatManeuverDefense: total("cmd"),
  };
}

export function archetypeSenses(archetypes = [], classLevels = {}) {
  return (archetypes ?? []).flatMap((archetype) => {
    const level = archetypeLevel(archetype, classLevels);
    return archetypeSenseAdjustments(archetype).flatMap((adjustment) => {
      if (!adjustmentAppliesAtLevel(adjustment, level)) return [];
      const range = adjustment.rangeByLevel?.filter((step) => step.level <= level).sort((left, right) => left.level - right.level).at(-1)?.range ?? adjustment.range;
      return [{
        sense: adjustment.sense,
        label: adjustment.label,
        operation: adjustment.operation,
        ...(range ? { range } : {}),
        ...(adjustment.condition ? { condition: adjustment.condition } : {}),
        source: archetype.name,
      }];
    });
  });
}

export function archetypeSkillBonuses(archetypes = [], classLevels = {}, abilityModifiers = {}) {
  const result = { skillBonuses: {}, conditionalModifiers: [] };
  for (const archetype of archetypes ?? []) {
    const level = archetypeLevel(archetype, classLevels);
    for (const adjustment of archetypeSkillBonusAdjustments(archetype)) {
      if (!adjustmentAppliesAtLevel(adjustment, level)) continue;
      const bonus = adjustmentBonusAtLevel(adjustment, level) + (adjustment.abilityModifier ? abilityModifiers[adjustment.abilityModifier] ?? 0 : 0);
      if (adjustment.condition) result.conditionalModifiers.push({
        label: `${adjustment.skill} checks`,
        condition: adjustment.condition,
        bonus,
        source: archetype.name,
        ...(adjustment.checkLabel ? {
          selfCheck: {
            id: `${archetype.id}:${adjustment.sourceFeatureId}:${adjustment.skill}`,
            skill: adjustment.skill,
            label: adjustment.checkLabel,
            ...(adjustment.trainedOnly ? { trainedOnly: true } : {}),
          },
        } : {}),
        ...(adjustment.sharedCheck ? {
          sharedCheck: {
            id: `${archetype.id}:${adjustment.sourceFeatureId}:${adjustment.skill}`,
            skill: adjustment.skill,
            ...adjustment.sharedCheck,
          },
        } : {}),
      });
      else result.skillBonuses[adjustment.skill] = (result.skillBonuses[adjustment.skill] ?? 0) + bonus;
    }
  }
  return result;
}

const armorOrLoadReducesSpeed = (armorCategory, load) =>
  ["medium", "heavy"].includes(armorCategory) || ["medium", "heavy"].includes(load);

const reducedLandSpeed = (speed) => Math.ceil((speed * 2) / 3 / 5) * 5;

// Haste grants no movement mode and cannot add more than that mode’s normal speed.
export function hasteMovementBonus(normalSpeed) {
  return Math.max(0, Math.min(30, normalSpeed));
}

export function characterLandSpeed(baseSpeed, armorCategory = "none", load = "light", archetypes = [], classLevels = {}, lameCurseLevel = 0, {
  ignoreArmorAndLoadReduction = false, ignoreArmorReduction = false, enhancement, beforeReductionBonus, situationalBeforeReductionBonus, haste = false,
  barbarianFastMovement = false,
} = {}) {
  if (!Number.isInteger(baseSpeed) || baseSpeed < 0)
    throw new RangeError("Base land speed must be a non-negative integer.");
  let adjustments = (archetypes ?? []).flatMap((archetype) => {
    const level = archetypeLevel(archetype, classLevels);
    return archetypeLandSpeedAdjustments(archetype)
      .filter((adjustment) => adjustmentAppliesAtLevel(adjustment, level))
      .filter((adjustment) => !adjustment.condition)
      .filter((adjustment) => !adjustment.armorCategories?.length || adjustment.armorCategories.includes(armorCategory))
      .filter((adjustment) => !adjustment.prohibitedLoads?.includes(load))
      .map((adjustment) => ({ ...adjustment, bonus: adjustment.bonusByLevel?.filter((step) => step.level <= level).sort((left, right) => left.level - right.level).at(-1)?.bonus ?? adjustment.bonus, source: archetype.name }));
  });
  if (load === "overloaded") return { speed: 0, baseSpeed, armorCategory, load, adjustments: [], slowedByEquipment: true };
  if (barbarianFastMovement && armorCategory !== "heavy" && load !== "heavy") adjustments.push({
    timing: "beforeReduction", bonus: 10, label: "+10 ft.", source: "Barbarian Fast Movement",
  });
  if (enhancement && enhancement.bonus > 0) adjustments.push({
    timing: "beforeReduction", bonusType: "enhancement", bonus: enhancement.bonus,
    label: `+${enhancement.bonus} ft.`, source: enhancement.source,
  });
  if (beforeReductionBonus && beforeReductionBonus.bonus > 0) adjustments.push({
    timing: "beforeReduction", bonus: beforeReductionBonus.bonus,
    label: `+${beforeReductionBonus.bonus} ft.`, source: beforeReductionBonus.source,
  });
  if (lameCurseLevel > 0) {
    const penalty = Math.min(baseSpeed, baseSpeed >= 30 ? 10 : 5);
    adjustments.push({ timing: "beforeReduction", bonus: -penalty, label: `−${penalty} ft.`, source: "Lame" });
  }
  const beforeRows = adjustments.filter((adjustment) => adjustment.timing === "beforeReduction");
  const beforeTyped = new Map();
  const beforeUntyped = beforeRows.filter((adjustment) => !adjustment.bonusType).reduce((total, adjustment) => total + adjustment.bonus, 0);
  for (const adjustment of beforeRows.filter((item) => item.bonusType)) beforeTyped.set(adjustment.bonusType, Math.max(beforeTyped.get(adjustment.bonusType) ?? 0, adjustment.bonus));
  if (haste) {
    // Determine the cap from normal speed, before armor/load and action-specific bonuses.
    const normalSpeed = baseSpeed + beforeUntyped + [...beforeTyped.values()].reduce((total, bonus) => total + bonus, 0);
    const bonus = hasteMovementBonus(normalSpeed);
    if (bonus > (beforeTyped.get("enhancement") ?? 0)) {
      beforeTyped.set("enhancement", bonus);
      adjustments = adjustments.filter((item) => item.timing !== "beforeReduction" || item.bonusType !== "enhancement");
      adjustments.push({ timing: "beforeReduction", bonusType: "enhancement", bonus, label: `+${bonus} ft.`, source: "Haste" });
    }
  }
  const situationalBonus = Math.max(0, situationalBeforeReductionBonus?.bonus ?? 0);
  if (situationalBonus > 0) adjustments.push({
    timing: "beforeReduction", bonus: situationalBonus, label: `+${situationalBonus} ft.`, source: situationalBeforeReductionBonus.source,
  });
  const beforeReduction = baseSpeed + beforeUntyped + situationalBonus + [...beforeTyped.values()].reduce((total, bonus) => total + bonus, 0);
  const armorForReduction = ignoreArmorReduction || lameCurseLevel >= 10 ? "none" : armorCategory;
  const loadForReduction = lameCurseLevel > 0 ? "light" : load;
  const afterEquipment = !ignoreArmorAndLoadReduction && armorOrLoadReducesSpeed(armorForReduction, loadForReduction)
    ? reducedLandSpeed(beforeReduction) : beforeReduction;
  let speed = afterEquipment;
  for (const adjustment of adjustments.filter((item) => item.timing === "afterReduction")) {
    speed += adjustment.bonus;
    if (adjustment.capAtBaseSpeed) speed = Math.min(speed, baseSpeed);
  }
  return { speed, baseSpeed, armorCategory, load, adjustments, slowedByEquipment: afterEquipment < beforeReduction };
}

export function spellIsAvailableToAncestry(spell, ancestry) {
  return !spell.requiredAncestryIds?.length || spell.requiredAncestryIds.some(
    (id) => id === ancestry.id || ancestry.subtypes.includes(id),
  );
}

export function spellsAvailableToClass(
  spells,
  classId,
  maximumSpellLevel,
  spellListAdditions = {},
  spellListExclusions = [],
) {
  if (
    !Number.isInteger(maximumSpellLevel) ||
    maximumSpellLevel < 0 ||
    maximumSpellLevel > 9
  )
    throw new RangeError("Maximum spell level must be an integer from 0 to 9.");
  const excluded = new Set(spellListExclusions);
  return spells
    .map((spell) =>
      spellListAdditions[spell.id] === undefined
        ? spell
        : {
            ...spell,
            levelByClass: {
              ...spell.levelByClass,
              [classId]: spellListAdditions[spell.id],
            },
          },
    )
    .filter(
      (spell) =>
        !excluded.has(spell.id) &&
        spell.levelByClass[classId] !== undefined &&
        spell.levelByClass[classId] <= maximumSpellLevel,
    )
    .sort(
      (a, b) =>
        a.levelByClass[classId] - b.levelByClass[classId] ||
        a.name.localeCompare(b.name),
    );
}

export function normalizePreparedSpells(
  preparedSpellIds,
  spells,
  classId,
  preparedLimits,
) {
  const limits = new Map(
    preparedLimits.map((entry) => [entry.level, entry.count]),
  );
  const available = new Map(
    spells
      .filter((spell) => spell.levelByClass[classId] !== undefined)
      .map((spell) => [spell.id, spell]),
  );
  const preparedByLevel = new Map();
  return preparedSpellIds.filter((id) => {
    const spell = available.get(id);
    if (!spell) return false;
    const level = spell.levelByClass[classId];
    const count = preparedByLevel.get(level) ?? 0;
    if (count >= (limits.get(level) ?? 0)) return false;
    preparedByLevel.set(level, count + 1);
    return true;
  });
}

export function normalizeSpellSlotUses(slotUses, slots) {
  const counts = new Map(slots.map((slot) => [slot.level, slot.count]));
  if (!slotUses || typeof slotUses !== "object" || Array.isArray(slotUses))
    return {};
  return Object.fromEntries(
    Object.entries(slotUses).flatMap(([rawLevel, used]) => {
      const level = Number(rawLevel);
      const count = counts.get(level);
      return Number.isInteger(level) &&
        Number.isInteger(used) &&
        used > 0 &&
        count
        ? [[level, Math.min(used, count)]]
        : [];
    }),
  );
}

export const arcanistReservoirFavoredRewards = {
  capacity: { id: "elf-arcanist-reservoir-capacity", divisor: 1 },
  daily: { id: "gnome-arcanist-reservoir-refresh", divisor: 6 },
};

export function arcanistReservoirRewardFor(ancestryId, favoredClassId) {
  if (favoredClassId !== "arcanist") return undefined;
  if (ancestryId === "elf" || ancestryId === "half-elf")
    return arcanistReservoirFavoredRewards.capacity;
  if (ancestryId === "gnome") return arcanistReservoirFavoredRewards.daily;
  return undefined;
}

export function arcaneReservoir(level, { ancestryId, favoredClassId, allocations = {} } = {}) {
  assertLevel(level);
  const reward = arcanistReservoirRewardFor(ancestryId, favoredClassId);
  const allocated = reward ? allocations[reward.id] : undefined;
  const bonus = Number.isInteger(allocated) && allocated > 0
    ? Math.floor(Math.min(level, allocated) / reward.divisor)
    : 0;
  const maximum = 3 + level + (reward === arcanistReservoirFavoredRewards.capacity ? bonus : 0);
  const dailyRefresh = 3 + Math.floor(level / 2) + (reward === arcanistReservoirFavoredRewards.daily ? bonus : 0);
  return { maximum, dailyRefresh: Math.min(maximum, dailyRefresh) };
}

export { bardicPerformanceRounds } from "./bardic-performance.js";
export { channelEnergyPolarityOptionIdsForAlignment } from "./channel-energy.js";
export { druidWildShapeUses } from "./druid-wild-shape.js";
export {
  apgClassResourceMaximums,
  applyArchetypeResourceAdjustments,
  normalizeClassResourceUses,
  normalizeClassResourcesByClass,
} from "./apg-class-resources.js";
export {
  eidolonEvolutionPool,
  eidolonBaseForm,
  validateEidolonEvolutions,
} from "./eidolon.js";
export { witchPatronSpells } from "./witch-patrons.js";
export {
  preparedSourceSpellCapacity,
  normalizePreparedSourceSpells,
  preparedSourceAvailableSpells,
} from "./prepared-source-spells.js";

export function bonusSpellsPerDay(abilityScore, maximumSpellLevel) {
  if (
    !Number.isInteger(maximumSpellLevel) ||
    maximumSpellLevel < 0 ||
    maximumSpellLevel > 9
  )
    throw new RangeError("Maximum spell level must be an integer from 0 to 9.");
  const modifier = abilityModifier(abilityScore);
  return Array.from({ length: maximumSpellLevel }, (_, index) => {
    const level = index + 1;
    return {
      level,
      count: modifier < level ? 0 : Math.floor((modifier - level) / 4) + 1,
    };
  }).filter((entry) => entry.count > 0);
}

export function spellSaveDC(abilityScore, spellLevel) {
  if (!Number.isInteger(spellLevel) || spellLevel < 0 || spellLevel > 9)
    throw new RangeError("Spell level must be an integer from 0 to 9.");
  return 10 + spellLevel + abilityModifier(abilityScore);
}

export function spellcastingProgression(
  characterClass,
  level,
  { abilityScore = 10 } = {},
) {
  assertLevel(level);
  const spellcasting = characterClass.spellcasting;
  if (!spellcasting) return null;
  const effectiveAbilityScore = abilityScore + (characterClass.spellcastingAbilityScoreBonus ?? 0);
  const slots = spellcasting.slotsByLevel?.[level - 1];
  const prepared = spellcasting.preparedByLevel?.[level - 1];
  if (!Array.isArray(slots) || !Array.isArray(prepared))
    throw new Error("Spellcasting progression is incomplete.");
  const unlocks = spellcasting.spellLevelUnlocks;
  const bonusByLevel = Object.fromEntries(
    bonusSpellsPerDay(effectiveAbilityScore, slots.length).map((entry) => [
      entry.level,
      entry.count,
    ]),
  );
  const baseSlots = slots.map((base, index) => {
    const spellLevel = index + 1;
    const unlocked =
      !Array.isArray(unlocks) ||
      level >= (unlocks[index] ?? Number.POSITIVE_INFINITY);
    const bonus = unlocked ? (bonusByLevel[spellLevel] ?? 0) : 0;
    return {
      level: spellLevel,
      base: unlocked ? base : 0,
      bonus,
      count: (unlocked ? base : 0) + bonus,
    };
  });
  const preparedSlots = spellcasting.preparesFromSlots
    ? [
        { level: 0, count: prepared[0] ?? 0 },
        ...baseSlots.map(({ level: spellLevel, count }) => ({
          level: spellLevel,
          count,
        })),
      ]
    : prepared.map((count, spellLevel) => ({ level: spellLevel, count }));
  const accessibleSpellLevels = Array.isArray(unlocks)
    ? baseSlots.filter((entry) => entry.count > 0)
    : baseSlots.filter((entry) => entry.base > 0);
  return {
    ability: spellcasting.ability,
    castingType: spellcasting.castingType,
    maximumSpellLevel: Math.min(
      Math.max(0, effectiveAbilityScore - 10),
      Math.max(0, ...accessibleSpellLevels.map((entry) => entry.level)),
    ),
    slots: baseSlots.filter((entry) => entry.count > 0),
    prepared: preparedSlots.filter((entry) => entry.count > 0),
  };
}

export function grabAvoidsGrappledCondition(hold) {
  return hold === "one-limb" || hold === "lockjaw";
}

export function normalizeCharacterDraft(
  value,
  {
    classIds = null,
    ancestryIds = null,
    archetypeIds = null,
    archetypeIdsByClass = null,
  } = {},
) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const draft = value;
  if (draft.version !== undefined && draft.version !== 1) return null;
  const validAbilities = abilityNames.every(
    (name) =>
      Number.isInteger(draft.baseAbilities?.[name]) &&
      draft.baseAbilities[name] >= 7 &&
      draft.baseAbilities[name] <= 18,
  );
  if (
    typeof draft.classId !== "string" ||
    (classIds && !classIds.includes(draft.classId)) ||
    !Number.isInteger(draft.level) ||
    draft.level < 1 ||
    draft.level > 20 ||
    !validAbilities
  )
    return null;
  const normalizedClassLevels = (() => {
    if (!Array.isArray(draft.classLevels) || draft.classLevels.length === 0)
      return [{ classId: draft.classId, level: draft.level }];
    const seen = new Set();
    const entries = draft.classLevels.flatMap((entry) => {
      if (
        !entry ||
        typeof entry.classId !== "string" ||
        seen.has(entry.classId) ||
        (classIds && !classIds.includes(entry.classId)) ||
        !Number.isInteger(entry.level) ||
        entry.level < 1 ||
        entry.level > 20
      )
        return [];
      seen.add(entry.classId);
      return [{ classId: entry.classId, level: entry.level }];
    });
    const totalLevel = entries.reduce((total, entry) => total + entry.level, 0);
    return entries.length === draft.classLevels.length &&
      entries[0]?.classId === draft.classId &&
      totalLevel === draft.level
      ? entries
      : [{ classId: draft.classId, level: draft.level }];
  })();
  const preparedSpells = Array.isArray(draft.preparedSpells)
    ? draft.preparedSpells.filter((id) => typeof id === "string")
    : [];
  const spellSlotUses = isRankRecord(draft.spellSlotUses);
  const validClassIds = new Set(
    normalizedClassLevels.map((entry) => entry.classId),
  );
  const normalizedArchetypeIdsByClass = Object.fromEntries(
    Object.entries(isStringRecord(draft.archetypeIdsByClass)).filter(
      ([selectedClassId, selectedArchetypeId]) =>
        validClassIds.has(selectedClassId) &&
        (!archetypeIdsByClass ||
          archetypeIdsByClass[selectedClassId]?.includes(selectedArchetypeId)),
    ),
  );
  const normalizedArchetypeStacksByClass = Object.fromEntries(
    Object.entries(
      isStringArrayRecord(draft.archetypeStacksByClass, validClassIds),
    ).flatMap(([selectedClassId, selectedArchetypeIds]) => {
      const validIds = [
        ...new Set(
          selectedArchetypeIds.filter(
            (selectedArchetypeId) =>
              !archetypeIdsByClass ||
              archetypeIdsByClass[selectedClassId]?.includes(
                selectedArchetypeId,
              ),
          ),
        ),
      ];
      return validIds.length ? [[selectedClassId, validIds]] : [];
    }),
  );
  const legacyArchetypeId =
    typeof draft.archetypeId === "string" &&
    (!archetypeIds || archetypeIds.includes(draft.archetypeId))
      ? draft.archetypeId
      : "";
  if (!normalizedArchetypeIdsByClass[draft.classId] && legacyArchetypeId)
    normalizedArchetypeIdsByClass[draft.classId] = legacyArchetypeId;
  for (const [selectedClassId, selectedArchetypeId] of Object.entries(
    normalizedArchetypeIdsByClass,
  )) {
    normalizedArchetypeStacksByClass[selectedClassId] = [
      ...new Set([
        selectedArchetypeId,
        ...(normalizedArchetypeStacksByClass[selectedClassId] ?? []),
      ]),
    ];
  }
  const preparedSpellsByClass = isStringArrayRecord(
    draft.preparedSpellsByClass,
    validClassIds,
  );
  const knownPreparedSpellsByClass = isStringArrayRecord(
    draft.knownPreparedSpellsByClass,
    validClassIds,
  );
  const spellSlotUsesByClass = isNestedRankRecord(
    draft.spellSlotUsesByClass,
    validClassIds,
  );
  const classResourceUsesByClass = isNestedRankRecord(
    draft.classResourceUsesByClass,
    validClassIds,
  );
  const inquisitorResources = classResourceUsesByClass.inquisitor;
  const legacyTacticianId = "archetype-inquisitor-tactical-leader-tactician-ex-3";
  if (inquisitorResources?.[legacyTacticianId] !== undefined) {
    inquisitorResources.tacticalLeaderTactician ??= inquisitorResources[legacyTacticianId];
    delete inquisitorResources[legacyTacticianId];
  }
  const prestigeSpellcastingTargets = Object.fromEntries(
    Object.entries(
      isStringArrayRecord(draft.prestigeSpellcastingTargets, validClassIds),
    ).map(([prestigeClassId, targetIds]) => [
      prestigeClassId,
      [
        ...new Set(
          targetIds.filter(
            (classId) =>
              validClassIds.has(classId) && classId !== prestigeClassId,
          ),
        ),
      ].slice(0, 2),
    ]),
  );
  if (!preparedSpellsByClass[draft.classId])
    preparedSpellsByClass[draft.classId] = preparedSpells;
  if (!spellSlotUsesByClass[draft.classId])
    spellSlotUsesByClass[draft.classId] = spellSlotUses;
  const favoredClassLevel =
    normalizedClassLevels.find((entry) => entry.classId === draft.classId)
      ?.level ?? draft.level;
  const favoredClassHitPoints =
    Number.isInteger(draft.favoredClassHitPoints) &&
    draft.favoredClassHitPoints > 0
      ? Math.min(favoredClassLevel, draft.favoredClassHitPoints)
      : 0;
  const favoredClassSkillRanks =
    Number.isInteger(draft.favoredClassSkillRanks) &&
    draft.favoredClassSkillRanks > 0
      ? Math.min(
          Math.max(0, favoredClassLevel - favoredClassHitPoints),
          draft.favoredClassSkillRanks,
        )
      : 0;
  const ancestryId =
    typeof draft.ancestryId === "string" &&
    (!ancestryIds || ancestryIds.includes(draft.ancestryId))
      ? draft.ancestryId
      : "human";
  const reservoirReward = arcanistReservoirRewardFor(ancestryId, draft.classId);
  let favoredClassRemaining =
    favoredClassLevel - favoredClassHitPoints - favoredClassSkillRanks;
  const favoredClassAlternateBonuses = {};
  if (
    draft.favoredClassAlternateBonuses &&
    typeof draft.favoredClassAlternateBonuses === "object" &&
    !Array.isArray(draft.favoredClassAlternateBonuses)
  ) {
    for (const [id, value] of Object.entries(
      draft.favoredClassAlternateBonuses,
    )) {
      if (
        !id ||
        ((id === arcanistReservoirFavoredRewards.capacity.id || id === arcanistReservoirFavoredRewards.daily.id) && id !== reservoirReward?.id) ||
        !Number.isInteger(value) ||
        value <= 0 ||
        favoredClassRemaining <= 0
      )
        continue;
      favoredClassAlternateBonuses[id] = Math.min(value, favoredClassRemaining);
      favoredClassRemaining -= favoredClassAlternateBonuses[id];
    }
  }
  const hasSpellSpecialist = (
    normalizedArchetypeStacksByClass.arcanist ?? []
  ).includes("arcanist-spell-specialist");
  const arcanistClassLevel =
    normalizedClassLevels.find((entry) => entry.classId === "arcanist")
      ?.level ?? 0;
  const signatureSpellHighestClassLevel =
    hasSpellSpecialist &&
    Number.isInteger(draft.signatureSpellHighestClassLevel) &&
    draft.signatureSpellHighestClassLevel >= 1 &&
    draft.signatureSpellHighestClassLevel <= 20
      ? draft.signatureSpellHighestClassLevel
      : null;
  const signatureSpellExchangeCredits =
    signatureSpellHighestClassLevel !== null &&
    signatureSpellHighestClassLevel <= arcanistClassLevel &&
    Number.isInteger(draft.signatureSpellExchangeCredits) &&
    draft.signatureSpellExchangeCredits > 0
      ? Math.min(
          signatureSpellHighestClassLevel - 1,
          draft.signatureSpellExchangeCredits,
        )
      : 0;
  const racialSpellLikeUses = normalizeRacialSpellLikeUses(draft.racialSpellLikeUses, ancestryId);
  const nameKeeperHasBond = normalizedArchetypeStacksByClass.shaman?.includes("shaman-name-keeper")
    && normalizedClassLevels.some(({ classId, level }) => classId === "shaman" && level >= 4);
  return {
    version: 1,
    name: typeof draft.name === "string" ? draft.name.slice(0, 120) : "",
    classId: draft.classId,
    classLevels: normalizedClassLevels,
    archetypeId:
      normalizedArchetypeIdsByClass[draft.classId] ?? legacyArchetypeId,
    archetypeIdsByClass: normalizedArchetypeIdsByClass,
    archetypeStacksByClass: normalizedArchetypeStacksByClass,
    prestigeSpellcastingTargets,
    ancestryId,
    alignment: characterAlignments.includes(draft.alignment) ? draft.alignment : "neutral",
    ...(typeof draft.worshippedDeityId === "string" && /^deity-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(draft.worshippedDeityId)
      ? { worshippedDeityId: draft.worshippedDeityId } : {}),
    selectedAlternateRacialTraitIds: Array.isArray(
      draft.selectedAlternateRacialTraitIds,
    )
      ? draft.selectedAlternateRacialTraitIds.filter(
          (id) => typeof id === "string",
        )
      : [],
    ...(draft.selectedRacialTraitChoices ? { selectedRacialTraitChoices: isStringRecord(draft.selectedRacialTraitChoices) } : {}),
    level: draft.level,
    humanAbility: abilityNames.includes(draft.humanAbility)
      ? draft.humanAbility
      : "intelligence",
    baseAbilities: draft.baseAbilities,
    pointBuyBudget: [10, 15, 20, 25].includes(draft.pointBuyBudget)
      ? draft.pointBuyBudget
      : 15,
    abilityBoosts: normalizeAbilityBoosts(draft.abilityBoosts, draft.level),
    favoredClassHitPoints,
    favoredClassSkillRanks,
    favoredClassAlternateBonuses,
    selectedFeatIds: Array.isArray(draft.selectedFeatIds)
      ? draft.selectedFeatIds.filter((id) => typeof id === "string")
      : [],
    selectedTraitIds: Array.isArray(draft.selectedTraitIds)
      ? draft.selectedTraitIds.filter((id) => typeof id === "string")
      : [],
    selectedTraitChoices: isStringRecord(draft.selectedTraitChoices),
    selectedFeatChoices: isStringRecord(draft.selectedFeatChoices),
    skillRanks: isRankRecord(draft.skillRanks),
    selectedOptions: isStringRecord(draft.selectedOptions),
    signatureSpellHighestClassLevel,
    signatureSpellExchangeCredits,
    preparedSpells,
    preparedSpellsByClass,
    knownPreparedSpellsByClass,
    spellSlotUses,
    spellSlotUsesByClass,
    ...(validClassIds.has("shaman") && draft.shamanSpiritMagicUses
      ? { shamanSpiritMagicUses: normalizeSpiritMagicUses(draft.shamanSpiritMagicUses, nameKeeperHasBond ? 2 : 1) } : {}),
    classResourceUsesByClass,
    companions: normalizeCompanionState(draft.companions),
    eidolon: validClassIds.has("summoner")
      ? {
          size: draft.eidolon?.size === "Small" ? "Small" : "Medium",
          evolutionIds: Array.isArray(draft.eidolon?.evolutionIds)
            ? [
                ...new Set(
                  draft.eidolon.evolutionIds.filter(
                    (id) => typeof id === "string",
                  ),
                ),
              ]
            : [],
        }
      : undefined,
    arcaneReservoir:
      Number.isInteger(draft.arcaneReservoir) && draft.arcaneReservoir >= 0
        ? draft.arcaneReservoir
        : null,
    bardicPerformanceUsed:
      Number.isInteger(draft.bardicPerformanceUsed) &&
      draft.bardicPerformanceUsed >= 0
        ? draft.bardicPerformanceUsed
        : 0,
    wildShapeUsed:
      Number.isInteger(draft.wildShapeUsed) && draft.wildShapeUsed >= 0
        ? draft.wildShapeUsed
        : 0,
    ...(Number.isInteger(draft.stunningFistUsed) && draft.stunningFistUsed > 0
      ? { stunningFistUsed: Math.min(20, draft.stunningFistUsed) }
      : {}),
    ...(draft.ancestryId === "catfolk" && draft.catsLuckUsed === true ? { catsLuckUsed: true } : {}),
    ...(Object.keys(racialSpellLikeUses).length ? { racialSpellLikeUses } : {}),
    ...(Number.isInteger(draft.elementalFistUsed) && draft.elementalFistUsed > 0
      ? { elementalFistUsed: Math.min(23, draft.elementalFistUsed) }
      : {}),
    ...(draft.quiveringPalmUsed === true ? { quiveringPalmUsed: true } : {}),
    ...(typeof draft.quiveringPalmMark?.targetName === "string" && draft.quiveringPalmMark.targetName.trim()
      && Number.isInteger(draft.quiveringPalmMark.daysRemaining) && draft.quiveringPalmMark.daysRemaining > 0
      ? { quiveringPalmMark: {
        targetName: draft.quiveringPalmMark.targetName.trim().slice(0, 60),
        daysRemaining: Math.min(20, draft.quiveringPalmMark.daysRemaining),
      } }
      : {}),
    currentHitPoints:
      Number.isSafeInteger(draft.currentHitPoints)
        ? Math.max(-9999, Math.min(9999, draft.currentHitPoints))
        : null,
    ...(Number.isSafeInteger(draft.currentHitPoints) && draft.currentHitPoints < 0 && draft.stabilizedBelowZero === true
      ? { stabilizedBelowZero: true } : {}),
    ...(Number.isSafeInteger(draft.barbarianRageHitPoints) && draft.barbarianRageHitPoints > 0
      && draft.barbarianRageHitPoints <= 80 ? { barbarianRageHitPoints: draft.barbarianRageHitPoints } : {}),
    ...(Number.isSafeInteger(draft.patronInvocationHitPoints) && draft.patronInvocationHitPoints > 0
      && draft.patronInvocationHitPoints <= 60 ? { patronInvocationHitPoints: draft.patronInvocationHitPoints } : {}),
    ...(draft.spindleRecovery && typeof draft.spindleRecovery === "object" ? {
      spindleRecovery: {
        ...Object.fromEntries(["damage", "nonlethal", "elapsedRounds"].map((key) => {
          const value = draft.spindleRecovery[key];
          return [key, Number.isSafeInteger(value) ? Math.max(0, Math.min(19998, value)) : 0];
        })),
        regrowing: Array.isArray(draft.spindleRecovery.regrowing) ? draft.spindleRecovery.regrowing.slice(0, 20).flatMap((part) =>
          typeof part?.name === "string" && part.name.trim() && Number.isSafeInteger(part.roundsRemaining) && part.roundsRemaining > 0
            ? [{ name: part.name.trim().slice(0, 60), roundsRemaining: Math.min(20, part.roundsRemaining) }] : []) : [],
        lastRegrowth: Array.isArray(draft.spindleRecovery.lastRegrowth) ? draft.spindleRecovery.lastRegrowth.slice(0, 20)
          .filter((name) => typeof name === "string" && name.trim()).map((name) => name.trim().slice(0, 60)) : [],
      },
    } : {}),
    ...(draft.regenerationSuppression?.currentRound === true || draft.regenerationSuppression?.nextRound === true
      ? { regenerationSuppression: {
        ...(draft.regenerationSuppression?.currentRound === true ? { currentRound: true } : {}),
        ...(draft.regenerationSuppression?.nextRound === true ? { nextRound: true } : {}),
      } } : {}),
    temporaryHitPoints:
      Number.isInteger(draft.temporaryHitPoints) &&
      draft.temporaryHitPoints >= 0
        ? Math.min(9999, draft.temporaryHitPoints)
        : 0,
    ...(draft.hasAbilityDamage === true ? { hasAbilityDamage: true } : {}),
    nonlethalDamage:
      Number.isInteger(draft.nonlethalDamage) && draft.nonlethalDamage >= 0
        ? Math.min(9999, draft.nonlethalDamage)
        : 0,
    ...(draft.grappleCondition === "grappled" || draft.grappleCondition === "pinning" || draft.grappleCondition === "pinned"
      ? { grappleCondition: draft.grappleCondition }
      : {}),
    ...((draft.grabHold === "normal" && (draft.grappleCondition === "grappled" || draft.grappleCondition === "pinning"))
      || (grabAvoidsGrappledCondition(draft.grabHold) && (draft.grappleCondition === undefined || draft.grappleCondition === "none" || draft.grappleCondition === "pinning"))
      ? { grabHold: draft.grabHold }
      : {}),
    ...(Number.isInteger(draft.jointLockFatigueRounds) && draft.jointLockFatigueRounds >= 10 && draft.jointLockFatigueRounds <= 20
      && (draft.grappleCondition === "grappled" || draft.grappleCondition === "pinning"
        || (grabAvoidsGrappledCondition(draft.grabHold) && (!draft.grappleCondition || draft.grappleCondition === "none")))
      ? { jointLockFatigueRounds: draft.jointLockFatigueRounds }
      : {}),
    ...(draft.grappleCondition === "pinning" && Number.isInteger(draft.chokehold?.constitution)
      && draft.chokehold.constitution >= 1 && draft.chokehold.constitution <= 99
      && Number.isInteger(draft.chokehold.breathRemaining) && draft.chokehold.breathRemaining >= 0
      && draft.chokehold.breathRemaining <= 2 * draft.chokehold.constitution
      && Number.isInteger(draft.chokehold.checkDc) && draft.chokehold.checkDc >= 10 && draft.chokehold.checkDc <= 99
      ? {
          chokehold: {
            constitution: draft.chokehold.constitution,
            breathRemaining: draft.chokehold.breathRemaining,
            checkDc: draft.chokehold.checkDc,
            ...(draft.chokehold.breathRemaining === 0 && ["unconscious", "dying"].includes(draft.chokehold.suffocation)
              ? { suffocation: draft.chokehold.suffocation } : {}),
          },
        }
      : {}),
    activeEffects: Array.isArray(draft.activeEffects)
      ? draft.activeEffects
          .filter(
            (effect) =>
              effect &&
              typeof effect.id === "string" &&
              typeof effect.name === "string" &&
              effect.name.trim() &&
              [
                "initiative",
                "armorClass",
                "fortitude",
                "reflex",
                "will",
                "attackRolls",
                "meleeAttackRolls",
                "damageRolls",
                "weaponDamageRolls",
                "damageReduction",
                "spellResistance",
                "concealment",
                "casterLevel",
                "spellSaveDc",
                "exploitEffectiveLevel",
                "casterLevelChecks",
                "savingThrows",
                "savingThrowsAgainstCharmAndFear",
                "savingThrowsAgainstParalysisAndSleep",
                "meleeDamageRolls",
                "healingReceived",
                "skillChecks",
                "landSpeed",
                "strength",
                "dexterity",
                "constitution",
                "intelligence",
                "wisdom",
                "charisma",
                "allies",
                "self",
                "area",
                "enemy",
              ].includes(effect.target) &&
              Number.isInteger(effect.bonus) &&
              effect.bonus >= (effect.target === "concealment" ? 0 : -20) &&
              effect.bonus <= (effect.target === "concealment" ? 100 : effect.target === "spellResistance" ? 99 : 20) &&
              (effect.target !== "allies" ||
                ((Number.isInteger(effect.fastHealing) &&
                  effect.fastHealing > 0 &&
                  effect.fastHealing <= 20) ||
                  (Number.isInteger(effect.regeneration) &&
                    effect.regeneration > 0 &&
                    effect.regeneration <= 20) ||
                  (typeof effect.description === "string" && effect.description.trim()))) &&
              (!["self", "area", "enemy", "allies"].includes(effect.target) ||
                (typeof effect.description === "string" &&
                  effect.description.trim())) &&
              Number.isInteger(effect.roundsRemaining) &&
              effect.roundsRemaining > 0,
          )
          .slice(0, 20)
          .map((effect) => ({
            id: effect.id.slice(0, 80),
            name: effect.name.trim().slice(0, 80),
            target: effect.target,
            bonus: effect.bonus,
            roundsRemaining: Math.min(99999, effect.roundsRemaining),
            ...(effect.untilEnded === true ? { untilEnded: true } : {}),
            ...(effect.id === drunkenRageStateId && effect.target === "self" && effect.untilEnded === true
              ? { drunkenRage: normalizeDrunkenRage(effect.drunkenRage) } : {}),
            ...(effect.id === drunkenSwingId && effect.target === "self" && effect.drunkenSwingDoubled === true
              ? { drunkenSwingDoubled: true } : {}),
            ...(isBarbarianRageId(effect.id) && effect.target === "self" && effect.untilEnded === true
              ? { barbarianRage: normalizeBarbarianRage(effect.barbarianRage ?? effect.hatefulRage) } : {}),
            ...(effect.id.startsWith(sharptoothBleedPrefix) && effect.target === "enemy" && effect.untilEnded === true && effect.bonus > 0
              ? { sharptoothBleed: normalizeSharptoothBleed(effect.sharptoothBleed) } : {}),
            ...(effect.id === hideFromConstructsId && effect.target === "self" && effect.untilEnded === true
              ? { constructDetection: normalizeConstructDetection(effect.constructDetection) } : {}),
            ...(effect.id === giantBaiterEffectId && effect.target === "self" && effect.untilEnded === true
              ? { giantBaiter: normalizeGiantBaiter(effect.giantBaiter) } : {}),
            ...(effect.id === giantUnderfootId && effect.target === "self" && effect.roundsRemaining === 1 && effect.untilEnded !== true
              ? { giantUnderfoot: normalizeGiantUnderfoot(effect.giantUnderfoot) } : {}),
            ...(isScarredCondition(effect) && effect.target === "self" && effect.untilEnded !== true
              ? { scarredToleranceSave: normalizeScarredToleranceSave(effect.scarredToleranceSave) } : {}),
            ...(effect.id.startsWith(improvisedWeaponPrefix) && effect.target === "self" && effect.untilEnded === true
              ? { improvisedWeapon: normalizeImprovisedWeapon(effect.improvisedWeapon) } : {}),
            ...(effect.target === "enemy" && Number.isSafeInteger(effect.creatureReach) && effect.creatureReach >= 0 && effect.creatureReach <= 999
              ? { creatureReach: effect.creatureReach } : {}),
            ...(isHeldBreathEffect(effect.id) && effect.target === "self" && effect.untilEnded === true
              ? { deepwaterBreath: normalizeDeepwaterBreath(effect.deepwaterBreath) } : {}),
            ...(effect.target === "allies" && Number.isInteger(effect.summonedHitPoints)
              && effect.summonedHitPoints >= 0 && effect.summonedHitPoints <= 9999 ? { summonedHitPoints: effect.summonedHitPoints } : {}),
            ...(effect.fortuneSpent === true ? { fortuneSpent: true } : {}),
            ...(effect.target === "area" && effect.id === "witch-hags-eye"
              && typeof effect.hagsEye?.location === "string" && effect.hagsEye.location.trim()
              && Number.isFinite(effect.hagsEye.pathFeet) && effect.hagsEye.pathFeet >= 0 && effect.hagsEye.pathFeet <= 99999
              && typeof effect.hagsEye.moved === "boolean" && typeof effect.hagsEye.concentrating === "boolean"
              ? { hagsEye: { ...effect.hagsEye, location: effect.hagsEye.location.trim().slice(0, 100) } } : {}),
            ...(effect.target === "enemy" && effect.untilEnded && effect.id.startsWith("witch-dire-prophecy-active-")
              && Number.isInteger(effect.direProphecyForce) && effect.direProphecyForce > 0 && effect.direProphecyForce <= 999
              ? { direProphecyForce: effect.direProphecyForce } : {}),
            ...(effect.target === "area" && effect.id === "witch-eternal-slumber-dose"
              && Number.isInteger(effect.eternalSlumberDc) && effect.eternalSlumberDc > 0 && effect.eternalSlumberDc <= 999
              ? { eternalSlumberDc: effect.eternalSlumberDc } : {}),
            ...(effect.target === "self" && effect.id === "witch-hagbound-alter-self-custom"
              && typeof effect.hagboundForm?.name === "string" && effect.hagboundForm.name.trim()
              && ["small", "medium"].includes(effect.hagboundForm.size)
              && Number.isInteger(effect.hagboundForm.speed) && effect.hagboundForm.speed >= 0 && effect.hagboundForm.speed <= 300
              ? { hagboundForm: {
                name: effect.hagboundForm.name.trim().slice(0, 54), size: effect.hagboundForm.size, speed: effect.hagboundForm.speed,
                darkvision: effect.hagboundForm.darkvision === true, lowLight: effect.hagboundForm.lowLight === true,
                scent: effect.hagboundForm.scent === true, swim: effect.hagboundForm.swim === true,
                ...(Number.isInteger(effect.hagboundForm.darkvisionRange) && effect.hagboundForm.darkvisionRange > 0
                  ? { darkvisionRange: Math.min(60, effect.hagboundForm.darkvisionRange) } : {}),
                ...(Number.isInteger(effect.hagboundForm.swimSpeed) && effect.hagboundForm.swimSpeed > 0
                  ? { swimSpeed: Math.min(30, effect.hagboundForm.swimSpeed) } : {}),
              } } : {}),
            ...(effect.target === "area" && effect.id === "witch-natural-disaster"
              && Number.isInteger(effect.naturalDisaster?.round) && effect.naturalDisaster.round >= 1 && effect.naturalDisaster.round <= 10
              && Number.isInteger(effect.naturalDisaster.dc) && effect.naturalDisaster.dc > 0 && effect.naturalDisaster.dc <= 999
              && Array.isArray(effect.naturalDisaster.results)
              ? { naturalDisaster: {
                dc: effect.naturalDisaster.dc, round: effect.naturalDisaster.round, maintained: effect.naturalDisaster.maintained === true,
                ...(Number.isInteger(effect.naturalDisaster.sharedDamage) && effect.naturalDisaster.sharedDamage > 0
                  && effect.naturalDisaster.sharedDamage <= 30 ? { sharedDamage: effect.naturalDisaster.sharedDamage } : {}),
                results: effect.naturalDisaster.results.filter((entry) => typeof entry?.name === "string" && entry.name.trim()
                  && typeof entry.description === "string" && entry.description.trim()).slice(0, effect.naturalDisaster.round === 3 ? 6 : 50)
                  .map(({ name, description }) => ({ name: name.trim().slice(0, 54), description: description.trim().slice(0, 240) })),
              } } : {}),
            ...(effect.target === "area" && effect.id.startsWith("ashiftah-fog-") && Number.isInteger(effect.ashiftahFog?.nearEdge)
              && effect.ashiftahFog.nearEdge >= 0 && effect.ashiftahFog.nearEdge <= 9999 && typeof effect.ashiftahFog.targets === "string"
              ? { ashiftahFog: { nearEdge: effect.ashiftahFog.nearEdge, targets: effect.ashiftahFog.targets.slice(0, 504) } } : {}),
            ...(effect.target === "area" && effect.id.startsWith("witch-weather-control-area-")
              && ["Spring", "Summer", "Autumn", "Winter", "Late winter"].includes(effect.weatherControl?.season)
              && typeof effect.weatherControl.current === "string" && typeof effect.weatherControl.pending === "string"
              && Number.isInteger(effect.weatherControl.ceremony) && effect.weatherControl.ceremony >= 0 && effect.weatherControl.ceremony <= 600
              && Number.isInteger(effect.weatherControl.delay) && effect.weatherControl.delay >= 0 && effect.weatherControl.delay <= 100
              ? { weatherControl: {
                season: effect.weatherControl.season, current: effect.weatherControl.current.slice(0, 115),
                pending: effect.weatherControl.pending.slice(0, 115), ceremony: effect.weatherControl.ceremony, delay: effect.weatherControl.delay,
              } } : {}),
            ...(effect.target === "self" && /^(?:(?:shaman|witch)-disguise-hex|witch-hagbound-disguise)$/.test(effect.id)
              && Number.isInteger(effect.disguiseDc) && effect.disguiseDc > 0 && effect.disguiseDc <= 999 ? { disguiseDc: effect.disguiseDc } : {}),
            ...(effect.untilEnded && /^(?:shaman|witch)-blight-hex$/.test(effect.id)
              && Number.isInteger(effect.blight?.dc) && effect.blight.dc > 0 && effect.blight.dc <= 999
              && Number.isInteger(effect.blight.days) && effect.blight.days >= 0 && effect.blight.days <= 99999
              && (effect.target === "area" && effect.blight.kind === "land"
                && Number.isInteger(effect.blight.radius) && effect.blight.radius > 0 && effect.blight.radius <= 200
                || effect.target === "enemy" && effect.blight.kind === "creature"
                && Number.isInteger(effect.blight.lastSaveDay) && effect.blight.lastSaveDay >= 0 && effect.blight.lastSaveDay <= effect.blight.days
                && Number.isInteger(effect.blight.constitutionDamage) && effect.blight.constitutionDamage >= 1
                && effect.blight.constitutionDamage <= effect.blight.days + 1)
              ? { blight: effect.blight } : {}),
            ...(effect.target === "enemy" && effect.id.startsWith("witch-vile-curse-active-")
              && Number.isInteger(effect.vileCurseDc) && effect.vileCurseDc > 0 && effect.vileCurseDc <= 999 ? { vileCurseDc: effect.vileCurseDc } : {}),
            ...(effect.target === "enemy" && effect.untilEnded && effect.id.startsWith("witch-reincarnation-result-")
              && Number.isInteger(effect.reincarnationPending?.hitDice) && effect.reincarnationPending.hitDice >= 1 && effect.reincarnationPending.hitDice <= 999
              && Number.isInteger(effect.reincarnationPending.constitution) && effect.reincarnationPending.constitution >= 1 && effect.reincarnationPending.constitution <= 999
              && Number.isInteger(effect.reincarnationPending.spells) && effect.reincarnationPending.spells >= 0 && effect.reincarnationPending.spells <= 30
              && Array.isArray(effect.reincarnationPending.rolls) && effect.reincarnationPending.rolls.length <= 2
              && effect.reincarnationPending.rolls.every((roll) => Number.isInteger(roll) && roll >= 1 && roll <= 100)
              ? { reincarnationPending: {
                hitDice: effect.reincarnationPending.hitDice, constitution: effect.reincarnationPending.constitution,
                spells: effect.reincarnationPending.spells, rolls: effect.reincarnationPending.rolls,
              } } : {}),
            ...(effect.target === "enemy" && effect.untilEnded && effect.id.startsWith("witch-nightmares-active-")
              && Number.isInteger(effect.nightmaresDc) && effect.nightmaresDc > 0 && effect.nightmaresDc <= 999
              ? { nightmaresDc: effect.nightmaresDc } : {}),
            ...(effect.target === "enemy" && effect.untilEnded && effect.id.startsWith("witch-waxen-image-active-")
              && Number.isInteger(effect.waxenImage?.dc) && effect.waxenImage.dc > 0 && effect.waxenImage.dc <= 999
              && Number.isInteger(effect.waxenImage.uses) && effect.waxenImage.uses > 0 && effect.waxenImage.uses <= 99
              ? { waxenImage: { dc: effect.waxenImage.dc, uses: effect.waxenImage.uses } } : {}),
            ...(effect.target === "enemy" && effect.untilEnded && effect.id.startsWith("witch-nonviolence-active-")
              && Array.isArray(effect.nonviolenceExceptions) ? { nonviolenceExceptions: effect.nonviolenceExceptions
                .filter((name) => typeof name === "string" && name.trim()).slice(0, 50).map((name) => name.trim().slice(0, 54)) } : {}),
            ...(effect.target === "allies" && effect.id === "witch-animated-hut"
              && ["tiny", "small", "medium", "large", "huge"].includes(effect.witchHut?.size)
              && ["idle", "guard", "hide", "move"].includes(effect.witchHut.mode)
              && Number.isInteger(effect.witchHut.hardness) && effect.witchHut.hardness >= 4 && effect.witchHut.hardness <= 103
              && Number.isInteger(effect.witchHut.maximumHp) && effect.witchHut.maximumHp >= 2 && effect.witchHut.maximumHp <= 1998
              && Number.isInteger(effect.witchHut.hp) && effect.witchHut.hp > 0 && effect.witchHut.hp <= effect.witchHut.maximumHp
              && Number.isInteger(effect.witchHut.dc) && effect.witchHut.dc > 0 && effect.witchHut.dc <= 999
              ? { witchHut: { size: effect.witchHut.size, mode: effect.witchHut.mode, hardness: effect.witchHut.hardness,
                hp: effect.witchHut.hp, maximumHp: effect.witchHut.maximumHp, dc: effect.witchHut.dc } } : {}),
            ...(effect.target === "enemy" && effect.untilEnded && /^witch-(abominate|animal-servant)-active-/.test(effect.id)
              && typeof effect.witchPolymorph?.form === "string" && effect.witchPolymorph.form.trim()
              && ["tiny", "small", "medium", "large"].includes(effect.witchPolymorph.size)
              && Number.isInteger(effect.witchPolymorph.baseSpeed) && effect.witchPolymorph.baseSpeed >= 0 && effect.witchPolymorph.baseSpeed <= 300
              ? { witchPolymorph: {
                form: effect.witchPolymorph.form.trim().slice(0, 54), size: effect.witchPolymorph.size, baseSpeed: effect.witchPolymorph.baseSpeed,
                lostMind: effect.witchPolymorph.lostMind === true, shapechanger: effect.witchPolymorph.shapechanger === true,
                linkBlocked: effect.witchPolymorph.linkBlocked === true,
                capabilities: Array.isArray(effect.witchPolymorph.capabilities) ? effect.witchPolymorph.capabilities
                  .filter((trait) => typeof trait === "string").slice(0, 7).map((trait) => trait.slice(0, 30)) : [],
                traits: Array.isArray(effect.witchPolymorph.traits) ? effect.witchPolymorph.traits
                  .filter((trait) => typeof trait === "string").slice(0, 50).map((trait) => trait.slice(0, 50)) : [],
                naturalAttacks: typeof effect.witchPolymorph.naturalAttacks === "string" ? effect.witchPolymorph.naturalAttacks.slice(0, 160) : "",
                mentality: typeof effect.witchPolymorph.mentality === "string" ? effect.witchPolymorph.mentality.slice(0, 100) : "",
                order: typeof effect.witchPolymorph.order === "string" ? effect.witchPolymorph.order.slice(0, 120) : "",
              } } : {}),
            ...(effect.target === "self" && effect.untilEnded && effect.id.startsWith("witch-summon-spirit-")
              && Number.isInteger(effect.spiritPact?.remainingRounds) && effect.spiritPact.remainingRounds > 0 && effect.spiritPact.remainingRounds <= 14400000
              && typeof effect.spiritPact.task === "string" && effect.spiritPact.task.trim()
              && typeof effect.spiritPact.payment === "string" && effect.spiritPact.payment.trim()
              ? { spiritPact: { remainingRounds: effect.spiritPact.remainingRounds, task: effect.spiritPact.task.trim().slice(0, 150),
                payment: effect.spiritPact.payment.trim().slice(0, 120) } } : {}),
            ...(effect.target === "allies" && effect.untilEnded && effect.id.startsWith("witch-hedge-empathic-")
              && ["poison", "disease"].includes(effect.empathicTreatment?.kind)
              && typeof effect.empathicTreatment.affliction === "string" && effect.empathicTreatment.affliction.trim()
              && Number.isInteger(effect.empathicTreatment.careRemaining)
              && effect.empathicTreatment.careRemaining >= 0 && effect.empathicTreatment.careRemaining <= 600
              ? { empathicTreatment: { kind: effect.empathicTreatment.kind, affliction: effect.empathicTreatment.affliction.trim().slice(0, 95),
                careRemaining: effect.empathicTreatment.careRemaining } } : {}),
            ...(effect.target === "allies" && effect.id.startsWith("witch-watcher-ward-health-")
              && Number.isInteger(effect.covenantHealthHp) && effect.covenantHealthHp > 0 && effect.covenantHealthHp <= 999
              ? { covenantHealthHp: effect.covenantHealthHp } : {}),
            ...(effect.target === "allies" && effect.id.startsWith("witch-watcher-ward-solace-")
              && Number.isInteger(effect.covenantResumeRounds) && effect.covenantResumeRounds >= 0 && effect.covenantResumeRounds <= 99999
              ? { covenantResumeRounds: effect.covenantResumeRounds } : {}),
            ...(effect.target === "self" && effect.id === "witch-jinx-eaten-spell" && effect.roundsRemaining <= 600
              && ["abjuration", "conjuration", "divination", "enchantment", "evocation", "illusion", "necromancy", "transmutation", "universal"].includes(effect.witchJinx?.school)
              && Number.isInteger(effect.witchJinx.spellLevel) && effect.witchJinx.spellLevel >= 0 && effect.witchJinx.spellLevel <= 9
              ? { witchJinx: effect.witchJinx } : {}),
            ...(effect.target === "enemy" && effect.id.startsWith("witch-agony-afflicted-")
              && Number.isInteger(effect.agonyDc) && effect.agonyDc > 0 && effect.agonyDc <= 999 ? { agonyDc: effect.agonyDc } : {}),
            ...(effect.untilEnded && effect.target === "enemy" && effect.id.startsWith("witch-hoarfrost-afflicted-")
              && Number.isInteger(effect.hoarfrost?.dc) && effect.hoarfrost.dc > 0 && effect.hoarfrost.dc <= 999
              && Number.isInteger(effect.hoarfrost.constitution) && effect.hoarfrost.constitution > 0 && effect.hoarfrost.constitution <= 999
              && Number.isInteger(effect.hoarfrost.constitutionDamage) && effect.hoarfrost.constitutionDamage >= 0
              && effect.hoarfrost.constitutionDamage < effect.hoarfrost.constitution
              && Number.isInteger(effect.hoarfrost.elapsedRounds) && effect.hoarfrost.elapsedRounds >= 0 && effect.hoarfrost.elapsedRounds <= 99999
              ? { hoarfrost: effect.hoarfrost } : {}),
            ...(effect.untilEnded && effect.target === "enemy" && effect.id.startsWith("witch-death-curse-active-")
              && Number.isInteger(effect.deathCurse?.dc) && effect.deathCurse.dc > 0 && effect.deathCurse.dc <= 999
              && Number.isInteger(effect.deathCurse.level) && effect.deathCurse.level >= 18 && effect.deathCurse.level <= 20
              && [1, 2, 3].includes(effect.deathCurse.stage) ? { deathCurse: effect.deathCurse } : {}),
            ...(effect.target === "enemy" && effect.id.startsWith("silkstring-snare-")
              && Number.isInteger(effect.silkstring?.escapeDc) && effect.silkstring.escapeDc > 0 && effect.silkstring.escapeDc <= 999
              && Number.isInteger(effect.silkstring.hitPoints) && effect.silkstring.hitPoints > 0 && effect.silkstring.hitPoints <= 40
              ? { silkstring: { escapeDc: effect.silkstring.escapeDc, hitPoints: effect.silkstring.hitPoints } } : {}),
            ...(effect.target === "self" && normalizeResistEnergy(effect.resistEnergy)
              ? { resistEnergy: normalizeResistEnergy(effect.resistEnergy) } : {}),
            ...(Number.isInteger(effect.daysRemaining) && effect.daysRemaining > 0
              ? { daysRemaining: Math.min(9999, effect.daysRemaining) } : {}),
            ...((effect.target === "self" || effect.target === "enemy") && Number.isInteger(effect.startsAfterRounds) && effect.startsAfterRounds > 0
              ? { startsAfterRounds: Math.min(99999, effect.startsAfterRounds) }
              : {}),
            ...(typeof effect.description === "string" && effect.description.trim()
              ? { description: effect.description.trim().slice(0, 240) }
              : {}),
            ...(Number.isInteger(effect.fastHealing) &&
            effect.fastHealing > 0 &&
            effect.fastHealing <= 20
              ? { fastHealing: effect.fastHealing }
              : {}),
            ...(Number.isInteger(effect.regeneration) &&
            effect.regeneration > 0 &&
            effect.regeneration <= 20
              ? { regeneration: effect.regeneration }
              : {}),
            ...(Array.isArray(effect.weaponIds)
              ? { weaponIds: [...new Set(effect.weaponIds.filter((id) => typeof id === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)))].slice(0, 10) }
              : {}),
            ...(Array.isArray(effect.grantedFeatIds)
              ? { grantedFeatIds: [...new Set(effect.grantedFeatIds.filter((id) => typeof id === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)))].slice(0, 20) }
              : {}),
            ...(effect.weaponEnhancementBonus === true ? { weaponEnhancementBonus: true } : {}),
            ...(effect.heldOpponent === true && effect.target === "enemy" && effect.id.startsWith("whirling-hold-sickened-")
              && (draft.grappleCondition === "grappled" || draft.grappleCondition === "pinning"
                || (grabAvoidsGrappledCondition(draft.grabHold) && (!draft.grappleCondition || draft.grappleCondition === "none")))
              ? { heldOpponent: true } : {}),
            ...(Array.isArray(effect.skillIds)
              ? { skillIds: [...new Set(effect.skillIds.filter((id) => typeof id === "string" && /^[A-Za-z][A-Za-z ()]+$/.test(id)))].slice(0, 10) }
              : {}),
            ...(typeof effect.damageType === "string" && ["cold", "electricity", "fire", "sonic", "force"].includes(effect.damageType)
              ? { damageType: effect.damageType }
              : {}),
            ...(Number.isInteger(effect.temporaryHitPointsGranted) && effect.temporaryHitPointsGranted > 0 && effect.temporaryHitPointsGranted <= 9999
              ? { temporaryHitPointsGranted: effect.temporaryHitPointsGranted }
              : {}),
            ...(effect.consumeOnUse === true ? { consumeOnUse: true } : {}),
            ...(effect.expiresWhenTemporaryHitPointsLost === true ? { expiresWhenTemporaryHitPointsLost: true } : {}),
            ...(Number.isInteger(effect.retaliationDamage) && effect.retaliationDamage > 0 && effect.retaliationDamage <= 9999
              ? { retaliationDamage: effect.retaliationDamage }
              : {}),
            ...(typeof effect.retaliationDamageType === "string" && effect.retaliationDamageType.trim()
              ? { retaliationDamageType: effect.retaliationDamageType.trim().slice(0, 40) }
              : {}),
            ...(effect.deathRelease === true ? { deathRelease: true } : {}),
            ...(effect.d20Check && typeof effect.d20Check.label === "string" && effect.d20Check.label.trim() && Number.isInteger(effect.d20Check.modifier) && effect.d20Check.modifier >= -99 && effect.d20Check.modifier <= 99 && Number.isInteger(effect.d20Check.targetDc) && effect.d20Check.targetDc >= 1 && effect.d20Check.targetDc <= 999
              ? { d20Check: { label: effect.d20Check.label.trim().slice(0, 80), modifier: effect.d20Check.modifier, targetDc: effect.d20Check.targetDc, ...(Number.isInteger(effect.d20Check.maximumSpellLevel) && effect.d20Check.maximumSpellLevel >= 0 && effect.d20Check.maximumSpellLevel <= 9 ? { maximumSpellLevel: effect.d20Check.maximumSpellLevel } : {}) } }
              : {}),
          }))
      : [],
    inventory: Array.isArray(draft.inventory)
      ? draft.inventory
          .filter(
            (entry) =>
              entry &&
              typeof entry.itemId === "string" &&
              Number.isInteger(entry.quantity) &&
              entry.quantity > 0,
          )
          .map((entry) => ({
            itemId: entry.itemId,
            quantity: Math.min(999, entry.quantity),
            equipped: entry.equipped === true,
            ...(entry.broken === true ? { broken: true } : {}),
            ...(entry.weaponSizeDelta === 1 || entry.weaponSizeDelta === 2 ? { weaponSizeDelta: entry.weaponSizeDelta }
              : entry.jotungrip === true ? { jotungrip: true } : {}),
            ...(Number.isInteger(entry.strengthRating) && entry.strengthRating > 0
              ? { strengthRating: Math.min(99, entry.strengthRating) } : {}),
            ...(Array.isArray(entry.absorptionExpended) ? {
              absorptionExpended: entry.absorptionExpended.slice(0, Math.min(999, entry.quantity))
                .map((used) => Number.isInteger(used) ? Math.max(0, Math.min(999, used)) : 0),
            } : {}),
            ...(Array.isArray(entry.iounSkillTraining) ? {
              iounSkillTraining: entry.iounSkillTraining.slice(0, Math.min(999, entry.quantity))
                .map((training) => normalizeIounSkillTraining(training) ?? null),
            } : {}),
            ...(Array.isArray(entry.storedIounSpells) ? {
              storedIounSpells: entry.storedIounSpells.slice(0, Math.min(999, entry.quantity))
                .map((stored) => normalizeStoredIounSpells(stored)),
            } : {}),
            ...(Number.isInteger(entry.enhancementBonus) &&
            entry.enhancementBonus > 0
              ? { enhancementBonus: Math.min(5, entry.enhancementBonus) }
              : {}),
          }))
      : [],
    coins: Object.fromEntries(
      ["cp", "sp", "gp", "pp"].map((coin) => [
        coin,
        Number.isInteger(draft.coins?.[coin]) && draft.coins[coin] >= 0
          ? draft.coins[coin]
          : 0,
      ]),
    ),
  };
}

const spellModifierRuleKey = (rule) => `${rule.sourceFeatureId ?? "class"}:${rule.target}:${[...(rule.spellIds ?? [])].sort().join("|")}:${[...(rule.descriptors ?? [])].sort().join("|")}:${rule.requiredOptionId ?? ""}:${Boolean(rule.conditional)}`;

function mergedSpellModifierAdjustments(...collections) {
  const byRule = new Map();
  for (const rule of collections.flat()) byRule.set(spellModifierRuleKey(rule), rule);
  return [...byRule.values()];
}

export function applyArchetype(characterClass, archetype, referenceClasses = [], spellCatalog = []) {
  if (!archetype || archetype.classId !== characterClass.id)
    return characterClass;
  const featureIds = new Set(
    archetype.replacements.flatMap(
      (replacement) => replacement.featureIds ?? [],
    ),
  );
  for (const featureId of inferArchetypeReplacementFeatureIds(characterClass, archetype)) featureIds.add(featureId);
  const progressionKeys = new Set(
    archetype.replacements.flatMap(
      (replacement) => replacement.progressionKeys ?? [],
    ),
  );
  const overrides = new Map(
    (archetype.featureOverrides ?? []).map((override) => [
      override.featureId,
      override,
    ]),
  );
  const retained = characterClass.features
    .filter(
      (feature) =>
        !featureIds.has(feature.id) &&
        !progressionKeys.has(feature.progressionKey),
    )
    .map((feature) => {
      const override = overrides.get(feature.id);
      const overridden = override ? {
        ...feature,
        summary: override.summary,
        ...(override.optionChoiceIds ? { optionChoiceIds: override.optionChoiceIds } : {}),
      } : feature;
      return feature.progressionKey === "druid-wild-shape" &&
        archetype.wildShapeLevelAdjustment
        ? {
            ...overridden,
            level: feature.level - archetype.wildShapeLevelAdjustment,
          }
        : overridden;
    })
    .filter((feature) => feature.level <= 20);
  const specializedResourceActions = [
    ...inferArchetypeTemporaryHitPointActions(archetype),
    ...inferArchetypeRerollActions(archetype),
    ...inferArchetypeSpellLikeAbilityActions(archetype),
    ...inferArchetypeResourceSpellActions(archetype),
    ...inferArchetypeTimedEffectActions(archetype),
    ...inferArchetypeChannelEnergyActions(archetype),
    ...inferArchetypeResourceDamageActions(archetype),
    ...inferArchetypeSaveEffectActions(archetype),
    ...inferArchetypeTeamworkSharingActions(archetype),
    ...inferArchetypeMartialFlexibilityActions(archetype),
  ];
  const specializedFeatureIds = new Set(specializedResourceActions.map(({ sourceFeatureId }) => sourceFeatureId));
  const inferredResourceActions = new Map();
  for (const { sourceFeatureId, action } of [
    ...specializedResourceActions,
    ...inferArchetypeResourceActions(archetype, specializedFeatureIds),
  ]) inferredResourceActions.set(sourceFeatureId, [...(inferredResourceActions.get(sourceFeatureId) ?? []), action]);
  const inferredPassiveTeamworkSharings = new Map(inferArchetypePassiveTeamworkSharings(archetype).map(({ sourceFeatureId, sharing }) => [sourceFeatureId, sharing]));
  const favoredTerrainChoiceDetails = inferredArchetypeFavoredTerrainChoiceDetails(archetype);
  const favoredEnemyChoiceDetails = inferredArchetypeFavoredEnemyChoiceDetails(archetype);
  const natureBondDetails = inferredArchetypeNatureBondDetails(archetype);
  const baseNatureBondSelector = characterClass.features.find(
    (feature) => feature.optionGroupId === "druid-nature-bonds",
  );
  const retainedNatureBondSelector = retained.some(
    (feature) => feature.optionGroupId === "druid-nature-bonds",
  );
  const selectableChoicesByFeatureId = new Map();
  for (const { sourceFeatureId, feature } of [...favoredTerrainChoiceDetails.choices, ...favoredEnemyChoiceDetails.choices])
    selectableChoicesByFeatureId.set(sourceFeatureId, [...(selectableChoicesByFeatureId.get(sourceFeatureId) ?? []), feature]);
  const replacements = archetype.replacements.flatMap(
    (replacement) => replacement.features,
  ).flatMap((feature) => (selectableChoicesByFeatureId.get(feature.id) ?? [feature])).map((feature) => ({
    ...feature,
    ...(!retainedNatureBondSelector &&
    baseNatureBondSelector &&
    natureBondDetails.fullyAutomatedFeatureIds.has(feature.id)
      ? {
          type: baseNatureBondSelector.type,
          choiceRequired: baseNatureBondSelector.choiceRequired,
          optionGroupId: baseNatureBondSelector.optionGroupId,
          progressionKey: baseNatureBondSelector.progressionKey,
        }
      : {}),
    ...(inferredResourceActions.has(feature.id) ? { resourceActions: [...(feature.resourceActions ?? []), ...inferredResourceActions.get(feature.id)] } : {}),
    ...(inferredPassiveTeamworkSharings.has(feature.id) ? { teamworkFeatSharing: inferredPassiveTeamworkSharings.get(feature.id) } : {}),
  }));
  const adjustTable = (table, adjustment, minimumSpellLevel = 0) =>
    adjustment === undefined
      ? table
      : table?.map((row) => row.map((value, spellLevel) => Math.max(0, value + (spellLevel >= minimumSpellLevel ? adjustment : 0))));
  const removesSpellcasting = archetype.removesSpellcasting ?? inferArchetypeRemovesSpellcasting(archetype);
  const characterSpellcasting = removesSpellcasting
    ? undefined
    : characterClass.spellcasting;
  const inferredSpellcastingAbility = inferredArchetypeSpellcastingAbilityDetails(archetype);
  const inferredSpellAdditions = inferArchetypeSpellAdditions(archetype, spellCatalog);
  const inferredSpellAccess = inferArchetypeSpellAccess(archetype, spellCatalog);
  const inferredSpellModifiers = inferArchetypeSpellModifiers(archetype, spellCatalog);
  const inferredWildEmpathy = inferArchetypeWildEmpathyAdjustments(archetype);
  const inferredPrecisionDamage = inferArchetypePrecisionDamageAdjustments(archetype);
  const inferredNatureBond = inferArchetypeNatureBondRules(archetype);
  const spellcastingProgressionClassId = archetype.spellcastingProgressionClassId ?? inferredSpellcastingAbility?.progressionClassId;
  const progressionSpellcasting = referenceClasses.find((item) => item.id === spellcastingProgressionClassId)?.spellcasting;
  const baseSpellcasting = progressionSpellcasting ?? characterSpellcasting;
  const spellcastingMinimumLevel = archetype.spellcastingMinimumLevel ?? inferredSpellcastingAbility?.minimumLevel;
  const gateTable = (table) => !spellcastingMinimumLevel || !table
    ? table
    : table.map((row, index) => index + 1 < spellcastingMinimumLevel ? row.map(() => 0) : row);
  const spellcastingAbility = archetype.spellcastingAbility
    ?? (inferredSpellcastingAbility && (inferredSpellcastingAbility.directAbility || inferredSpellcastingAbility.replacesAbility === characterSpellcasting?.ability)
      ? inferredSpellcastingAbility.ability
      : undefined);
  const preparedAdjustment = archetype.preparedSpellAdjustmentPerLevel ??
    (baseSpellcasting?.castingType === "prepared" && !baseSpellcasting.preparesFromSlots
      ? archetype.spellSlotAdjustmentPerLevel
      : undefined);
  const inferredSpellLevelUnlocks = baseSpellcasting?.slotsByLevel
    ? Array.from(
        {
          length: Math.max(
            0,
            ...baseSpellcasting.slotsByLevel.map((row) =>
              row.reduce((last, count, index) => (count > 0 ? index + 1 : last), 0),
            ),
          ),
        },
        (_, spellLevelIndex) =>
          Math.max(
            baseSpellcasting.slotsByLevel.findIndex((row) => (row[spellLevelIndex] ?? 0) > 0) + 1,
            spellcastingMinimumLevel ?? 1,
          ),
      )
    : undefined;
  const hasStructuredClassSkills = archetype.classSkillAdditions?.length || archetype.classSkillRemovals?.length;
  const inferredClassSkillDetails = inferArchetypeClassSkillDetails(archetype);
  const inferredClassSkills = hasStructuredClassSkills
    ? { additions: [], removals: [] }
    : { additions: inferredClassSkillDetails.additions, removals: inferredClassSkillDetails.removals };
  const inferredClassSkillReplacement = hasStructuredClassSkills ? [] : inferredClassSkillDetails.replacement;
  const inferredProficiencies = archetype.proficiencyAdjustments?.length
    ? []
    : inferArchetypeProficiencyAdjustments(archetype);
  const inferredSkillRanks = archetype.skillRanksPerLevel === undefined
    ? inferArchetypeSkillRankAdjustment(archetype)
    : undefined;
  return {
    ...characterClass,
    name: `${characterClass.name} (${archetype.name})`,
    babProgression: archetype.babProgression ?? characterClass.babProgression,
    saves: {
      ...characterClass.saves,
      ...(archetype.saveProgressionOverrides ?? {}),
    },
    skillRanksPerLevel:
      archetype.skillRanksPerLevel ??
      (inferredSkillRanks?.operation === "replace"
        ? inferredSkillRanks.value
        : characterClass.skillRanksPerLevel + (inferredSkillRanks?.value ?? 0)),
    hitDie: archetype.hitDie ?? characterClass.hitDie,
    proficiencyAdjustments: [
      ...(characterClass.proficiencyAdjustments ?? []),
      ...(archetype.proficiencyAdjustments ?? inferredProficiencies),
    ],
    weaponUseAdjustments: [
      ...(characterClass.weaponUseAdjustments ?? []),
      ...(archetype.weaponUseAdjustments ?? []),
    ],
    arcaneSpellFailure: archetype.arcaneSpellFailure ?? characterClass.arcaneSpellFailure,
    optionGroupAugmentations: [
      ...(characterClass.optionGroupAugmentations ?? []),
      ...(archetype.optionGroupAugmentations ?? []),
    ],
    optionClassSkillExclusions: [
      ...new Set([...(characterClass.optionClassSkillExclusions ?? []), ...(archetype.optionClassSkillExclusions ?? [])]),
    ],
    fixedOptionGrants: [
      ...(characterClass.fixedOptionGrants ?? []),
      ...(archetype.fixedOptionGrants ?? []),
    ],
    spellListAdditions: {
      ...(characterClass.spellListAdditions ?? {}),
      ...inferredSpellAdditions.spellListAdditions,
      ...inferredSpellAccess.spellListAdditions,
      ...(archetype.spellListAdditions ?? {}),
    },
    spellListExclusions: [...new Set([
      ...(characterClass.spellListExclusions ?? []),
      ...inferredSpellAccess.spellListExclusions,
      ...(archetype.spellListExclusions ?? []),
      ...spellCatalog.filter((spell) => archetype.spellDescriptorExclusions?.some((descriptor) => spellHasDescriptor(spell, descriptor))).map(({ id }) => id),
    ])],
    spellModifierAdjustments: mergedSpellModifierAdjustments(
      characterClass.spellModifierAdjustments ?? [],
      inferredSpellModifiers,
      archetype.spellModifierAdjustments ?? [],
    ),
    wildEmpathyAdjustments: [
      ...(characterClass.wildEmpathyAdjustments ?? []),
      ...inferredWildEmpathy,
      ...(archetype.wildEmpathyAdjustments ?? []),
    ],
    precisionDamageAdjustments: [
      ...(characterClass.precisionDamageAdjustments ?? []),
      ...inferredPrecisionDamage,
      ...(archetype.precisionDamageAdjustments ?? []),
    ],
    spellListClassId: archetype.spellListClassId ?? inferredSpellcastingAbility?.spellListClassId ?? characterClass.spellListClassId,
    bonusSpellAdditions: {
      ...(characterClass.bonusSpellAdditions ?? {}),
      ...inferredSpellAdditions.bonusSpellAdditions,
      ...(archetype.bonusSpellAdditions ?? {}),
    },
    spellGrants: [...new Map([
      ...(characterClass.spellGrants ?? []),
      ...(inferredSpellAdditions.spellGrants ?? []),
      ...(archetype.spellGrants ?? []),
    ].map((grant) => [`${grant.mode}:${grant.spellId}`, grant])).values()],
    bonusSpellReplacementClassLevels: [...new Set([
      ...(characterClass.bonusSpellReplacementClassLevels ?? []),
      ...(inferredSpellAdditions.bonusSpellReplacementClassLevels ?? []),
      ...(archetype.bonusSpellReplacementClassLevels ?? []),
    ])].sort((left, right) => left - right),
    spellcasting: baseSpellcasting
      ? {
          ...baseSpellcasting,
          ability: spellcastingAbility ?? characterSpellcasting?.ability ?? baseSpellcasting.ability,
          castingType: inferredSpellcastingAbility?.castingType ?? baseSpellcasting.castingType,
          tradition: inferredSpellcastingAbility?.tradition ?? spellcastingTradition(characterClass) ?? baseSpellcasting.tradition,
          slotsByLevel: gateTable(adjustTable(baseSpellcasting.slotsByLevel, archetype.spellSlotAdjustmentPerLevel, archetype.spellSlotAdjustmentMinimumSpellLevel)),
          preparedByLevel: gateTable(adjustTable(baseSpellcasting.preparedByLevel, preparedAdjustment)),
          knownByLevel: gateTable(adjustTable(baseSpellcasting.knownByLevel, archetype.spellsKnownAdjustmentPerLevel)),
          spellLevelUnlocks: (baseSpellcasting.spellLevelUnlocks ?? inferredSpellLevelUnlocks)?.map(
            (unlockLevel) => Math.max(unlockLevel, spellcastingMinimumLevel ?? 1),
          ),
          arcaneSpellFailure: archetype.arcaneSpellFailure ?? baseSpellcasting.arcaneSpellFailure,
        }
      : undefined,
    spellSlotAdjustmentPerLevel: archetype.spellSlotAdjustmentPerLevel,
    spellcastingAbilityScoreBonus: archetype.spellcastingAbilityScoreBonus ?? characterClass.spellcastingAbilityScoreBonus,
    spellSlotAdjustmentMinimumSpellLevel: archetype.spellSlotAdjustmentMinimumSpellLevel,
    recentSpellLevelsKnownCount: archetype.recentSpellLevelsKnownCount,
    recentSpellLevelsKnownDivisor: archetype.recentSpellLevelsKnownDivisor,
    preparedSpellAdjustmentPerLevel: archetype.preparedSpellAdjustmentPerLevel,
    spellsKnownAdjustmentPerLevel: archetype.spellsKnownAdjustmentPerLevel,
    companionGrants: [
      ...(characterClass.companionGrants ?? []),
      ...resolvedArchetypeCompanionGrants(archetype),
    ],
    companionProgressionAdjustments: [
      ...(characterClass.companionProgressionAdjustments ?? []),
      ...(archetype.companionProgressionAdjustments ?? []),
    ],
    unarmedDamageProgressions: [
      ...(characterClass.unarmedDamageProgressions ?? []),
      ...(archetype.unarmedDamageProgressions ?? []),
    ],
    wildShapeLevelAdjustment:
      archetype.wildShapeLevelAdjustment ??
      characterClass.wildShapeLevelAdjustment,
    druidNatureBondOptionIds: archetype.druidNatureBondOptionIds ?? (inferredNatureBond.natureBondOptionIds.length ? inferredNatureBond.natureBondOptionIds : characterClass.druidNatureBondOptionIds),
    druidAnimalCompanionIds: archetype.druidAnimalCompanionIds ?? (inferredNatureBond.animalCompanionIds.length ? inferredNatureBond.animalCompanionIds : characterClass.druidAnimalCompanionIds),
    druidDomainIds: archetype.druidDomainIds ?? (inferredNatureBond.domainIds.length ? inferredNatureBond.domainIds : characterClass.druidDomainIds),
    rangerCombatStyleIds:
      archetype.rangerCombatStyleIds ?? characterClass.rangerCombatStyleIds,
    mountedCompanionOnly:
      archetype.mountedCompanionOnly ?? characterClass.mountedCompanionOnly,
    classSkills: inferredClassSkillReplacement.length ? inferredClassSkillReplacement : [
      ...new Set(
        characterClass.classSkills
          .filter(
            (skill) => ![...(archetype.classSkillRemovals ?? []), ...inferredClassSkills.removals].includes(skill),
          )
          .concat(archetype.classSkillAdditions ?? [], inferredClassSkills.additions),
      ),
    ],
    features: [...retained, ...replacements].sort(
      (left, right) =>
        left.level - right.level || left.name.localeCompare(right.name),
    ),
  };
}

const archetypeKnowledgeSkills = ["Knowledge (arcana)", "Knowledge (dungeoneering)", "Knowledge (engineering)", "Knowledge (geography)", "Knowledge (history)", "Knowledge (local)", "Knowledge (nature)", "Knowledge (nobility)", "Knowledge (planes)", "Knowledge (religion)"];
const archetypeSkillPattern = /(?<![A-Za-z])(?:all Knowledge skills|Knowledge \((?:all|arcane|arcana|dungeoneering|engineering|geography|history|local|nature|nobility|planes|religion)\)|Use Magic Device|Sl(?:ei|i)ght of Hand|Sense Motive|Handle Animal|Disable Device|Escape Artist|Acrobatics|Appraise|Bluff|Climb|Craft(?: \([^)]+\))?|Diplomacy|Disguise|Fly|Healing|Heal|Intimidate|Linguistics|Perception|Perform(?: \([^)]+\))?|Profession(?: \([^)]+\))?|Ride|Spellcraft|Stealth|Survival|Swim)(?![A-Za-z])/gi;

function namedArchetypeSkills(text, exactSkills) {
  return [...String(text).matchAll(archetypeSkillPattern)].flatMap(match => {
    if (exactSkills?.has(match[0])) return [match[0]];
    const skill = match[0]
      .replace(/^Healing$/i, "Heal")
      .replace(/^Knowledge \(arcane\)$/i, "Knowledge (arcana)")
      .replace(/^(Craft|Perform|Profession) \([^)]+\)$/i, "$1");
    if (/^(?:all Knowledge skills|Knowledge \(all\))$/i.test(skill)) return archetypeKnowledgeSkills;
    if (/^Slight of Hand$/i.test(skill)) return ["Sleight of Hand"];
    return [skill];
  });
}

function inferArchetypeClassSkillDetails(archetype) {
  const additions = new Set();
  const removals = new Set();
  const features = (archetype?.replacements ?? []).flatMap(item => item.features ?? []);
  const replacements = new Set();
  const sentenceRecords = [];
  for (const feature of features) {
    const featureName = String(feature.name ?? "").replace(/\s*\([^)]+\)\s*$/, "");
    const classSkillFeature = /^(?:Class Skills?|Skills?)$/i.test(featureName);
    const sentences = String(feature.summary ?? "")
      .replace(/doesn(?:'|’|â€™)t/gi, "does not")
      .split(/(?<=[.!?])\s+/)
      .filter(Boolean);
    for (const [sentenceIndex, sentence] of sentences.entries()) {
      if (sentence.length > 1200) continue;
      if ((!classSkillFeature && !/class skills?/i.test(sentence)) || /(?:companion|eidolon|familiar|homunculus).*class skills?/i.test(sentence)) continue;
      const addPatterns = [
        /(?:adds?|gains?|has|receives?|treats?)\s+(.+?)\s+(?:to (?:his|her|their|the)?\s*(?:list of )?class skills?|as (?:a )?class skills?)/gi,
        /(?:and\s+)?adds?\s+(.+?)(?=\s+(?:in place of|instead of|to (?:his|her|their|the) (?:list|class skills?))|[.;]|$)/gi,
        /(?:instead,?\s+)?(?:he|she|they) receives?\s+(.+?)(?=\s+in addition to|[.;]|$)/gi,
        /(.+?)\s+are (?:all )?class skills for/gi,
        /(.+?)\s+is a class skill for/gi,
      ];
      const removePatterns = [
        /(?:does not gain|do not gain|doesn't receive|does not receive|removes?|loses?|eliminate)\s+(.+?)(?:\s+(?:as|from).*?class skills|[.;]|$)/gi,
        /(?:but|and) not\s+(.+?)(?=,\s*(?:and|but)\s+(?:adds?|gains?|receives?)|[.;]|$)/gi,
        /instead of\s+(.+?)(?:\s+as class skills?|[.;]|$)/gi,
        /in place of\s+(.+?)(?:\s+as class skills?|[.;]|$)/gi,
        /replace(?:s)?\s+(.+?)\s+as class skills?/gi,
        /(.+?)\s+(?:are|is) not (?:a )?class skills?/gi,
        /(?:as )?replacements? for\s+(.+?)(?:[.;]|$)/gi,
      ];
      for (const pattern of addPatterns) for (const match of sentence.matchAll(pattern)) for (const skill of namedArchetypeSkills(match[1])) additions.add(skill);
      for (const pattern of removePatterns) for (const match of sentence.matchAll(pattern)) for (const skill of namedArchetypeSkills(match[1])) removals.add(skill);
      const replacement = sentence.match(/\bclass skills are\s+(.+?)(?:[.;]|$)/i);
      if (replacement) for (const skill of namedArchetypeSkills(replacement[1])) replacements.add(skill);
      const bareList = classSkillFeature && sentences.length === 1 && !/\b(?:add|gain|receive|remove|lose|eliminate|class skills?)\b/i.test(sentence)
        ? namedArchetypeSkills(sentence)
        : [];
      for (const skill of bareList) replacements.add(skill);
      sentenceRecords.push({ feature, sentence, sentenceIndex, classSkillFeature });
    }
  }
  for (const skill of removals) additions.delete(skill);
  const inferred = { additions: [...additions], removals: [...removals], replacement: [...replacements] };
  const hasStructuredChanges = (archetype?.classSkillAdditions?.length ?? 0) + (archetype?.classSkillRemovals?.length ?? 0) > 0;
  const appliedSkills = new Set(hasStructuredChanges
    ? [...(archetype.classSkillAdditions ?? []), ...(archetype.classSkillRemovals ?? [])]
    : [...inferred.additions, ...inferred.removals, ...inferred.replacement]);
  const sentenceCoverage = sentenceRecords.flatMap(({ feature, sentence, sentenceIndex, classSkillFeature }) => {
    if (classSkillFeature && archetype.optionClassSkillExclusions?.includes("oracle-mysteries") &&
      /\bgains no additional class skills from (?:her|his|their) mystery\.?$/i.test(sentence)) {
      return [{ sourceFeatureId: feature.id, sentenceIndex }];
    }
    const mentionedSkills = [...new Set(namedArchetypeSkills(sentence, appliedSkills))];
    if (!mentionedSkills.length || !mentionedSkills.every(skill => appliedSkills.has(skill))) return [];
    if (!classSkillFeature && !/class skills?/i.test(sentence)) return [];
    const singleSentenceFeature = String(feature.summary ?? "").split(/(?<=[.!?])\s+/).filter(Boolean).length === 1;
    if (classSkillFeature && !singleSentenceFeature && !/class skills?|\b(?:add|eliminate|gain|lose|receive|remove)\b/i.test(sentence)) return [];
    return [{ sourceFeatureId: feature.id, sentenceIndex }];
  });
  const fullyAutomatedFeatureIds = features.filter(feature => {
    const name = String(feature.name ?? "").replace(/\s*\([^)]+\)\s*$/, "");
    const text = String(feature.summary ?? "").replace(/\s+/g, " ").trim();
    if (!/^(?:Class Skills?|Skills?)$/i.test(name) || text.length > 600) return false;
    const sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean);
    if (!sentences.length || /(?:companion|eidolon|familiar|homunculus).*class skills?/i.test(text)) return false;
    const covered = new Set(sentenceCoverage.filter(entry => entry.sourceFeatureId === feature.id).map(entry => entry.sentenceIndex));
    return covered.size > 0 && sentences.every((sentence, index) =>
      covered.has(index) || archetypeReplacementBoilerplate(sentence) ||
      (!/\d|\b(?:add|bonus|class skills?|gain|has|level|receive|remove|skill ranks?)\b/i.test(sentence) && index < Math.min(...covered)),
    );
  }).map(feature => feature.id);
  return { ...inferred, fullyAutomatedFeatureIds, sentenceCoverage };
}

export function inferArchetypeClassSkillChanges(archetype) {
  const { additions, removals } = inferArchetypeClassSkillDetails(archetype);
  return { additions, removals };
}

function namedArchetypeProficiencies(fragment) {
  const text = String(fragment)
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
  const results = [];
  const add = (category, proficiency) => {
    if (!results.some(item => item.category === category && item.proficiency === proficiency))
      results.push({ category, proficiency });
  };
  if (/\b(?:all simple weapons?|simple weapons|simple and martial weapons)\b/i.test(text)) add("weapon", "All simple weapons");
  if (/\b(?:all martial weapons?|simple and martial weapons)\b/i.test(text) || (/\bmartial weapons?\b/i.test(text) && !/\b(?:one|two)-?handed martial weapons?\b/i.test(text))) add("weapon", "All martial weapons");
  if (/\bone-?handed and two-?handed firearms?\b/i.test(text)) {
    add("weapon", "One-handed firearms");
    add("weapon", "Two-handed firearms");
  } else {
    if (/\bone-?handed firearms?\b/i.test(text)) add("weapon", "One-handed firearms");
    if (/\btwo-?handed firearms?\b/i.test(text)) add("weapon", "Two-handed firearms");
  }
  if (/\btwo-?handed martial weapons?\b/i.test(text)) add("weapon", "Two-handed martial weapons");
  if (/\bone martial weapon\b/i.test(text)) add("weapon", "One martial weapon (choice)");
  if (/\ball thrown weapons\b/i.test(text)) add("weapon", "All thrown weapons");
  if (/\ball monk weapons\b|\ball weapons from the monk weapon group\b/i.test(text)) add("weapon", "All monk weapons");
  if (/\b(?:(?:his|her|their|the) deity(?:'|’|â€™)s favored weapon|favored weapon of (?:his|her|their|the) deity)\b/i.test(text)) add("weapon", "Deity's favored weapon");
  if (/\ball firearms?\b/i.test(text) || (/\bfirearms?\b/i.test(text) && !/\b(?:one|two)-?handed firearms?\b/i.test(text))) add("weapon", "Firearms");
  for (const armor of ["light", "medium", "heavy", "leather", "hide"])
    if (new RegExp(`\\b${armor} armors?\\b`, "i").test(text)) add("armor", `${armor[0].toUpperCase()}${armor.slice(1)} armor`);
  for (const armor of ["light", "medium", "heavy"])
    if (new RegExp(`\\b${armor}(?:,| and| or)(?: light| medium| heavy)+ armor\\b`, "i").test(text)) add("armor", `${armor[0].toUpperCase()}${armor.slice(1)} armor`);
  if (/\b(?:any|all) (?:type(?:s)? of )?armors?\b/i.test(text)) add("armor", "All armor");
  if (/\ball armors? and shields?\b/i.test(text)) add("shield", "All shields");
  if (/\btower shields?\b/i.test(text) && !/(?:except|but not|not with) tower shields?/i.test(text)) add("shield", "Tower shields");
  if (/\bbucklers?\b/i.test(text)) add("shield", "Bucklers");
  if (/\bshields?\b/i.test(text) && (!/\b(?:bucklers?|light shields?|heavy shields?|tower shields?)\b/i.test(text) || /\bshields?\s+(?:but not|except)/i.test(text)))
    add("shield", "All shields");

  const residual = text
    .replace(/\([^)]*\)/g, "")
    .replace(/\b(?:all )?simple and martial weapons?\b/gi, "")
    .replace(/\b(?:all )?(?:simple|martial) weapons?\b/gi, "")
    .replace(/\bone-?handed and two-?handed firearms?\b/gi, "")
    .replace(/\b(?:one|two)-?handed (?:firearms?|martial weapons?)\b/gi, "")
    .replace(/\ball (?:thrown|monk) weapons\b/gi, "")
    .replace(/\ball weapons from the monk weapon group\b/gi, "")
    .replace(/\b(?:all )?firearms?\b/gi, "")
    .replace(/\b(?:light|medium|heavy|leather|hide) armors?\b/gi, "")
    .replace(/\b(?:any|all) (?:type(?:s)? of )?armors?\b/gi, "")
    .replace(/\b(?:bucklers?|light shields?|heavy shields?|tower shields?|shields?)\b/gi, "");
  for (const raw of residual.split(/,|\band\b|\bplus\b/gi)) {
    const value = raw
      .trim()
      .replace(/^(?:(?:with|the|a|an|one|any|or|including|as well as|in addition to|proficiency in|proficiency with|(?:his|her|their) proficiency with)\s+)+/i, "")
      .replace(/\s+exotic weapon$/i, "")
      .replace(/\s+(?:as weapons?|as a weapon)$/i, "")
      .trim();
    if (!value || value.length > 45 || /^(?:or|with|only|all|including|as well as|proficiency with|it|its use|light|medium|heavy|all (?:light|medium|heavy)|one-?handed|two-?handed)$/i.test(value) || /\bor\b/i.test(value) || /\b(?:armors?|shields?|weapons?|proficien|normal|choos|class|feat|spell|bloodline)\b/i.test(value)) continue;
    if (/^[a-z][a-z' -]+$/i.test(value)) add("weapon", value.replace(/\b\w/g, letter => letter.toUpperCase()));
  }
  return results;
}

function inferArchetypeProficiencyDetails(archetype, includeFullyAutomatedFeatureIds = true) {
  const grouped = new Map();
  let replacementCategories = new Set();
  const record = (operation, fragment) => {
    const normalizedFragment = String(fragment).replace(/\((?:with the exception of|except(?: for)?) ([^)]+)\)/gi, " but not $1");
    const exclusion = normalizedFragment.match(/^(.*?)(?:,?\s+(?:but not(?: with)?|except(?: for)?)\s+)(.+)$/i);
    const includedFragment = exclusion ? exclusion[1] : normalizedFragment;
    for (const { category, proficiency } of namedArchetypeProficiencies(includedFragment)) {
      const effectiveOperation = operation === "add" && replacementCategories.has(category) ? "replace" : operation;
      const key = `${category}:${effectiveOperation}`;
      if (!grouped.has(key)) grouped.set(key, new Set());
      grouped.get(key).add(proficiency);
    }
    if (exclusion) record(operation === "add" ? "remove" : "add", exclusion[2]);
  };
  const features = (archetype?.replacements ?? []).flatMap(item => item.features ?? []);
  for (const feature of features) {
    if (!/proficien/i.test(`${feature.name ?? ""} ${feature.summary ?? ""}`)) continue;
    if (/(?:companion|eidolon|familiar|homunculus|mount).*proficien/i.test(feature.summary ?? "") && !/proficien/i.test(feature.name ?? "")) continue;
    const text = String(feature.summary ?? "")
      .replace(/(?:isn|aren|doesn|don)(?:'|’|â€™|Ã¢â‚¬â„¢)t/gi, match => match.toLowerCase().startsWith("isn") ? "is not" : match.toLowerCase().startsWith("aren") ? "are not" : match.toLowerCase().startsWith("doesn") ? "does not" : "do not")
      .replace(/\s+/g, " ");
    const replacementTail = text.match(/This (?:ability )?replaces ([^.]+)\.?$/i)?.[1] ?? "";
    replacementCategories = new Set();
    if (/proficien/i.test(replacementTail) && !/proficiency with\b/i.test(replacementTail)) {
      if (/weapon/i.test(replacementTail)) replacementCategories.add("weapon");
      if (/armor/i.test(replacementTail)) {
        replacementCategories.add("armor");
        replacementCategories.add("shield");
      }
    }
    const replaceOnly = text.match(/(?:is|are) proficient (?:with|in) (?:only (.+?)|(.+?) only)(?:[.;]|$)/i);
    if (replaceOnly) record("replace", replaceOnly[1] ?? replaceOnly[2]);
    if (/picks? one martial weapon[^.]{0,100}becomes? proficient/i.test(text))
      record("add", "one martial weapon");
    const negativePatterns = [
      /(?:is|are) not proficient (?:with|in) (.+?)(?:[.;]|$)/gi,
      /(?:does not|do not) gain (?:weapon |armor |shield )?proficiency (?:with|in) (.+?)(?:(?:,? and must)|[.;]|$)/gi,
      /loses? (?:his |her |their )?proficiency with (.+?)(?=,\s*but|[.;]|$)/gi,
      /loses? (?!(?:his |her |their )?proficiency with)(.+?) proficiency(?=,? and|[.;]|$)/gi,
      /\bbut not (?:with )?(.+?)(?:[.;]|$)/gi,
      /replaces? (?:his|her|their|the)?\s*proficiency with (.+?)(?:[.;]|$)/gi,
      /replaces? [^.]{0,100}?proficiency with (.+?)(?:[.;]|$)/gi,
    ];
    const positivePatterns = [
      /(?:is|are) proficient (?:with|in) (?!only\b)(.+?)(?=,?\s+but\s+(?:loses?|does not|is not)|[.;]|$)/gi,
      /gains? (?:weapon |armor |shield )?proficiency (?:with|in) (.+?)(?=,?\s+but\s+(?:loses?|does not|is not)|[.;]|$)/gi,
      /\bbut gains? (?:weapon |armor |shield )?proficiency (?:with|in) (.+?)(?:[.;]|$)/gi,
      /gains? (?!proficiency\b)(.+?) proficiency(?=,?\s+(?:and|but)|[.;]|$)/gi,
      /becomes? proficient (?:with|in)(?: the use of)? (.+?)(?:[.;]|$)/gi,
      /treats? (.+?) as (?:a )?simple weapon/gi,
    ];
    for (const pattern of negativePatterns) for (const match of text.matchAll(pattern)) record("remove", match[1]);
    for (const pattern of positivePatterns) for (const match of text.matchAll(pattern)) {
      if (/(?:does not|do not|is not|are not)\s*$/i.test(text.slice(Math.max(0, match.index - 16), match.index))) continue;
      if (replaceOnly && match.index === replaceOnly.index) continue;
      record("add", match[1]);
    }
  }
  const adjustments = [...grouped.entries()].map(([key, proficiencies]) => {
    const [category, operation] = key.split(":");
    return { category, operation, proficiencies: [...proficiencies] };
  });
  const explicit = archetype?.proficiencyAdjustments ?? [];
  const applied = explicit.length ? explicit : adjustments;
  if (!includeFullyAutomatedFeatureIds) return { adjustments, fullyAutomatedFeatureIds: [], sentenceCoverage: [] };
  const sentenceCoverage = explicit.length ? features.flatMap(feature =>
    archetypeRuleSentences(feature.summary).flatMap((sentence, sentenceIndex) =>
      /proficien/i.test(sentence) ? [{ sourceFeatureId: feature.id, sentenceIndex }] : [],
    ),
  ) : [];
  const fullyAutomatedFeatureIds = features.filter(feature => {
    const name = String(feature.name ?? "").replace(/\s*\([^)]+\)\s*$/, "");
    const text = String(feature.summary ?? "").replace(/\s+/g, " ").trim();
    if (!/^(?:Weapon and Armor|Armor and Weapon|Armor|Weapon) Proficienc(?:y|ies)$/i.test(name) || text.length > 400) return false;
    const ruleText = text.replace(/\s+This (?:ability )?(?:alters|replaces|modifies) [^.]*?proficienc(?:y|ies)\.?$/i, "").trim();
    const ruleSentences = ruleText.split(/(?<=[.!?])\s+/).filter(Boolean);
    if (ruleSentences.length !== 1 && !(explicit.length && ruleSentences.every(sentence => /proficien/i.test(sentence)))) return false;
    if (/arcane spell failure|flurry of blows|class skills?|levels? stack|bonus feats?|chooses?|choices?|\bcan use\b|\bone exotic\b|\bone-handed simple\b|\bdisarm or trip\b/i.test(text)) return false;
    if (explicit.length && ruleSentences.every(sentence => /proficien/i.test(sentence))) return true;
    const supportedMixedRule = /gains? proficiency (?:with|in) .+?,\s*but not (?:with )?.+/i.test(ruleText)
      || /(?:is|are) proficient (?:with|in) .+?\s+but not(?: with)? .+/i.test(ruleText)
      || /loses? (?:his |her |their )?proficiency with .+?,\s*but gains? proficiency (?:with|in) .+/i.test(ruleText);
    const supportedSimpleLossRule = /^.+?\s+loses? (?:proficiency with .+|.+ proficiency)\.?$/i.test(ruleText);
    if (/\bbut\b|\bloses?\b/i.test(ruleText) && !supportedMixedRule && !supportedSimpleLossRule) return false;
    if (/all martial weapon proficiencies except|favored weapon of|\bincluding\b|,\s*but\s+loses?\b/i.test(text)) return false;
    const local = inferArchetypeProficiencyDetails({ replacements: [{ features: [feature] }] }, false).adjustments;
    if (!local.length) return false;
    if (!explicit.length && /\b(?:is|are) proficient\b/i.test(text) && !/\bin addition\b/i.test(text) && !/\bonly\b/i.test(text) && !local.some(adjustment => adjustment.operation === "replace")) return false;
    if (local.some(adjustment => adjustment.proficiencies.some(value => /\b(?:including|loses? proficiency|but)\b|^the\s|^All (?:Light|Medium|Heavy)$/i.test(value)))) return false;
    return local.every(expected => {
      const match = applied.find(candidate => candidate.category === expected.category
        && (candidate.operation === expected.operation || (explicit.length && expected.operation === "add" && candidate.operation === "replace")));
      return match && expected.proficiencies.every(value => match.proficiencies.includes(value));
    });
  }).map(feature => feature.id);
  return { adjustments, fullyAutomatedFeatureIds, sentenceCoverage };
}

export function inferArchetypeProficiencyAdjustments(archetype) {
  return inferArchetypeProficiencyDetails(archetype).adjustments;
}

function inferArchetypeSkillRankDetails(archetype) {
  const features = (archetype?.replacements ?? []).flatMap(item => item.features ?? []);
  const sentenceCoverage = [];
  for (const feature of features) {
    const text = `${feature.name ?? ""} ${feature.summary ?? ""}`.replace(/\s+/g, " ");
    if (/(?:companion|eidolon|familiar|homunculus|phantom|mount).*skill ranks?/i.test(text)) continue;
    const fixed = text.match(/Skill Ranks per Level\s*:?\s*(\d+)\s*\+\s*(?:Int|Intelligence)\s+modifier/i);
    if (fixed) {
      const value = Number(fixed[1]);
      if (value >= 1 && value <= 12) return {
        adjustment: { operation: "replace", value },
        fullyAutomatedFeatureIds: /^Skill Ranks per Level$/i.test(feature.name ?? "") && /^\d+\s*\+\s*(?:Int|Intelligence)\s+modifier\.?$/i.test(feature.summary ?? "") ? [feature.id] : [],
        sentenceCoverage,
      };
    }
    const sentences = archetypeRuleSentences(feature.summary);
    for (const [sentenceIndex, sentence] of sentences.entries()) {
      const replacement = sentence.match(/(?:gains?|receives?|has) a number of skill ranks equal to (\d+) \+ (?:his|her|their) Intelligence modifier (?:at each|each|per) level,? instead of (?:a (?:normal )?)?number of skill ranks equal to (\d+)/i)
        ?? sentence.match(/(?:gains?|receives?|has) (\d+) skill ranks?(?: \(plus a number of ranks equal to (?:his|her|their) Intelligence modifier\)| \+ (?:his|her|their) Intelligence modifier)? (?:at each|each|per) level instead of (?:a (?:normal )?)?(?:number of skill ranks equal to )?(\d+)/i);
      if (!replacement) continue;
      const value = Number(replacement[1]);
      if (value < 1 || value > 12 || value === Number(replacement[2])) continue;
      sentenceCoverage.push({ sourceFeatureId: feature.id, sentenceIndex });
      return { adjustment: { operation: "replace", value }, fullyAutomatedFeatureIds: [], sentenceCoverage };
    }
    const additive = text.match(/(?:gains?|receives?)\s+(\d+)\s+(?:additional|bonus) skill ranks?\s+(?:at each|each|per) level/i);
    if (additive) {
      const value = Number(additive[1]);
      if (value >= 1 && value <= 6) return { adjustment: { operation: "add", value }, fullyAutomatedFeatureIds: [], sentenceCoverage };
    }
  }
  return { adjustment: undefined, fullyAutomatedFeatureIds: [], sentenceCoverage };
}

export function inferArchetypeSkillRankAdjustment(archetype) {
  return inferArchetypeSkillRankDetails(archetype).adjustment;
}

function archetypeReplacementKeys(archetype, characterClass) {
  return new Set(
    [
      ...(archetype?.replacements
      ?.flatMap((replacement) => [
        ...(replacement.featureIds ?? []).map((id) => `feature:${id}`),
        ...(replacement.progressionKeys ?? []).map(
          (key) => `progression:${key}`,
        ),
      ]) ?? []),
      ...(archetype?.modifiedFeatureIds ?? []).map((id) => `feature:${id}`),
      ...(characterClass ? inferArchetypeReplacementFeatureIds(characterClass, archetype).map((id) => `feature:${id}`) : []),
    ].filter((key) => !key.startsWith("feature:nested-")),
  );
}

export function archetypeConflictReasons(left, right, characterClass) {
  if (!left || !right) return [];
  if (left.classId !== right.classId)
    return ["Archetypes belong to different classes."];
  const leftKeys = archetypeReplacementKeys(left, characterClass);
  const conflicts = [...archetypeReplacementKeys(right, characterClass)].filter((key) =>
    leftKeys.has(key),
  );
  const nested = (left.nestedReplacements ?? []).filter((replacement) =>
    (right.nestedReplacements ?? []).some(
      (candidate) => candidate.toLowerCase() === replacement.toLowerCase(),
    ),
  );
  return [
    ...conflicts.map(
      (key) =>
        `Both replace ${key.replace(/^(feature|progression):/, "").replace(/-/g, " ")}.`,
    ),
    ...nested.map((replacement) => `Both replace ${replacement}.`),
  ];
}

export function compatibleArchetypes(selected, candidate, characterClass) {
  return !selected.some(
    (archetype) => archetypeConflictReasons(archetype, candidate, characterClass).length > 0,
  );
}

export function archetypeEligibilityIssues(archetype, context = {}) {
  if (!archetype) return ["Archetype is unavailable."];
  const issues = [...(archetype.manualRequirements ?? [])];
  if (archetype.singleClassOnly && ((context.classId && context.classId !== archetype.classId)
    || Object.entries(context.classLevels ?? {}).some(([id, level]) => id !== archetype.classId && level > 0)))
    issues.push("Requires all character levels in the starting class.");
  for (const requirement of archetype.requirements ?? []) {
    if (prerequisiteMet(requirement, context)) continue;
    if (requirement.type === "alignment")
      issues.push(`Requires ${requirement.allowed.map(characterAlignmentLabel).join(" or ")} alignment.`);
    else if (requirement.type === "ancestry")
      issues.push(`Requires ${requirement.id.replace(/-/g, " ")} ancestry.`);
    else if (
      requirement.type === "any" &&
      requirement.prerequisites.every((item) => item.type === "ancestry")
    ) {
      issues.push(
        `Requires ${requirement.prerequisites.map((item) => item.id.replace(/-/g, " ")).join(" or ")} ancestry.`,
      );
    } else if (requirement.type === "any" && requirement.prerequisites.every(({ type }) => type === "racial-trait-name" || type === "feat")) {
      issues.push(`Requires ${requirement.prerequisites.map((item) => item.type === "racial-trait-name"
        ? `a racial trait with “${item.contains}” in its name`
        : `the ${item.id.replace(/-/g, " ")} feat`).join(" or ")}.`);
    } else issues.push("Has an unmet requirement.");
  }
  const allowedAlignments = inferArchetypeAllowedAlignments(archetype);
  if (allowedAlignments.length && !allowedAlignments.includes(context.alignment))
    issues.push(`Requires ${allowedAlignments.map(characterAlignmentLabel).join(" or ")} alignment.`);
  return [...new Set(issues)];
}

export function applyArchetypes(characterClass, archetypes = [], referenceClasses = [], spellCatalog = []) {
  const selected = archetypes.filter(
    (archetype) => archetype?.classId === characterClass.id,
  );
  for (let index = 0; index < selected.length; index += 1) {
    for (let other = index + 1; other < selected.length; other += 1) {
      const conflicts = archetypeConflictReasons(
        selected[index],
        selected[other],
        characterClass,
      );
      if (conflicts.length)
        throw new Error(
          `${selected[index].name} conflicts with ${selected[other].name}: ${conflicts.join(" ")}`,
        );
    }
  }
  const applied = selected.reduce(
    (current, archetype) => applyArchetype(current, archetype, referenceClasses, spellCatalog),
    characterClass,
  );
  return selected.length
    ? {
        ...applied,
        name: `${characterClass.name} (${selected.map((archetype) => archetype.name).join(" + ")})`,
      }
    : applied;
}

export function archetypeAdvisoryFeatureIds(archetype) {
  const advisoryIntroduction = /^(?:The )?following .{0,100}?(?:complement|fit|are recommended for|work well with) (?:the |this )?.{0,80}archetype\s*:/i;
  const mechanicalRule = /(?:\b(?:can|may) (?:choose|select|take)|\bin place of\b|\bin addition to\b|\bgains?\b|\breplaces?\b|\brequires?\b|\bmust\b|\bAt \d+(?:st|nd|rd|th)? level\b|\((?:Ex|Su|Sp)\)\s*:)/i;
  return (archetype?.replacements ?? []).flatMap((replacement) => replacement.features ?? [])
    .filter((feature) => {
      const text = String(feature.summary ?? "").replace(/\s+/g, " ").trim();
      return (/^Recommended Mysteries$/i.test(feature.name ?? "") || advisoryIntroduction.test(text)) && !mechanicalRule.test(text);
    })
    .map((feature) => feature.id);
}

export function archetypeSpellcastingAdjustmentFeatureIds(archetype) {
  if (archetype?.spellSlotAdjustmentPerLevel !== -1) return [];
  const replacedFeatureIds = new Set((archetype.replacements ?? []).flatMap((replacement) => replacement.featureIds ?? []));
  const singleDomainRuleApplied = archetype.classId === "cleric" &&
    replacedFeatureIds.has("cleric-domain-1-second") &&
    !replacedFeatureIds.has("cleric-domain-1-first") &&
    ![...replacedFeatureIds].some((id) => /^cleric-domain-spell-/.test(id));
  return (archetype.replacements ?? []).flatMap((replacement) => replacement.features ?? [])
    .filter((feature) => {
      const text = String(feature.summary ?? "").replace(/\s+/g, " ").trim();
      return /^Diminished Spellcasting$/i.test(feature.name ?? "") &&
        /one fewer spell(?: slot)?(?:s)? (?:of|per day of|at) each (?:spell )?level|casts? one fewer spell of each level|number of (?:non-domain )?spells per day for each spell level is one less/i.test(text) &&
        !/does not automatically learn/i.test(text) &&
        (!/chooses? only one domain/i.test(text) || singleDomainRuleApplied);
    })
    .map((feature) => feature.id);
}

export function archetypeClericDomainReductionFeatureIds(archetype) {
  if (archetype?.classId !== "cleric") return [];
  const replacedFeatureIds = new Set((archetype.replacements ?? []).flatMap((replacement) => replacement.featureIds ?? []));
  if (!replacedFeatureIds.has("cleric-domain-1-second") || replacedFeatureIds.has("cleric-domain-1-first") || [...replacedFeatureIds].some((id) => /^cleric-domain-spell-/.test(id))) return [];
  return (archetype.replacements ?? []).flatMap((replacement) => replacement.features ?? [])
    .filter((feature) => /^Diminished Spellcasting$/i.test(feature.name ?? "") && /chooses? only one domain/i.test(feature.summary ?? ""))
    .map((feature) => feature.id);
}

export function archetypeAutomationSummary(archetype, feats = [], spells = []) {
  if (!archetype) return { automated: [], manual: [] };
  const automated = [];
  const replacementFeatures = (archetype.replacements ?? []).flatMap(item => item.features ?? []);
  const advisoryFeatureIds = new Set(archetypeAdvisoryFeatureIds(archetype));
  const spellcastingAdjustmentFeatureIds = new Set(archetypeSpellcastingAdjustmentFeatureIds(archetype));
  const clericDomainReductionFeatureIds = new Set(archetypeClericDomainReductionFeatureIds(archetype));
  if (advisoryFeatureIds.size)
    automated.push(`${advisoryFeatureIds.size} advisory option recommendation${advisoryFeatureIds.size === 1 ? "" : "s"} (no mechanical rule)`);
  if (clericDomainReductionFeatureIds.size) automated.push("Single cleric domain selection and domain spell slots");
  if ((archetype.replacements ?? []).some(item => item.featureIds?.length || item.progressionKeys?.length))
    automated.push("Base feature replacements and level progression");
  if (archetype.featureOverrides?.length) automated.push("Feature rules overrides");
  if (archetype.spellListAdditions && Object.keys(archetype.spellListAdditions).length) automated.push("Spell-list additions");
  if (archetype.bonusSpellAdditions && Object.keys(archetype.bonusSpellAdditions).length) automated.push("Bonus spells known");
  const inferredSpellAdditions = inferredArchetypeSpellAdditionDetails(archetype, spells);
  const inferredSpellAccess = inferredArchetypeSpellAccessDetails(archetype, spells);
  const inferredSpellModifiers = inferredArchetypeSpellModifierDetails(archetype, spells);
  const favoredTerrainChoiceDetails = inferredArchetypeFavoredTerrainChoiceDetails(archetype);
  const favoredEnemyChoiceDetails = inferredArchetypeFavoredEnemyChoiceDetails(archetype);
  const natureBondDetails = inferredArchetypeNatureBondDetails(archetype);
  const companionGrantDetails = inferredArchetypeCompanionGrantDetails(archetype);
  const omissionDetails = inferredArchetypeOmissionDetails(archetype);
  const inferredWildEmpathy = inferredArchetypeWildEmpathyDetails(archetype);
  const precisionDamageDetails = inferredArchetypePrecisionDamageDetails(archetype);
  const inferredSpellListCount = Object.keys(inferredSpellAdditions.spellListAdditions).filter((id) => archetype.spellListAdditions?.[id] === undefined).length;
  const inferredBonusSpellCount = Object.keys(inferredSpellAdditions.bonusSpellAdditions).filter((id) => archetype.bonusSpellAdditions?.[id] === undefined).length;
  const inferredKnownGrantCount = inferredSpellAdditions.spellGrants.filter((grant) => grant.mode === "known" && archetype.bonusSpellAdditions?.[grant.spellId] === undefined && !(archetype.spellGrants ?? []).some((explicit) => explicit.mode === grant.mode && explicit.spellId === grant.spellId)).length;
  if (inferredSpellListCount) automated.push(`${inferredSpellListCount} inferred spell-list addition${inferredSpellListCount === 1 ? "" : "s"}`);
  if (inferredBonusSpellCount) automated.push(`${inferredBonusSpellCount} inferred bonus spell${inferredBonusSpellCount === 1 ? "" : "s"} known`);
  if (inferredKnownGrantCount) automated.push(`${inferredKnownGrantCount} level-gated bonus spell${inferredKnownGrantCount === 1 ? "" : "s"} known`);
  const inferredAccessAdditionCount = Object.keys(inferredSpellAccess.spellListAdditions).filter((id) => archetype.spellListAdditions?.[id] === undefined).length;
  const inferredAccessExclusionCount = inferredSpellAccess.spellListExclusions.filter((id) => !archetype.spellListExclusions?.includes(id)).length;
  if (inferredAccessAdditionCount) automated.push(`${inferredAccessAdditionCount} catalog-driven spell-list addition${inferredAccessAdditionCount === 1 ? "" : "s"}`);
  if (inferredAccessExclusionCount) automated.push(`${inferredAccessExclusionCount} prohibited spell${inferredAccessExclusionCount === 1 ? "" : "s"} removed`);
  if (inferredSpellModifiers.adjustments.length) automated.push(`${inferredSpellModifiers.adjustments.length} deterministic spell modifier${inferredSpellModifiers.adjustments.length === 1 ? "" : "s"}`);
  if (inferredWildEmpathy.adjustments.length) automated.push(`${inferredWildEmpathy.adjustments.length} Wild Empathy rule${inferredWildEmpathy.adjustments.length === 1 ? "" : "s"}`);
  if (favoredTerrainChoiceDetails.choices.length) automated.push(`${favoredTerrainChoiceDetails.choices.length} favored-terrain selection${favoredTerrainChoiceDetails.choices.length === 1 ? "" : "s"}`);
  if (favoredEnemyChoiceDetails.choices.length) automated.push(`${favoredEnemyChoiceDetails.choices.length} favored-enemy selection${favoredEnemyChoiceDetails.choices.length === 1 ? "" : "s"}`);
  if (natureBondDetails.natureBondOptionIds.length) automated.push("Nature Bond path restrictions");
  if (natureBondDetails.animalCompanionIds.length) automated.push("Available Nature Bond animal companions");
  if (natureBondDetails.domainIds.length) automated.push("Available Nature Bond domains");
  if (omissionDetails.omissions.length) automated.push(`${omissionDetails.omissions.length} verified class-feature omission${omissionDetails.omissions.length === 1 ? "" : "s"}`);
  if (precisionDamageDetails.adjustments.length) automated.push(`${precisionDamageDetails.adjustments.length} level-aware precision-damage progression${precisionDamageDetails.adjustments.length === 1 ? "" : "s"}`);
  if ([archetype.spellSlotAdjustmentPerLevel, archetype.preparedSpellAdjustmentPerLevel, archetype.spellsKnownAdjustmentPerLevel].some((value) => value !== undefined)) automated.push("Spell-slot and spells-known adjustments");
  if (resolvedArchetypeCompanionGrants(archetype).length) automated.push("Companion grants and effective-level progression");
  if (archetype.companionProgressionAdjustments?.length) automated.push("Companion effective-level adjustments");
  const spellcastingRemovalDetails = inferredArchetypeSpellcastingRemovalDetails(archetype);
  if (archetype.removesSpellcasting || spellcastingRemovalDetails.rules.length) automated.push("Spellcasting removal");
  const inferredSpellcastingAbility = inferredArchetypeSpellcastingAbilityDetails(archetype);
  const spellcastingAbility = archetype.spellcastingAbility ?? inferredSpellcastingAbility?.ability;
  if (spellcastingAbility) automated.push(`Spellcasting ability: ${spellcastingAbility[0].toUpperCase()}${spellcastingAbility.slice(1)}`);
  if (archetype.spellcastingAbilityScoreBonus) automated.push(`+${archetype.spellcastingAbilityScoreBonus} to effective spellcasting ability score`);
  const spellcastingProgressionClassId = archetype.spellcastingProgressionClassId ?? inferredSpellcastingAbility?.progressionClassId;
  if (spellcastingProgressionClassId) automated.push(`Spellcasting progression: ${spellcastingProgressionClassId}`);
  const spellListClassId = archetype.spellListClassId ?? inferredSpellcastingAbility?.spellListClassId;
  if (spellListClassId) automated.push(`Spell list: ${spellListClassId}`);
  if (inferredSpellcastingAbility?.castingType) automated.push(`Casting type: ${inferredSpellcastingAbility.castingType}`);
  if (inferredSpellcastingAbility?.tradition) automated.push(`Spellcasting tradition: ${inferredSpellcastingAbility.tradition}`);
  if (archetype.wildShapeLevelAdjustment) automated.push("Wild shape effective level");
  if (archetype.druidDomainIds?.length) automated.push("Available druid domains");
  if (archetype.rangerCombatStyleIds?.length) automated.push("Available ranger combat styles");
  if (archetype.mountedCompanionOnly) automated.push("Mounted companion restriction");
  const classSkillDetails = inferArchetypeClassSkillDetails(archetype);
  const inferredClassSkills = { additions: classSkillDetails.additions, removals: classSkillDetails.removals };
  if (archetype.classSkillAdditions?.length || archetype.classSkillRemovals?.length || inferredClassSkills.additions.length || inferredClassSkills.removals.length || classSkillDetails.replacement.length) automated.push("Class skill changes");
  if ([archetype.babProgression, archetype.saveProgressionOverrides, archetype.skillRanksPerLevel, archetype.hitDie].some(value => value !== undefined)) automated.push("Class combat-statistic progression");
  const proficiencyDetails = inferArchetypeProficiencyDetails(archetype);
  const weaponProficiencyRuleDetails = inferredArchetypeWeaponProficiencyRuleDetails(archetype);
  const proficiencyAdjustments = archetype.proficiencyAdjustments?.length
    ? archetype.proficiencyAdjustments
    : proficiencyDetails.adjustments;
  for (const adjustment of proficiencyAdjustments) {
    const action = adjustment.operation === "add" ? "gain" : adjustment.operation === "remove" ? "lose" : "use only";
    const level = adjustment.minimumLevel ? ` from class level ${adjustment.minimumLevel}` : "";
    automated.push(`${adjustment.category[0].toUpperCase()}${adjustment.category.slice(1)} proficiencies: ${action} ${adjustment.proficiencies.join(", ") || "none"}${level}`);
  }
  if (weaponProficiencyRuleDetails.fullyAutomatedFeatureIds.size)
    automated.push(`${weaponProficiencyRuleDetails.fullyAutomatedFeatureIds.size} complete weapon proficiency rule${weaponProficiencyRuleDetails.fullyAutomatedFeatureIds.size === 1 ? "" : "s"}`);
  if (archetype.arcaneSpellFailure) {
    const ignoredArmor = (archetype.arcaneSpellFailure.ignoredArmorCategories ?? [])
      .map(({ category, minimumLevel }) => `${category} armor at level ${minimumLevel}`);
    if (archetype.arcaneSpellFailure.ignoreShieldsAtLevel)
      ignoredArmor.push(`shields at level ${archetype.arcaneSpellFailure.ignoreShieldsAtLevel}`);
    automated.push(archetype.arcaneSpellFailure.applies
      ? `Arcane spell failure: ${ignoredArmor.length ? `ignored for ${ignoredArmor.join(", ")}` : "applies to all armor and shields"}`
      : "Arcane spell failure: immune");
  }
  const skillRankDetails = inferArchetypeSkillRankDetails(archetype);
  const inferredSkillRanks = archetype.skillRanksPerLevel === undefined
    ? skillRankDetails.adjustment
    : undefined;
  if (archetype.skillRanksPerLevel !== undefined)
    automated.push(`Class skill-rank progression: ${archetype.skillRanksPerLevel} + Intelligence per level`);
  else if (inferredSkillRanks)
    automated.push(`Class skill-rank progression: ${inferredSkillRanks.operation === "add" ? "+" : ""}${inferredSkillRanks.value} per level${inferredSkillRanks.operation === "replace" ? " + Intelligence" : ""}`);
  const resourceAdjustments = resolvedArchetypeResourceAdjustments(archetype);
  if (resourceAdjustments.length) automated.push(`${resourceAdjustments.length} tracked class resource adjustment${resourceAdjustments.length === 1 ? "" : "s"}`);
  if (archetype.conditionalModifiers?.length)
    automated.push(`${archetype.conditionalModifiers.length} level-aware conditional modifier${archetype.conditionalModifiers.length === 1 ? "" : "s"}`);
  const initiativeBonusDetails = inferredArchetypeInitiativeBonusDetails(archetype);
  const initiativeBonusAdjustments = archetypeInitiativeBonusAdjustments(archetype);
  if (initiativeBonusAdjustments.length)
    automated.push(`${initiativeBonusAdjustments.length} calculated initiative bonus${initiativeBonusAdjustments.length === 1 ? "" : "es"}`);
  const saveBonusDetails = inferredArchetypeSaveBonusDetails(archetype);
  const saveBonusAdjustments = archetypeSaveBonusAdjustments(archetype);
  if (saveBonusAdjustments.length)
    automated.push(`${saveBonusAdjustments.length} calculated saving-throw bonus${saveBonusAdjustments.length === 1 ? "" : "es"}`);
  const combatModifierDetails = inferredArchetypeCombatModifierDetails(archetype);
  const combatModifierAdjustments = archetypeCombatModifierAdjustments(archetype);
  if (combatModifierAdjustments.length)
    automated.push(`${combatModifierAdjustments.length} calculated combat modifier${combatModifierAdjustments.length === 1 ? "" : "s"}`);
  const senseDetails = inferredArchetypeSenseDetails(archetype);
  const senseAdjustments = archetypeSenseAdjustments(archetype);
  if (senseAdjustments.length)
    automated.push(`${senseAdjustments.length} level-aware special sense${senseAdjustments.length === 1 ? "" : "s"}`);
  const skillBonusDetails = inferredArchetypeSkillBonusDetails(archetype);
  const skillBonusAdjustments = archetypeSkillBonusAdjustments(archetype);
  if (skillBonusAdjustments.length)
    automated.push(`${skillBonusAdjustments.length} level-aware skill bonus${skillBonusAdjustments.length === 1 ? "" : "es"}`);
  const skillAbilityOverrides = archetypeSkillAbilityOverrides(archetype);
  if (skillAbilityOverrides.length)
    automated.push(`${skillAbilityOverrides.length} skill ability substitution${skillAbilityOverrides.length === 1 ? "" : "s"}`);
  const landSpeedDetails = inferredArchetypeLandSpeedDetails(archetype);
  const landSpeedAdjustments = archetypeLandSpeedAdjustments(archetype);
  if (landSpeedAdjustments.length)
    automated.push(`${landSpeedAdjustments.length} level-aware land-speed adjustment${landSpeedAdjustments.length === 1 ? "" : "s"}`);
  const defenseDetails = inferredArchetypeDefenseDetails(archetype);
  const armorConditionedDefenseDetails = inferredArchetypeArmorConditionedDefenseDetails(archetype);
  const defenseAdjustments = archetypeDefenseAdjustments(archetype);
  if (defenseAdjustments.length)
    automated.push(`${defenseAdjustments.length} level-aware special defense${defenseAdjustments.length === 1 ? "" : "s"}`);
  if (armorConditionedDefenseDetails.fullyAutomatedFeatureIds.size)
    automated.push(`${armorConditionedDefenseDetails.fullyAutomatedFeatureIds.size} equipment-aware armor feature${armorConditionedDefenseDetails.fullyAutomatedFeatureIds.size === 1 ? "" : "s"}`);
  const abilityScoreDetails = inferredArchetypeAbilityScoreDetails(archetype);
  const abilityScoreAdjustments = archetypeAbilityScoreAdjustments(archetype);
  if (abilityScoreAdjustments.length)
    automated.push(`${abilityScoreAdjustments.length} level-aware ability-score adjustment${abilityScoreAdjustments.length === 1 ? "" : "s"}`);
  const spellLikeAbilityDetails = inferredArchetypeSpellLikeAbilityDetails(archetype);
  const resourceSpellActionDetails = inferredArchetypeResourceSpellActionDetails(archetype);
  const inferredFeatGrantDetails = inferredArchetypeGrantedFeatDetails(archetype, feats);
  const inferredFeatChoiceDetails = inferredArchetypeFeatChoiceDetails(archetype, feats);
  const inferredFeatAlternativeDetails = inferredArchetypeFeatAlternativeDetails(archetype, feats);
  const teamworkSharingDetails = inferredArchetypeTeamworkSharingDetails(archetype);
  const martialFlexibilityDetails = inferredArchetypeMartialFlexibilityDetails(archetype);
  const temporaryHitPointActionDetails = inferredArchetypeTemporaryHitPointActionDetails(archetype);
  const rerollActionDetails = inferredArchetypeRerollActionDetails(archetype);
  const ruleSentenceCoverage = [
    ["class skills", classSkillDetails.sentenceCoverage ?? []],
    ["proficiencies", proficiencyDetails.sentenceCoverage ?? []],
    ["skill ranks", skillRankDetails.sentenceCoverage ?? []],
    ["initiative", initiativeBonusDetails.sentenceCoverage ?? []],
    ["saving throws", saveBonusDetails.sentenceCoverage ?? []],
    ["combat", combatModifierDetails.sentenceCoverage ?? []],
    ["senses", senseDetails.sentenceCoverage ?? []],
    ["skills", skillBonusDetails.sentenceCoverage ?? []],
    ["movement", landSpeedDetails.sentenceCoverage ?? []],
    ["defenses", defenseDetails.sentenceCoverage ?? []],
    ["ability scores", abilityScoreDetails.sentenceCoverage ?? []],
    ["spell access", inferredSpellAccess.sentenceCoverage ?? []],
    ["spell additions", inferredSpellAdditions.sentenceCoverage ?? []],
    ["spell modifiers", inferredSpellModifiers.sentenceCoverage ?? []],
    ["spellcasting profile", inferredSpellcastingAbility?.sentenceCoverage ?? []],
    ["spell-like abilities", spellLikeAbilityDetails.sentenceCoverage ?? []],
    ["resource-powered spells", resourceSpellActionDetails.sentenceCoverage ?? []],
    ["Wild Empathy", inferredWildEmpathy.sentenceCoverage ?? []],
    ["bonus feat grants", inferredFeatGrantDetails.sentenceCoverage ?? []],
    ["bonus feat choices", inferredFeatChoiceDetails.sentenceCoverage ?? []],
    ["feat alternatives", inferredFeatAlternativeDetails.sentenceCoverage ?? []],
    ["teamwork feat sharing", teamworkSharingDetails.sentenceCoverage ?? []],
    ["martial flexibility", martialFlexibilityDetails.sentenceCoverage ?? []],
    ["temporary hit points", temporaryHitPointActionDetails.sentenceCoverage ?? []],
    ["rerolls", rerollActionDetails.sentenceCoverage ?? []],
    ["favored terrain", favoredTerrainChoiceDetails.sentenceCoverage ?? []],
    ["favored enemy", favoredEnemyChoiceDetails.sentenceCoverage ?? []],
    ["companion grants", companionGrantDetails.sentenceCoverage ?? []],
  ];
  const crossRuleFeatureIds = new Set(replacementFeatures.filter((feature) => {
    const coveringFamilies = ruleSentenceCoverage.filter(([, entries]) =>
      entries.some((entry) => entry.sourceFeatureId === feature.id),
    );
    if (coveringFamilies.length < 2) return false;
    const covered = new Set(coveringFamilies.flatMap(([, entries]) =>
      entries.filter((entry) => entry.sourceFeatureId === feature.id).map((entry) => entry.sentenceIndex),
    ));
    const sentences = archetypeRuleSentences(feature.summary);
    return covered.size > 0 && sentences.every((sentence, index) =>
      covered.has(index) || archetypeReplacementBoilerplate(sentence) ||
      !/\d|\b(?:action|attack|bonus|can|can['’]?t|cannot|check|damage|DC|gains?|has|immune|immunity|level|may|must|penalty|prohibited|receives?|resistance|roll|round|save|skill|spell|speed|times? per|uses?)\b/i.test(sentence),
    );
  }).map((feature) => feature.id));
  if (crossRuleFeatureIds.size)
    automated.push(`${crossRuleFeatureIds.size} cross-rule feature${crossRuleFeatureIds.size === 1 ? "" : "s"}`);
  const skillCheckDetails = inferredArchetypeSkillCheckDetails(archetype);
  const explicitSkillCheckRules = archetype.skillCheckRules ?? [];
  const skillCheckRules = [...explicitSkillCheckRules, ...skillCheckDetails.rules.filter((rule) => !explicitSkillCheckRules.some((explicit) => explicit.sourceFeatureId === rule.sourceFeatureId && explicit.result === rule.result))];
  if (skillCheckRules.length)
    automated.push(`${skillCheckRules.length} deterministic skill-check rule${skillCheckRules.length === 1 ? "" : "s"}`);
  if (archetype.requirements?.length) automated.push("Builder-supported eligibility requirements");
  const alignmentDetails = inferredArchetypeAlignmentDetails(archetype);
  if (alignmentDetails.rules.length) automated.push("Alignment eligibility requirement");
  if (archetype.optionGroupAugmentations?.length)
    automated.push(`${archetype.optionGroupAugmentations.length} archetype-specific option-group augmentation${archetype.optionGroupAugmentations.length === 1 ? "" : "s"}`);
  const inferredFeatGrants = inferredFeatGrantDetails.grants;
  if (inferredFeatGrants.length) automated.push(`${inferredFeatGrants.length} level-aware bonus feat grant${inferredFeatGrants.length === 1 ? "" : "s"}`);
  const inferredFeatFeatureIds = new Set(inferredFeatGrantDetails.fullyAutomatedFeatureIds);
  const inferredFeatChoices = inferredFeatChoiceDetails.choices;
  if (inferredFeatChoices.length) automated.push(`${inferredFeatChoices.length} restricted bonus feat choice${inferredFeatChoices.length === 1 ? "" : "s"}`);
  const inferredFeatAlternatives = inferredFeatAlternativeDetails.alternatives;
  if (inferredFeatAlternatives.length) automated.push(`${inferredFeatAlternatives.length} class-choice feat alternative${inferredFeatAlternatives.length === 1 ? "" : "s"}`);
  const inferredFeatChoiceFeatureIds = inferredFeatChoiceDetails.fullyAutomatedFeatureIds;
  const configured = replacementFeatures.filter(feature => feature.choiceRequired && feature.optionGroupId);
  if (configured.length) automated.push(`${configured.length} selectable feature choice${configured.length === 1 ? "" : "s"}`);
  const resourceActions = replacementFeatures.flatMap(feature => feature.resourceActions ?? []);
  if (resourceActions.length) automated.push(`${resourceActions.length} resource-powered feature action${resourceActions.length === 1 ? "" : "s"}`);
  const fixedOptionGrantDetails = archetypeFixedOptionGrantDetails(archetype);
  if (fixedOptionGrantDetails.grants.length)
    automated.push(`${fixedOptionGrantDetails.grants.length} fixed class option grant${fixedOptionGrantDetails.grants.length === 1 ? "" : "s"}`);
  const deedRuleDetails = inferredArchetypeDeedRuleDetails(archetype);
  if (deedRuleDetails.rules.length)
    automated.push(`${deedRuleDetails.rules.length} structured deed rule${deedRuleDetails.rules.length === 1 ? "" : "s"}`);
  const performanceRuleDetails = inferredArchetypePerformanceRuleDetails(archetype);
  if (performanceRuleDetails.rules.length)
    automated.push(`${performanceRuleDetails.rules.length} structured performance rule${performanceRuleDetails.rules.length === 1 ? "" : "s"}`);
  if (temporaryHitPointActionDetails.actions.length)
    automated.push(`${temporaryHitPointActionDetails.actions.length} calculated temporary-hit-point action${temporaryHitPointActionDetails.actions.length === 1 ? "" : "s"}`);
  if (rerollActionDetails.actions.length)
    automated.push(`${rerollActionDetails.actions.length} rules-aware reroll action${rerollActionDetails.actions.length === 1 ? "" : "s"}`);
  if (spellLikeAbilityDetails.actions.length)
    automated.push(`${spellLikeAbilityDetails.actions.length} tracked spell-like abilit${spellLikeAbilityDetails.actions.length === 1 ? "y" : "ies"}`);
  if (resourceSpellActionDetails.actions.length)
    automated.push(`${resourceSpellActionDetails.actions.length} resource-powered spell action${resourceSpellActionDetails.actions.length === 1 ? "" : "s"}`);
  const timedEffectActionDetails = inferredArchetypeTimedEffectActionDetails(archetype);
  if (timedEffectActionDetails.actions.length)
    automated.push(`${timedEffectActionDetails.actions.length} tracked timed-effect activation${timedEffectActionDetails.actions.length === 1 ? "" : "s"}`);
  const channelEnergyActionDetails = inferredArchetypeChannelEnergyActionDetails(archetype);
  if (channelEnergyActionDetails.actions.length)
    automated.push(`${channelEnergyActionDetails.actions.length} calculated channel-energy action${channelEnergyActionDetails.actions.length === 1 ? "" : "s"}`);
  const resourceDamageActionDetails = inferredArchetypeResourceDamageActionDetails(archetype);
  if (resourceDamageActionDetails.actions.length)
    automated.push(`${resourceDamageActionDetails.actions.length} calculated resource-damage action${resourceDamageActionDetails.actions.length === 1 ? "" : "s"}`);
  const saveEffectActionDetails = inferredArchetypeSaveEffectActionDetails(archetype);
  if (saveEffectActionDetails.actions.length)
    automated.push(`${saveEffectActionDetails.actions.length} resolved save-effect action${saveEffectActionDetails.actions.length === 1 ? "" : "s"}`);
  if (teamworkSharingDetails.actions.length)
    automated.push(`${teamworkSharingDetails.actions.length} teamwork-feat sharing action${teamworkSharingDetails.actions.length === 1 ? "" : "s"}`);
  if (teamworkSharingDetails.passiveSharings.length)
    automated.push(`${teamworkSharingDetails.passiveSharings.length} automatic companion teamwork-feat sharing rule${teamworkSharingDetails.passiveSharings.length === 1 ? "" : "s"}`);
  if (martialFlexibilityDetails.actions.length)
    automated.push(`${martialFlexibilityDetails.actions.length} catalogue-driven martial-flexibility action${martialFlexibilityDetails.actions.length === 1 ? "" : "s"}`);
  const specializedResourceFeatureIds = new Set([
    ...temporaryHitPointActionDetails.actions,
    ...rerollActionDetails.actions,
    ...spellLikeAbilityDetails.actions,
    ...resourceSpellActionDetails.actions,
    ...timedEffectActionDetails.actions,
    ...channelEnergyActionDetails.actions,
    ...resourceDamageActionDetails.actions,
    ...saveEffectActionDetails.actions,
    ...teamworkSharingDetails.actions,
    ...martialFlexibilityDetails.actions,
  ].map(({ sourceFeatureId }) => sourceFeatureId));
  const genericResourceActionDetails = inferredArchetypeResourceActionDetails(archetype, specializedResourceFeatureIds);
  if (genericResourceActionDetails.actions.length)
    automated.push(`${genericResourceActionDetails.actions.length} tracked generic feature activation${genericResourceActionDetails.actions.length === 1 ? "" : "s"}`);
  const spellAutomations = replacementFeatures.filter(feature => feature.spellAutomation);
  if (spellAutomations.length) automated.push(`${spellAutomations.length} spell-powered archetype action${spellAutomations.length === 1 ? "" : "s"}`);
  const adjustmentFeatureIds = new Set([
    ...classSkillDetails.fullyAutomatedFeatureIds,
    ...proficiencyDetails.fullyAutomatedFeatureIds,
    ...weaponProficiencyRuleDetails.fullyAutomatedFeatureIds,
    ...(archetype.arcaneSpellFailure?.fullyAutomatedFeatureIds ?? []),
    ...skillRankDetails.fullyAutomatedFeatureIds,
    ...natureBondDetails.fullyAutomatedFeatureIds,
    ...omissionDetails.fullyAutomatedFeatureIds,
    ...spellcastingRemovalDetails.fullyAutomatedFeatureIds,
    ...(inferredSpellcastingAbility?.fullyAutomatedFeatureIds ?? []),
    ...(archetype.conditionalModifiers ?? []).map(adjustment => adjustment.sourceFeatureId),
    ...initiativeBonusDetails.fullyAutomatedFeatureIds,
    ...saveBonusDetails.fullyAutomatedFeatureIds,
    ...combatModifierDetails.fullyAutomatedFeatureIds,
    ...senseDetails.fullyAutomatedFeatureIds,
    ...(archetype.skillBonusAdjustments ?? []).map(adjustment => adjustment.sourceFeatureId),
    ...skillBonusDetails.fullyAutomatedFeatureIds,
    ...landSpeedAdjustments.filter((adjustment) => !adjustment.condition).map(adjustment => adjustment.sourceFeatureId),
    ...landSpeedDetails.fullyAutomatedFeatureIds,
    ...(archetype.defenseAdjustments ?? []).filter(adjustment => !adjustment.partialFeature).map(adjustment => adjustment.sourceFeatureId),
    ...defenseDetails.fullyAutomatedFeatureIds,
    ...armorConditionedDefenseDetails.fullyAutomatedFeatureIds,
    ...crossRuleFeatureIds,
    ...(archetype.abilityScoreAdjustments ?? []).map(adjustment => adjustment.sourceFeatureId),
    ...abilityScoreDetails.fullyAutomatedFeatureIds,
    ...(archetype.skillCheckRules ?? []).filter(rule => !rule.partialFeature).map(rule => rule.sourceFeatureId),
    ...skillCheckDetails.fullyAutomatedFeatureIds,
    ...temporaryHitPointActionDetails.fullyAutomatedFeatureIds,
    ...rerollActionDetails.fullyAutomatedFeatureIds,
    ...spellLikeAbilityDetails.fullyAutomatedFeatureIds,
    ...resourceSpellActionDetails.fullyAutomatedFeatureIds,
    ...timedEffectActionDetails.fullyAutomatedFeatureIds,
    ...channelEnergyActionDetails.fullyAutomatedFeatureIds,
    ...resourceDamageActionDetails.fullyAutomatedFeatureIds,
    ...saveEffectActionDetails.fullyAutomatedFeatureIds,
    ...teamworkSharingDetails.fullyAutomatedFeatureIds,
    ...martialFlexibilityDetails.fullyAutomatedFeatureIds,
    ...inferredSpellAccess.fullyAutomatedFeatureIds,
    ...inferredSpellAdditions.fullyAutomatedFeatureIds,
    ...inferredSpellModifiers.fullyAutomatedFeatureIds,
    ...inferredWildEmpathy.fullyAutomatedFeatureIds,
    ...precisionDamageDetails.fullyAutomatedFeatureIds,
    ...advisoryFeatureIds,
    ...spellcastingAdjustmentFeatureIds,
    ...clericDomainReductionFeatureIds,
    ...alignmentDetails.fullyAutomatedFeatureIds,
    ...inferredFeatAlternativeDetails.fullyAutomatedFeatureIds,
    ...favoredTerrainChoiceDetails.fullyAutomatedFeatureIds,
    ...favoredEnemyChoiceDetails.fullyAutomatedFeatureIds,
    ...companionGrantDetails.fullyAutomatedFeatureIds,
    ...fixedOptionGrantDetails.fullyAutomatedFeatureIds,
    ...deedRuleDetails.fullyAutomatedFeatureIds,
    ...performanceRuleDetails.fullyAutomatedFeatureIds,
  ].filter(Boolean));
  const manualFeatures = replacementFeatures
    .filter(feature => !feature.optionGroupId && !feature.grantedFeatId && !feature.grantedFeatIds?.length && !feature.spellAutomation && !inferredFeatFeatureIds.has(feature.id) && !inferredFeatChoiceFeatureIds.has(feature.id) && !adjustmentFeatureIds.has(feature.id))
    .map(feature => `${feature.name} (level ${feature.level})`);
  const manual = archetype.mechanicalCoverage === "full"
    ? []
    : [...new Set([...(archetype.manualRequirements ?? []), ...manualFeatures])];
  return { automated: [...new Set(automated)], manual };
}

export function normalizeSelectedTraits(
  selectedTraitIds,
  traits,
  slotCount = 2,
) {
  if (
    !Array.isArray(selectedTraitIds) ||
    !Number.isInteger(slotCount) ||
    slotCount < 0
  )
    return [];
  const byId = new Map(traits.map((trait) => [trait.id, trait]));
  const categories = new Set();
  const selected = [];
  for (const id of selectedTraitIds) {
    const trait = typeof id === "string" ? byId.get(id) : null;
    if (
      !trait ||
      selected.includes(id) ||
      categories.has(trait.category) ||
      selected.length >= slotCount
    )
      continue;
    selected.push(id);
    categories.add(trait.category);
  }
  return selected;
}

export function normalizeSelectedAlternateRacialTraits(
  selectedIds,
  alternateTraits = [],
) {
  const byId = new Map(alternateTraits.map((trait) => [trait.id, trait]));
  const replaced = new Set();
  const normalized = [];
  for (const id of Array.isArray(selectedIds) ? selectedIds : []) {
    const trait = byId.get(id);
    if (
      !trait ||
      normalized.includes(id) ||
      !Array.isArray(trait.replaces) ||
      trait.replaces.some((replacedId) => replaced.has(replacedId))
    )
      continue;
    normalized.push(id);
    trait.replaces.forEach((replacedId) => replaced.add(replacedId));
  }
  return normalized;
}

export function normalizeSelectedTraitChoices(
  selectedTraitChoices,
  selectedTraitIds,
  traits,
  { spells = [], classes = [], classId } = {},
) {
  if (
    !selectedTraitChoices ||
    typeof selectedTraitChoices !== "object" ||
    Array.isArray(selectedTraitChoices)
  )
    return {};
  const selected = new Set(normalizeSelectedTraits(selectedTraitIds, traits));
  const byId = new Map(traits.map((trait) => [trait.id, trait]));
  return Object.fromEntries(
    Object.entries(selectedTraitChoices).filter(([traitId, choice]) => {
      const traitChoice = byId.get(traitId)?.choice;
      const validChoice =
        traitChoice?.key === "classSkill"
          ? traitChoice.options.includes(choice)
          : (traitChoice?.key === "spell" &&
              spells.some(
                (spell) =>
                  spell.id === choice &&
                  (!classId || spell.levelByClass?.[classId] !== undefined) &&
                  (traitChoice.maximumSpellLevel === undefined ||
                    Math.min(...Object.values(spell.levelByClass ?? {})) <=
                      traitChoice.maximumSpellLevel),
              )) ||
            (traitChoice?.key === "class" &&
              classes.some((characterClass) => characterClass.id === choice));
      return selected.has(traitId) && typeof choice === "string" && validChoice;
    }),
  );
}

export function traitBonuses(
  selectedTraitIds,
  traits,
  selectedTraitChoices = {},
  sources = {},
) {
  const selected = normalizeSelectedTraits(selectedTraitIds, traits);
  const choices = normalizeSelectedTraitChoices(
    selectedTraitChoices,
    selected,
    traits,
    sources,
  );
  const result = {
    initiative: 0,
    saves: { fortitude: 0, reflex: 0, will: 0 },
    skillBonuses: {},
    classSkills: [],
  };
  for (const id of selected) {
    const trait = traits.find((trait) => trait.id === id);
    const effects = trait?.effects ?? {};
    result.initiative += effects.initiative ?? 0;
    for (const save of Object.keys(result.saves))
      result.saves[save] += effects.saves?.[save] ?? 0;
    for (const [skill, bonus] of Object.entries(effects.skillBonuses ?? {}))
      result.skillBonuses[skill] = Math.max(result.skillBonuses[skill] ?? 0, bonus);
    for (const skill of effects.classSkills ?? [])
      if (!result.classSkills.includes(skill)) result.classSkills.push(skill);
    for (const modifier of effects.conditionalModifiers ?? []) {
      result.conditionalModifiers ??= [];
      result.conditionalModifiers.push({ ...modifier, source: trait.name });
    }
    const choice = choices[id];
    if (
      choice &&
      trait?.choice?.key === "classSkill" &&
      !result.classSkills.includes(choice)
    )
      result.classSkills.push(choice);
    if (choice && trait?.choice?.key === "spell" && effects.chosenSpell) {
      result.spellBonuses ??= {};
      const current = result.spellBonuses[choice] ?? {
        casterLevel: 0,
        metamagicLevelAdjustment: 0,
      };
      result.spellBonuses[choice] = {
        casterLevel:
          current.casterLevel + (effects.chosenSpell.casterLevel ?? 0),
        metamagicLevelAdjustment:
          current.metamagicLevelAdjustment +
          (effects.chosenSpell.metamagicLevelAdjustment ?? 0),
      };
      if (effects.chosenSpell.spellLikeAbilityUses) {
        result.conditionalModifiers ??= [];
        result.conditionalModifiers.push({
          label: `${effects.chosenSpell.spellLikeAbilityUses}/day spell-like ability`,
          condition: `cast ${sources.spells?.find((spell) => spell.id === choice)?.name ?? choice} as a spell-like ability`,
          source: trait.name,
        });
      }
    }
  }
  return result;
}

function skillBonusAtRanks(rule, ranks) {
  if (typeof rule === "number") return rule;
  return rule.rankThreshold && ranks >= rule.rankThreshold.minimum ? rule.rankThreshold.bonus : rule.bonus;
}

export function featBonuses(
  selectedFeatIds,
  feats,
  selectedFeatChoices = {},
  { level = 1, skillRanks = {}, shieldEquipped = false, additionalWeaponChoices = {} } = {},
) {
  const selected = new Set(
    Array.isArray(selectedFeatIds) ? selectedFeatIds : [],
  );
  const result = {
    initiative: 0,
    saves: { fortitude: 0, reflex: 0, will: 0 },
    armorClass: { normal: 0, touch: 0, flatFooted: 0 },
    shieldArmorClass: 0,
    combatManeuverDefense: { normal: 0, flatFooted: 0 },
    hitPoints: 0,
    skillBonuses: {},
    weaponBonuses: {},
    sources: [],
  };
  const addSource = (source, target, bonus, choice) => {
    if (bonus)
      result.sources.push({
        source,
        target,
        bonus,
        ...(choice ? { choice } : {}),
      });
  };
  for (const feat of feats) {
    if (!selected.has(feat.id)) continue;
    const effects = feat.effects ?? {};
    result.initiative += effects.initiative ?? 0;
    addSource(feat.name, "Initiative", effects.initiative ?? 0);
    const generalDefense = effects.combatManeuverDefense?.general ?? 0;
    const dodgeDefense = effects.combatManeuverDefense?.dodge ?? 0;
    result.combatManeuverDefense.normal += generalDefense + dodgeDefense;
    result.combatManeuverDefense.flatFooted += generalDefense;
    addSource(feat.name, "CMD", generalDefense + dodgeDefense);
    if (shieldEquipped && effects.shieldArmorClass) {
      result.shieldArmorClass += effects.shieldArmorClass;
      addSource(feat.name, "Shield bonus", effects.shieldArmorClass);
    }
    for (const save of Object.keys(result.saves)) {
      const bonus = effects.saves?.[save] ?? 0;
      result.saves[save] += bonus;
      addSource(
        feat.name,
        `${save[0].toUpperCase()}${save.slice(1)} save`,
        bonus,
      );
    }
    for (const armorClass of Object.keys(result.armorClass)) {
      const bonus = effects.armorClass?.[armorClass] ?? 0;
      result.armorClass[armorClass] += bonus;
      addSource(
        feat.name,
        armorClass === "normal"
          ? "AC"
          : armorClass === "touch"
            ? "Touch AC"
            : "Flat-footed AC",
        bonus,
      );
    }
    if (effects.hitPoints) {
      const bonus = Math.max(
        effects.hitPoints.minimum,
        level * effects.hitPoints.perLevel,
      );
      result.hitPoints += bonus;
      addSource(feat.name, "Hit points", bonus);
    }
    for (const [skill, rule] of Object.entries(effects.skillBonuses ?? {})) {
      const bonus = skillBonusAtRanks(rule, skillRanks[skill] ?? 0);
      result.skillBonuses[skill] = (result.skillBonuses[skill] ?? 0) + bonus;
      addSource(feat.name, `${skill} checks`, bonus);
    }
    const choice = selectedFeatChoices[feat.id];
    if (choice && effects.chosenSkill) {
      const bonus = skillBonusAtRanks(effects.chosenSkill, skillRanks[choice] ?? 0);
      result.skillBonuses[choice] = (result.skillBonuses[choice] ?? 0) + bonus;
      addSource(feat.name, `${choice} checks`, bonus, choice);
    }
    if (effects.chosenWeapon) {
      const choices = new Map();
      for (const name of [choice, ...(additionalWeaponChoices[feat.id] ?? [])]) {
        if (typeof name !== "string" || !name.trim()) continue;
        const key = name.trim().toLowerCase();
        if (!choices.has(key)) choices.set(key, name);
      }
      for (const [key, name] of choices) {
        const current = result.weaponBonuses[key] ?? { attack: 0, damage: 0 };
        const attack = effects.chosenWeapon.attack ?? 0;
        const damage = effects.chosenWeapon.damage ?? 0;
        result.weaponBonuses[key] = {
          attack: current.attack + attack,
          damage: current.damage + damage,
        };
        addSource(feat.name, "Weapon attacks", attack, name);
        addSource(feat.name, "Weapon damage", damage, name);
      }
    }
  }
  return result;
}

export function featSlotsAtLevel(level, { bonusFeats = 0 } = {}) {
  assertLevel(level);
  if (!Number.isInteger(bonusFeats) || bonusFeats < 0)
    throw new RangeError("Bonus feats must be a non-negative integer.");
  return 1 + Math.floor((level - 1) / 2) + bonusFeats;
}

export function skillRanksThroughLevel(
  characterClass,
  level,
  intelligenceScore,
  { racialBonusPerLevel = 0 } = {},
) {
  assertLevel(level);
  if (!Number.isInteger(racialBonusPerLevel) || racialBonusPerLevel < 0)
    throw new RangeError("Racial skill bonus must be a non-negative integer.");
  const ranksPerLevel =
    Math.max(
      1,
      characterClass.skillRanksPerLevel + abilityModifier(intelligenceScore),
    ) + racialBonusPerLevel;
  return ranksPerLevel * level;
}

const stealthSizeModifiers = { fine: 16, diminutive: 12, tiny: 8, small: 4, medium: 0, large: -4, huge: -8, gargantuan: -12, colossal: -16 };

export function skillTotal(characterClass, skill, abilityScore, ranks, size = "medium") {
  if (!Number.isInteger(ranks) || ranks < 0)
    throw new RangeError("Skill ranks must be a non-negative integer.");
  const group = skill.name.split(" (")[0];
  const isClassSkill =
    characterClass.classSkills.includes(skill.name) ||
    characterClass.classSkills.includes(group);
  return {
    total:
      ranks +
      abilityModifier(abilityScore) +
      (isClassSkill && ranks > 0 ? 3 : 0) +
      (skill.name === "Stealth" && Object.hasOwn(stealthSizeModifiers, size) ? stealthSizeModifiers[size] : 0),
    isClassSkill,
  };
}

export function skillRankBudget(totalRanks, allocations) {
  if (!Number.isInteger(totalRanks) || totalRanks < 0)
    throw new RangeError("Total skill ranks must be a non-negative integer.");
  const allocated = Object.values(allocations).reduce(
    (total, ranks) =>
      total + (Number.isInteger(ranks) && ranks > 0 ? ranks : 0),
    0,
  );
  return {
    allocated,
    remaining: Math.max(0, totalRanks - allocated),
    overspent: Math.max(0, allocated - totalRanks),
  };
}

export function normalizeSkillRanks(
  allocations,
  totalRanks,
  maximumRanksPerSkill,
) {
  if (!Number.isInteger(totalRanks) || totalRanks < 0)
    throw new RangeError("Total skill ranks must be a non-negative integer.");
  if (!Number.isInteger(maximumRanksPerSkill) || maximumRanksPerSkill < 0)
    throw new RangeError(
      "Maximum ranks per skill must be a non-negative integer.",
    );
  if (
    !allocations ||
    typeof allocations !== "object" ||
    Array.isArray(allocations)
  )
    return {};
  let remaining = totalRanks;
  return Object.fromEntries(
    Object.entries(allocations).flatMap(([name, ranks]) => {
      if (
        typeof name !== "string" ||
        !Number.isInteger(ranks) ||
        ranks <= 0 ||
        remaining <= 0
      )
        return [];
      const normalized = Math.min(ranks, maximumRanksPerSkill, remaining);
      remaining -= normalized;
      return normalized > 0 ? [[name, normalized]] : [];
    }),
  );
}

export function classProgression(
  characterClass,
  level,
  { intelligenceScore = 10, racialSkillBonusPerLevel = 0, bonusFeats = 0, selectedOptionIds = [] } = {},
) {
  assertClassLevel(characterClass, level);
  return {
    level,
    baseAttackBonus: classBaseAttackBonus(characterClass, level),
    saves: Object.fromEntries(
      Object.keys(characterClass.saves).map((save) => [
        save,
        classSavingThrow(characterClass, save, level),
      ]),
    ),
    skillRanks: skillRanksThroughLevel(
      characterClass,
      level,
      intelligenceScore,
      { racialBonusPerLevel: racialSkillBonusPerLevel },
    ),
    featSlots: featSlotsAtLevel(level, { bonusFeats }),
    features: featuresThroughLevel(characterClass, level, selectedOptionIds),
  };
}

export function multiclassProgression(
  classes,
  classLevels,
  { intelligenceScore = 10, racialSkillBonusPerLevel = 0, bonusFeats = 0, selectedOptionIds = [] } = {},
) {
  if (
    !Array.isArray(classes) ||
    !Array.isArray(classLevels) ||
    classLevels.length === 0
  ) {
    throw new RangeError("At least one class level is required.");
  }
  if (
    !Number.isInteger(racialSkillBonusPerLevel) ||
    racialSkillBonusPerLevel < 0
  ) {
    throw new RangeError("Racial skill bonus must be a non-negative integer.");
  }
  const classesById = new Map(
    classes.map((characterClass) => [characterClass.id, characterClass]),
  );
  const seenClassIds = new Set();
  const resolved = classLevels.map((entry) => {
    if (
      !entry ||
      typeof entry.classId !== "string" ||
      !Number.isInteger(entry.level) ||
      entry.level < 1 ||
      entry.level > 20
    ) {
      throw new RangeError(
        "Each multiclass entry must have a valid class id and 1-20 levels.",
      );
    }
    if (seenClassIds.has(entry.classId))
      throw new RangeError("Each class may appear only once.");
    seenClassIds.add(entry.classId);
    const characterClass = classesById.get(entry.classId);
    if (!characterClass)
      throw new RangeError(`Unknown class: ${entry.classId}`);
    assertClassLevel(characterClass, entry.level);
    return { characterClass, level: entry.level };
  });
  const level = resolved.reduce((total, entry) => total + entry.level, 0);
  assertLevel(level);
  const saves = { fortitude: 0, reflex: 0, will: 0 };
  const features = [];
  let baseAttackBonusTotal = 0;
  let skillRanks = 0;
  for (const { characterClass, level: classLevel } of resolved) {
    baseAttackBonusTotal += classBaseAttackBonus(characterClass, classLevel);
    for (const save of Object.keys(saves))
      saves[save] += classSavingThrow(characterClass, save, classLevel);
    skillRanks += skillRanksThroughLevel(
      characterClass,
      classLevel,
      intelligenceScore,
      {
        racialBonusPerLevel: racialSkillBonusPerLevel,
      },
    );
    features.push(
      ...featuresThroughLevel(characterClass, classLevel, selectedOptionIds).map((feature) => ({
        ...feature,
        classId: characterClass.id,
        className: characterClass.name,
        classLevel,
      })),
    );
  }
  return {
    level,
    classLevels: resolved.map(({ characterClass, level: classLevel }) => ({
      classId: characterClass.id,
      className: characterClass.name,
      level: classLevel,
    })),
    baseAttackBonus: baseAttackBonusTotal,
    saves,
    skillRanks,
    featSlots: featSlotsAtLevel(level, { bonusFeats }),
    features,
  };
}

export function featuresAtLevel(characterClass, level) {
  assertLevel(level);
  return characterClass.features.filter((feature) => feature.level === level);
}

export function featuresThroughLevel(characterClass, level, selectedOptionIds = []) {
  assertLevel(level);
  return characterClass.features
    .filter((feature) =>
      feature.level <= level &&
      (!feature.blockedByOptionId || !selectedOptionIds.includes(feature.blockedByOptionId)),
    )
    .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
}

export function availableOptions(
  group,
  classId,
  classLevel,
  selectedIds = [],
  context = {},
) {
  assertLevel(classLevel);
  return group.options.filter(
    (option) =>
      option.classIds.includes(classId) &&
      option.minimumLevel <= classLevel &&
      prerequisitesMet(option.prerequisites, {
        classId,
        classLevel,
        selectedIds,
        ...context,
      }),
  );
}

export function featPrerequisiteResults(feat, context) {
  return feat.prerequisites.map((prerequisite) => ({
    prerequisite,
    met: prerequisiteMet(prerequisite, context),
  }));
}

export function normalizeSelectedFeats(
  selectedFeatIds,
  feats,
  context,
  slotCount,
  slotLevels = [],
  repeatableFeatIds = [],
) {
  if (
    !Array.isArray(selectedFeatIds) ||
    !Number.isInteger(slotCount) ||
    slotCount < 0
  )
    return [];
  const byId = new Map(feats.map((feat) => [feat.id, feat]));
  const repeatable = new Set([
    ...repeatableFeatIds,
    ...feats.filter((feat) => feat.repeatable).map((feat) => feat.id),
  ]);
  const preserveSlots = slotLevels.length > 0;
  const entries = Array.from(selectedFeatIds, (id, index) =>
    typeof id === "string" && byId.has(id) && (repeatable.has(id) || selectedFeatIds.indexOf(id) === index) ? id : "");
  const granted = context?.selectedIds ?? [];
  let result = (preserveSlots ? entries : entries.filter(Boolean)).slice(0, slotCount);
  let changed = true;
  while (changed) {
    changed = false;
    const next = result.map((id, index) => {
      if (!id) return id;
      const feat = byId.get(id);
      const eligible = prerequisitesMet(feat.prerequisites, {
        ...context,
        acquisitionLevel: slotLevels[index],
        candidateId: id,
        selectedIds: [...granted, ...result].filter((otherId) => otherId && otherId !== id),
        priorSelectedIds: [...granted, ...result.slice(0, index)].filter(Boolean),
      });
      if (!eligible) changed = true;
      return eligible ? id : "";
    });
    result = preserveSlots ? next : next.filter(Boolean);
  }
  while (result.at(-1) === "") result.pop();
  return result;
}

export function weaponProficiencyFeatCategory(id) {
  return typeof id === "string" ? /^(martial|exotic)-weapon-proficiency(?:-prpg-core-rulebook)?$/.exec(id)?.[1] : undefined;
}

function featOccurrenceKey(id, occurrence) {
  return occurrence === 1 ? id : `${id}#${occurrence}`;
}

export function featChoiceKeyAtSlot(ids, index, separateChoice = false) {
  const id = ids[index];
  if (!id || (!separateChoice && !weaponProficiencyFeatCategory(id))) return id;
  const occurrence = ids.slice(0, index).filter((entry) => entry === id).length + 1;
  return featOccurrenceKey(id, occurrence);
}

export function updateSelectedFeatChoices(choices, ids, index, nextId, separateChoiceFeatIds = []) {
  const previousId = ids[index];
  if (previousId === nextId) return choices;
  const changedIds = [previousId, nextId].filter((id) =>
    weaponProficiencyFeatCategory(id) || separateChoiceFeatIds.includes(id));
  if (!changedIds.length) return choices;

  const result = { ...choices };
  for (const id of changedIds) {
    const count = ids.filter((entry) => entry === id).length;
    const position = ids.slice(0, index).filter((entry) => entry === id).length;
    const saved = Array.from({ length: count }, (_, occurrence) => {
      const key = featOccurrenceKey(id, occurrence + 1);
      delete result[key];
      return choices[key];
    });
    if (id === previousId) saved.splice(position, 1);
    else saved.splice(position, 0, undefined);
    saved.forEach((value, occurrence) => {
      if (value) result[featOccurrenceKey(id, occurrence + 1)] = value;
    });
  }
  return result;
}

export function normalizeSelectedFeatChoices(
  selectedFeatChoices,
  selectedFeatIds,
  feats,
  level = Infinity,
) {
  if (
    !selectedFeatChoices ||
    typeof selectedFeatChoices !== "object" ||
    Array.isArray(selectedFeatChoices)
  )
    return {};
  const byId = new Map(feats.map((feat) => [feat.id, feat]));
  const ids = Array.isArray(selectedFeatIds) ? selectedFeatIds : [];
  const choicesByFeat = new Map();
  return Object.fromEntries(ids.flatMap((id, index) => {
    const feat = byId.get(id);
    if (!feat?.choice) return [];
    const key = featChoiceKeyAtSlot(ids, index, feat.repeatable === true);
    const choice = selectedFeatChoices[key];
    const validChoice = typeof choice === "string" && (feat.choice.allowCustom
      ? choice.trim().length > 0 && choice.trim().length <= 80
      : feat.choice.options?.some((option) => option.id === choice && (option.minimumLevel ?? 1) <= level));
    if (!validChoice) return [];
    const value = feat.choice.allowCustom ? choice.trim() : choice;
    if (feat.choice.uniqueAcrossSelections) {
      const used = choicesByFeat.get(id) ?? new Set();
      if (used.has(value)) return [];
      used.add(value);
      choicesByFeat.set(id, used);
    }
    return [[key, value]];
  }));
}

export function prerequisitesMet(prerequisites, context) {
  return prerequisites.every((prerequisite) =>
    prerequisiteMet(prerequisite, context),
  );
}

const heritageAncestryOptions = new Map([
  ["racial-heritage", new Set(["catfolk", "drow", "dwarf", "elf", "gnome", "goblin", "grippli", "half-elf", "half-orc", "halfling", "hobgoblin", "kobold", "orc", "ratfolk", "tengu", "triaxian", "vanara"])],
  ["planar-heritage", new Set(["aasimar", "aphorite", "duskwalker", "fetchling", "ifrit", "oread", "sylph", "tiefling", "undine"])],
]);

function ancestryMatches(id, context) {
  const ancestry = context.ancestryId;
  if (ancestry === id) return true;
  if (ancestry === "half-elf" && ["elf", "human"].includes(id)) return true;
  if (ancestry === "half-orc" && ["orc", "human"].includes(id)) return true;
  if (!["human", "half-elf", "half-orc"].includes(ancestry)) return false;
  for (const [featId, options] of heritageAncestryOptions) {
    if (!(context.selectedIds?.includes(featId) || context.grantedFeatIds?.includes(featId))) continue;
    if (context.selectedFeatChoices?.[featId] === id && options.has(id)) return true;
  }
  return false;
}

function prerequisiteMet(prerequisite, context) {
  if (prerequisite.type === "level") {
    const level = context.classLevel;
    const ceilingLevel = context.acquisitionLevel ?? level;
    return (
      Number.isInteger(level) &&
      (prerequisite.minimum === undefined || level >= prerequisite.minimum) &&
      (prerequisite.maximum === undefined ||
        ceilingLevel <= prerequisite.maximum)
    );
  }
  if (prerequisite.type === "class-level")
    return (
      (context.classLevels?.[prerequisite.classId] ??
        (context.classId === prerequisite.classId ? context.classLevel : 0)) >=
      prerequisite.minimum
    );
  if (prerequisite.type === "ancestry") return ancestryMatches(prerequisite.id, context);
  if (prerequisite.type === "no-prior-feat")
    return !(context.priorSelectedIds ?? context.selectedIds ?? []).includes(prerequisite.id)
      && !context.grantedFeatIds?.includes(prerequisite.id);
  if (prerequisite.type === "deity")
    return context.deityId === prerequisite.id;
  if (prerequisite.type === "worship") {
    const deityAlignment = context.deityAlignment;
    if (!characterAlignments.includes(deityAlignment)) return false;
    if (prerequisite.requirement === "any") return true;
    if (prerequisite.requirement === "good-deity") return deityAlignment.endsWith("-good");
    if (!characterAlignments.includes(context.alignment)) return false;
    if (prerequisite.requirement === "matching-alignment") return context.alignment === deityAlignment;
    if (prerequisite.requirement === "within-one-step")
      return alignmentsWithinOneStep([{ alignment: context.alignment }], deityAlignment).length > 0;
    return false;
  }
  if (prerequisite.type === "alignment")
    return characterAlignments.includes(context.alignment) && Array.isArray(prerequisite.allowed)
      && prerequisite.allowed.includes(context.alignment);
  if (prerequisite.type === "size") {
    const sizes = [
      "fine",
      "diminutive",
      "tiny",
      "small",
      "medium",
      "large",
      "huge",
      "gargantuan",
      "colossal",
    ];
    const size = sizes.indexOf(context.size);
    const minimum = prerequisite.minimum
      ? sizes.indexOf(prerequisite.minimum)
      : 0;
    const maximum = prerequisite.maximum
      ? sizes.indexOf(prerequisite.maximum)
      : sizes.length - 1;
    return (
      size !== -1 &&
      minimum !== -1 &&
      maximum !== -1 &&
      size >= minimum &&
      size <= maximum
    );
  }
  if (prerequisite.type === "caster-level")
    return context.casterLevel >= prerequisite.minimum;
  if (prerequisite.type === "spell-level") {
    const levels = prerequisite.castingType
      ? [context.spellLevels?.[prerequisite.castingType]]
      : Object.values(context.spellLevels ?? {});
    return levels.some((level) => level >= prerequisite.minimum);
  }
  if (prerequisite.type === "ability")
    return context.abilities?.[prerequisite.key] >= prerequisite.minimum;
  if (prerequisite.type === "bab")
    return context.baseAttackBonus >= prerequisite.minimum;
  if (prerequisite.type === "save")
    return context.saves?.[prerequisite.key] >= prerequisite.minimum;
  if (prerequisite.type === "skill")
    return context.skillRanks?.[prerequisite.key] >= prerequisite.minimum;
  if (prerequisite.type === "feature")
    return context.featureIds?.includes(prerequisite.id);
  if (prerequisite.type === "racial-trait")
    return context.racialTraitIds?.includes(prerequisite.id) ?? false;
  if (prerequisite.type === "racial-trait-name")
    return context.racialTraitNames?.some((name) => name.toLowerCase().includes(prerequisite.contains.toLowerCase())) ?? false;
  if (prerequisite.type === "creature-type") return context.creatureType === prerequisite.id;
  if (prerequisite.type === "racial-spell-like-ability")
    return context.racialSpellLikeAbilities?.some(({ name }) => prerequisite.name === undefined || name === prerequisite.name) ?? false;
  if (prerequisite.type === "spell-access")
    return context.spellIds?.includes(prerequisite.id);
  if (prerequisite.type === "rule") return false;
  if (prerequisite.type === "feat")
    return context.selectedIds?.includes(prerequisite.id) || context.grantedFeatIds?.includes(prerequisite.id);
  if (prerequisite.type === "matching-choice") {
    const candidateChoice = context.selectedFeatChoices?.[context.candidateId];
    const prerequisiteChoice =
      context.selectedFeatChoices?.[prerequisite.featId];
    return (
      candidateChoice === undefined ||
      (prerequisiteChoice !== undefined &&
        candidateChoice === prerequisiteChoice)
    );
  }
  if (prerequisite.type === "choice-value")
    return (
      context.selectedFeatChoices?.[prerequisite.featId]
        ?.trim()
        .toLocaleLowerCase() === prerequisite.value.trim().toLocaleLowerCase()
    );
  if (prerequisite.type === "any")
    return prerequisite.prerequisites.some((alternative) =>
      prerequisiteMet(alternative, context),
    );
  return true;
}

function assertLevel(level) {
  if (!Number.isInteger(level) || level < 1 || level > 20)
    throw new RangeError("Level must be an integer from 1 to 20.");
}

export function normalizeIounSkillTraining(value) {
  const skill = typeof value?.skill === "string" ? value.skill.trim().slice(0, 100) : "";
  if (!skill) return;
  return { skill, ...(value.wornForDay === true ? { wornForDay: true } : {}) };
}

export function normalizeStoredIounSpells(value) {
  if (!Array.isArray(value)) return [];
  let capacity = 3;
  return value.flatMap((entry) => {
    if (typeof entry?.spellId !== "string" || !/^[a-z0-9-]{1,100}$/.test(entry.spellId) ||
      typeof entry.classId !== "string" || !/^[a-z0-9-]{1,64}$/.test(entry.classId) ||
      !Number.isInteger(entry.slotLevel) || entry.slotLevel < 0 || Math.max(1, entry.slotLevel) > capacity) return [];
    capacity -= Math.max(1, entry.slotLevel);
    return [{ spellId: entry.spellId, classId: entry.classId, slotLevel: entry.slotLevel }];
  });
}

function isRankRecord(value) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? Object.fromEntries(
        Object.entries(value).filter(
          ([name, ranks]) =>
            typeof name === "string" && Number.isInteger(ranks) && ranks >= 0,
        ),
      )
    : {};
}
function isStringRecord(value) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? Object.fromEntries(
        Object.entries(value).filter(
          ([name, id]) => typeof name === "string" && typeof id === "string",
        ),
      )
    : {};
}
function isStringArrayRecord(value, validKeys) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? Object.fromEntries(
        Object.entries(value).flatMap(([key, entries]) =>
          validKeys.has(key) && Array.isArray(entries)
            ? [[key, entries.filter((entry) => typeof entry === "string")]]
            : [],
        ),
      )
    : {};
}
function isNestedRankRecord(value, validKeys) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? Object.fromEntries(
        Object.entries(value).flatMap(([key, entries]) =>
          validKeys.has(key) ? [[key, isRankRecord(entries)]] : [],
        ),
      )
    : {};
}
