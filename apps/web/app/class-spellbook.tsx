"use client";

import { useEffect, useMemo, type ComponentProps } from "react";
import { oracleBondedSpiritSpells } from "../../../packages/engine/src/oracle-spirit-guide.js";
import { optionGroups } from "./character-catalogue";
import { Spellbook } from "./spellbook";
import type { TouchSpellCasting } from "./spirit-animal-casting";
import type { ConsumeSpellsResource } from "./arcanist-consume-spells";
import { classSpellAutomation } from "./archetype-spell-automation";
import { spellsFromAdjustedChoices } from "./archetype-spell-choices";
import { SpontaneousSpellbook } from "./spontaneous-spellbook";
import { spellCatalogueModifiers, spellsFromArchetypeGrants } from "./archetype-spell-grants";
import type { ConduitSpellcasting } from "./witch-conduit-surge";
import type { FrozenCaressCasting } from "./witch-winter-hexes";
import type { JinxCasting } from "./witch-jinx-eating";
import { abilityModifiers as calculateAbilityModifiers, normalizeSpellSlotUses, preparedSourceAvailableSpells, spellSaveDC, spellcastingProgression, spellcastingTradition, spellsAvailableToClass } from "../../../packages/engine/src/index.js";
import { normalizePreparedSpellsWithOpposition } from "../../../packages/engine/src/wizard-opposition-preparation.js";
import { normalizeKnownSpells, spontaneousSpellcastingProgression } from "../../../packages/engine/src/spontaneous-spellcasting.js";
import { bloodlineBonusSpells } from "../../../packages/engine/src/sorcerer-bloodlines.js";
import { witchPatronFromChoices, witchPatronSpells } from "../../../packages/engine/src/witch-patrons.js";
import { mysteryBonusSpells } from "../../../packages/engine/src/oracle-mysteries.js";
import { hauntedCurseSpells } from "../../../packages/engine/src/oracle-curses.js";
import { oracleCureInflictSpells } from "../../../packages/engine/src/oracle-spellcasting.js";
import type { AbilityScores, ActiveEffect, CharacterClass, CharacterOption, CharacterSpell, GrappleCondition } from "../../../packages/types/src/index.js";
import { equippedArcaneSpellFailureChance, type InventoryEntry } from "./equipment-panel";
import { concentrationCasterLevel, type GrappleCastingRules } from "./grapple-casting";

type SpellTraitBonuses = Record<string, { casterLevel: number; metamagicLevelAdjustment: number }>;

const abilityLabels = { intelligence: "Intelligence", wisdom: "Wisdom", charisma: "Charisma" } as const;
const wizardOppositionFeatureIds = ["wizard-opposition-school-1-first", "wizard-opposition-school-1-second"];
const schoolSavantOppositionFeatureIds = ["school-savant-opposition-school-1-first", "school-savant-opposition-school-1-second"];

const witchPatrons = optionGroups.find(({ id }) => id === "witch-patrons")?.options ?? [];
const spiritGuideSpirits = optionGroups.find(({ id }) => id === "oracle-spirit-guide-spirits")?.options ?? [];

function selectedOption(classId: string, groupId: string, featureId: string, selectedOptions: Record<string, string>) {
  if (!classId) return undefined;
  return optionGroups.find((group) => group.id === groupId)?.options.find((option) => option.id === selectedOptions[featureId]) as CharacterOption | undefined;
}

function mergeSpellLists(baseSpells: CharacterSpell[], grantedSpells: CharacterSpell[]) {
  const byId = new Map(baseSpells.map((spell) => [spell.id, spell]));
  for (const spell of grantedSpells) byId.set(spell.id, spell);
  return [...byId.values()];
}

const signatureSpellOption = (spell: CharacterSpell): CharacterOption => ({
  id: `spell-specialist-signature-spells-${spell.id}`,
  name: spell.name,
  groupId: "spell-specialist-signature-spells",
  classIds: ["arcanist"],
  minimumLevel: 1,
  prerequisites: [],
  benefit: `Cast ${spell.name} as a signature spell without preparing it. ${spell.summary}`,
  spellId: spell.id,
  spellLevel: spell.levelByClass.arcanist,
  castsAsPrepared: true,
  preparedCapacityCost: 1,
  spellSaveDcBonus: 1,
  concentrationBonus: { base: 2, improvedAtLevel: 10, improved: 4 },
  signatureSpellTechniques: true,
  source: { title: "Advanced Class Guide", page: 78, url: "https://www.aonprd.com/ArchetypeDisplay.aspx?FixedName=Arcanist%20Spell%20Specialist" },
});

export function ClassSpellbook({
  characterClass,
  spells,
  classLevel,
  earnedClassLevel = classLevel,
  casterLevelBonus = 0,
  additionalBaseSpells,
  preparedSourceBookFor,
  hauntedSpellAdditions,
  silentCasting = false,
  abilities,
  selectedOptions,
  spellTraitBonuses = {},
  selectedSpellIds,
  onSelectedSpellIdsChange,
  slotUses,
  onSlotUsesChange,
  reservoir,
  onReservoirPointsChange,
  consumeSpells,
  criticalStrikeResource,
  bondedObjectCastResource,
  preparationBlockReason,
  refreshDayBlocked,
  ritualSpellFailure,
  deafened,
  onRefreshClassResources,
  activeEffects = [],
  onAddEffect,
  onRemoveEffectByName,
  inventory = [],
  grappleCasting,
  unconsciousFromNonlethal,
  spellCastRestriction,
  conduitSurge,
  dimensionalAugmentation,
  onDimensionalTravel,
  crashingWaves,
  castingEnhancement,
  rapture,
  reckoning,
  familiarDivination,
  onDivinationCast,
  frozenCaress,
  jinxCasting,
  patronSaveDcBonus = 0,
  touchSpellCasting,
  arcaneSpellFailureChance = equippedArcaneSpellFailureChance(inventory,
    spellcastingTradition(characterClass) === "arcane" ? characterClass.arcaneSpellFailure ?? characterClass.spellcasting?.arcaneSpellFailure : { applies: false },
    classLevel,
  ),
}: {
  characterClass: CharacterClass;
  spells: CharacterSpell[];
  classLevel: number;
  earnedClassLevel?: number;
  casterLevelBonus?: number;
  additionalBaseSpells?: CharacterSpell[];
  preparedSourceBookFor?: (catalogue: CharacterSpell[], maximumSpellLevel: number, automaticSpellIds: string[]) => ComponentProps<typeof Spellbook>["sourceBook"];
  hauntedSpellAdditions?: Record<string, number>;
  silentCasting?: boolean;
  abilities: AbilityScores;
  selectedOptions: Record<string, string>;
  spellTraitBonuses?: SpellTraitBonuses;
  selectedSpellIds: string[];
  onSelectedSpellIdsChange: (spellIds: string[]) => void;
  slotUses: Record<number, number>;
  onSlotUsesChange: (uses: Record<number, number>) => void;
  reservoir: ComponentProps<typeof Spellbook>["reservoir"];
  onReservoirPointsChange: (points: number) => void;
  consumeSpells?: ConsumeSpellsResource;
  criticalStrikeResource?: { maximum: number | null; used: number; onUsedChange: (used: number) => void };
  bondedObjectCastResource?: ComponentProps<typeof Spellbook>["bondedObjectCastResource"];
  preparationBlockReason?: string;
  refreshDayBlocked?: boolean;
  ritualSpellFailure?: boolean;
  deafened?: boolean;
  onRefreshClassResources?: () => void;
  activeEffects?: ActiveEffect[];
  onAddEffect?: (effect: ActiveEffect) => void;
  onRemoveEffectByName?: (name: string) => void;
  inventory?: InventoryEntry[];
  spellCastRestriction?: ComponentProps<typeof Spellbook>["spellCastRestriction"];
  conduitSurge?: ConduitSpellcasting;
  dimensionalAugmentation?: ComponentProps<typeof Spellbook>["dimensionalAugmentation"];
  onDimensionalTravel?: ComponentProps<typeof Spellbook>["onDimensionalTravel"];
  crashingWaves?: ComponentProps<typeof Spellbook>["crashingWaves"];
  castingEnhancement?: ComponentProps<typeof Spellbook>["castingEnhancement"];
  rapture?: ComponentProps<typeof Spellbook>["rapture"];
  reckoning?: ComponentProps<typeof Spellbook>["reckoning"];
  familiarDivination?: ComponentProps<typeof Spellbook>["familiarDivination"];
  onDivinationCast?: ComponentProps<typeof Spellbook>["onDivinationCast"];
  frozenCaress?: FrozenCaressCasting;
  jinxCasting?: JinxCasting;
  patronSaveDcBonus?: number;
  grappleCasting?: { condition: GrappleCondition; bonus: number; bondedObject?: GrappleCastingRules["bondedObject"] };
  unconsciousFromNonlethal?: boolean;
  touchSpellCasting?: TouchSpellCasting;
  arcaneSpellFailureChance?: number;
}) {
  const spellcasting = characterClass.spellcasting;
  const castingAbility = spellcasting?.ability ?? "intelligence";
  const abilityScore = abilities[castingAbility];
  const saveDcAbilityScore = abilityScore + (characterClass.spellcastingAbilityScoreBonus ?? 0);
  const casterLevel = concentrationCasterLevel(characterClass.id, classLevel) + casterLevelBonus;
  const grappleRules = grappleCasting && {
    condition: grappleCasting.condition,
    modifier: casterLevel + calculateAbilityModifiers(abilities)[castingAbility] + grappleCasting.bonus,
    divine: spellcastingTradition(characterClass) === "divine",
    bondedObject: grappleCasting.bondedObject,
  };
  const spontaneous = spellcasting?.castingType === "spontaneous";
  const preparedCasting = useMemo(() => spellcasting && !spontaneous ? spellcastingProgression(characterClass, classLevel, { abilityScore }) : null, [abilityScore, characterClass, classLevel, spellcasting, spontaneous]);
  const spontaneousCasting = useMemo(() => spellcasting && spontaneous ? spontaneousSpellcastingProgression(characterClass, classLevel, { abilityScore }) : null, [abilityScore, characterClass, classLevel, spellcasting, spontaneous]);
  const casting = spontaneousCasting ?? preparedCasting;
  const maximumSpellLevel = casting?.maximumSpellLevel ?? 0;
  const spellListClassId = characterClass.spellListClassId ?? characterClass.id;
  const excludedSpellIds = useMemo(() => new Set(characterClass.spellListExclusions ?? []), [characterClass.spellListExclusions]);
  const baseSpells = useMemo(() => casting ? mergeSpellLists(
    spellsAvailableToClass(spells, spellListClassId, maximumSpellLevel, characterClass.spellListAdditions, characterClass.spellListExclusions),
    [...(additionalBaseSpells ?? []), ...spellsFromArchetypeGrants(spells, characterClass.spellGrants, characterClass.id, earnedClassLevel, maximumSpellLevel, "list")],
  ) : [], [additionalBaseSpells, casting, characterClass.id, characterClass.spellGrants, characterClass.spellListAdditions, characterClass.spellListExclusions, earnedClassLevel, maximumSpellLevel, spellListClassId, spells]);
  const bloodline = selectedOption(characterClass.id, "sorcerer-bloodlines", "sorcerer-bloodline-1", selectedOptions);
  const mystery = selectedOption(characterClass.id, "oracle-mysteries", "oracle-mystery-1", selectedOptions);
  const wizardSchool = selectedOption(characterClass.id, "wizard-schools", "wizard-arcane-school-1", selectedOptions);
  const elementalMaster = characterClass.features.some((feature) => feature.id === "arcanist-elemental-master-elemental-focus-su-1");
  const elementalMasterElement = elementalMaster
    ? selectedOption(characterClass.id, "elemental-master-elements", "arcanist-elemental-master-elemental-focus-su-1", selectedOptions)
    : undefined;
  const spellOptions = useMemo(() => [
    ...Object.entries(selectedOptions).flatMap(([featureId, optionId]) => {
      const option = optionGroups.flatMap((group) => group.options).find((candidate) => candidate.id === optionId);
      if (option) return [option];
      if (featureId.startsWith("arcanist-spell-specialist-signature-spells-") && optionId.startsWith("spell-specialist-signature-spells-")) {
        const spell = spells.find((candidate) => `spell-specialist-signature-spells-${candidate.id}` === optionId);
        return spell ? [signatureSpellOption(spell)] : [];
      }
      return [];
    }),
    ...characterClass.features
      .filter((feature) => feature.level <= classLevel && feature.grantsAllOptions && feature.optionGroupId)
      .flatMap((feature) => optionGroups.find((group) => group.id === feature.optionGroupId)?.options ?? [])
      .filter((option) => option.minimumLevel <= classLevel),
  ].filter((option) => option.spellId && option.classIds.includes(characterClass.id)), [characterClass.features, characterClass.id, classLevel, selectedOptions, spells]);
  const patronSpells = useMemo(() => characterClass.id === "witch"
    ? witchPatronSpells(spells, witchPatronFromChoices(witchPatrons, selectedOptions), earnedClassLevel, characterClass.id, characterClass.bonusSpellReplacementClassLevels)
    : [], [characterClass.id, characterClass.bonusSpellReplacementClassLevels, earnedClassLevel, selectedOptions, spells]);
  const grantedSpells = useMemo(() => {
    if (!casting) return [];
    const classGrants = characterClass.id === "sorcerer"
      ? bloodlineBonusSpells(spells, bloodline, classLevel, characterClass.id)
      : characterClass.id === "oracle"
        ? mysteryBonusSpells(spells, mystery, earnedClassLevel, characterClass.id, characterClass.bonusSpellReplacementClassLevels)
        : patronSpells;
    return [
      ...classGrants.filter((spell) => spell.levelByClass[characterClass.id] <= maximumSpellLevel),
      ...spellsFromArchetypeGrants(spells, characterClass.spellGrants, characterClass.id, earnedClassLevel, maximumSpellLevel, "known",
        activeEffects.map(({ name }) => name), Object.values(selectedOptions)),
      ...oracleBondedSpiritSpells(characterClass, earnedClassLevel, maximumSpellLevel, selectedOptions, spiritGuideSpirits, spells),
      ...spellsFromAdjustedChoices(spells, characterClass, earnedClassLevel, maximumSpellLevel, selectedOptions),
      ...hauntedCurseSpells(spells, hauntedSpellAdditions, characterClass.id, maximumSpellLevel),
      ...oracleCureInflictSpells(baseSpells, characterClass, selectedOptions),
    ];
  }, [activeEffects, baseSpells, bloodline, casting, characterClass, classLevel, earnedClassLevel, hauntedSpellAdditions, maximumSpellLevel, mystery, patronSpells, selectedOptions, spells]);
  const allowedGrantedSpells = useMemo(() => grantedSpells.filter((spell) => !excludedSpellIds.has(spell.id)), [excludedSpellIds, grantedSpells]);
  const optionSpells = useMemo(() => spellOptions.flatMap((option) => {
    const spell = spells.find((candidate) => candidate.id === option.spellId);
    return spell && !excludedSpellIds.has(spell.id) && option.spellLevel !== undefined && (option.ignoresMaximumSpellLevel || option.spellLevel <= maximumSpellLevel)
      ? [{ ...spell, levelByClass: { ...spell.levelByClass, [characterClass.id]: option.spellLevel } }]
      : [];
  }), [characterClass.id, excludedSpellIds, maximumSpellLevel, spellOptions, spells]);
  const availableSpells = useMemo(() => mergeSpellLists(baseSpells, [...allowedGrantedSpells, ...optionSpells]), [allowedGrantedSpells, baseSpells, optionSpells]);
  const spellArchetypeBonuses = useMemo(() => spellCatalogueModifiers(availableSpells, characterClass, earnedClassLevel, Object.values(selectedOptions), {
    bonus: patronSaveDcBonus, patronSpells,
  }), [availableSpells, characterClass, earnedClassLevel, patronSaveDcBonus, patronSpells, selectedOptions]);
  const onDemandSpellCosts = useMemo(() => Object.fromEntries(spellOptions.flatMap((option) => {
    if (!option?.castsAsPrepared || !option.spellId || excludedSpellIds.has(option.spellId) || !option.classIds.includes(characterClass.id)) return [];
    const resource = option.resourceCost;
    const cost = !resource || classLevel >= (resource.freeAtClassLevel ?? Number.POSITIVE_INFINITY) ? 0 : Math.max(resource.minimum ?? 0, (resource.base ?? 0) + (resource.levelDivisor ? Math.floor((option.spellLevel ?? 0) / resource.levelDivisor) : 0));
    const concentrationBonus = classLevel >= (option.concentrationBonus?.improvedAtLevel ?? Number.POSITIVE_INFINITY) ? option.concentrationBonus?.improved ?? option.concentrationBonus?.base ?? 0 : option.concentrationBonus?.base ?? 0;
    return [[option.spellId, { resourceId: resource?.resourceId, cost, label: resource?.label ?? "Signature Spell", consumesSpellSlot: resource?.consumesSpellSlot ?? true, saveDcBonus: option.spellSaveDcBonus ?? 0, concentrationBonus, signatureSpellTechniques: option.signatureSpellTechniques ?? false, ...(resource?.summonTracker ? { summonTracker: { name: resource.summonTracker.name, description: resource.summonTracker.description, rounds: classLevel >= (resource.summonTracker.untilDismissedAtClassLevel ?? Number.POSITIVE_INFINITY) ? 999 : Math.min(999, classLevel * resource.summonTracker.roundsPerClassLevel), replaceExisting: resource.summonTracker.replaceExisting, untilDismissed: classLevel >= (resource.summonTracker.untilDismissedAtClassLevel ?? Number.POSITIVE_INFINITY) } } : {}) }]];
  })), [characterClass.id, classLevel, excludedSpellIds, spellOptions]);
  const grantedSpellIds = useMemo(() => allowedGrantedSpells.map((spell) => spell.id), [allowedGrantedSpells]);
  const oppositionSchoolIds = useMemo(() => {
    const featureIds = characterClass.id === "wizard" ? wizardOppositionFeatureIds : characterClass.id === "arcanist" ? schoolSavantOppositionFeatureIds : [];
    return featureIds.map((featureId) => selectedOptions[featureId]).filter((id): id is string => Boolean(id));
  }, [characterClass.id, selectedOptions]);
  const oppositionSpellIds = useMemo(() => {
    const oppositionElementId = characterClass.id === "wizard" ? wizardSchool?.elementalOppositionSchool : elementalMasterElement?.elementalOppositionSchool;
    if (!oppositionElementId) return [];
    const oppositionElement = optionGroups.find((group) => group.id === "wizard-schools")?.options
      .find((option) => option.id === `wizard-school-${oppositionElementId}`);
    return Object.values(oppositionElement?.elementalSpellIdsByLevel ?? {}).flat();
  }, [characterClass.id, elementalMasterElement?.elementalOppositionSchool, wizardSchool?.elementalOppositionSchool]);
  const restrictedBonus = useMemo(() => elementalMasterElement ? {
    eligibleSpellIds: Object.values(elementalMasterElement.elementalSpellIdsByLevel ?? {}).flat(),
    countPerLevel: 1,
    label: `${elementalMasterElement.name} bonus slot`,
  } : null, [elementalMasterElement]);
  const preparedCapacityCosts = spellOptions.reduce<Record<number, number>>((costs, option) => {
    if (option.preparedCapacityCost && option.spellLevel !== undefined) costs[option.spellLevel] = (costs[option.spellLevel] ?? 0) + option.preparedCapacityCost;
    return costs;
  }, {});
  const preparedLimits = (preparedCasting?.prepared ?? []).map((entry) => ({ ...entry, count: Math.max(0, entry.count - (preparedCapacityCosts[entry.level] ?? 0)) }));
  const limits = spontaneousCasting?.known ?? preparedLimits;
  const slots = casting?.slots ?? [];
  const spellDcs = casting ? Object.fromEntries(Array.from({ length: Math.max(maximumSpellLevel, ...spellOptions.map((option) => option.spellLevel ?? 0)) + 1 }, (_, spellLevel) => [spellLevel, spellSaveDC(saveDcAbilityScore, spellLevel)])) : {};
  const requiredSchool = characterClass.features.some((feature) => feature.id === "arcanist-twilight-sage-necromantic-focus-ex-1") ? "necromancy" : undefined;
  const sourceBook = spontaneous ? undefined : preparedSourceBookFor?.(availableSpells, maximumSpellLevel, grantedSpellIds);
  const preparedCatalogue = sourceBook ? preparedSourceAvailableSpells(availableSpells, spellListClassId, sourceBook.knownSpellIds, sourceBook.automaticSpellIds, sourceBook.learnedCantripIds) : availableSpells;
  const normalizeSelections = (spellIds: string[]) => spontaneous
    ? normalizeKnownSpells(spellIds, availableSpells, spellListClassId, limits, grantedSpellIds)
    : normalizePreparedSpellsWithOpposition(spellIds.filter((id) => !onDemandSpellCosts[id]), preparedCatalogue, spellListClassId, limits, oppositionSchoolIds, oppositionSpellIds, restrictedBonus, requiredSchool);

  useEffect(() => {
    const next = normalizeSelections(selectedSpellIds);
    if (next.length !== selectedSpellIds.length || next.some((id, index) => id !== selectedSpellIds[index])) onSelectedSpellIdsChange(next);
  }, [availableSpells, characterClass.id, grantedSpellIds, limits, oppositionSchoolIds, oppositionSpellIds, preparedCatalogue, selectedSpellIds, spontaneous]);
  useEffect(() => {
    const next = normalizeSpellSlotUses(slotUses, slots);
    if (Object.keys(next).length !== Object.keys(slotUses).length || Object.entries(next).some(([level, used]) => slotUses[Number(level)] !== used)) onSlotUsesChange(next);
  }, [slotUses, slots]);
  useEffect(() => {
    const deathRelease = activeEffects.find((effect) => effect.deathRelease);
    if (deathRelease && reservoir?.current === 0) onRemoveEffectByName?.(deathRelease.name);
  }, [activeEffects, onRemoveEffectByName, reservoir?.current]);

  if (!casting) return null;
  const refreshDay = () => {
    onSlotUsesChange({});
    onRefreshClassResources?.();
  };
  if (spontaneousCasting) return <SpontaneousSpellbook
    key={characterClass.id} spells={availableSpells} spellTraitBonuses={spellTraitBonuses} spellArchetypeBonuses={spellArchetypeBonuses}
    classId={spellListClassId} className={characterClass.name} casterLevel={casterLevel} castingAbilityName={abilityLabels[castingAbility]}
    slots={spontaneousCasting.slots} knownLimits={spontaneousCasting.known} spellDcs={spellDcs} maximumSpellLevel={maximumSpellLevel}
    knownSpellIds={selectedSpellIds} grantedSpellIds={grantedSpellIds} onKnownSpellIdsChange={(spellIds) => onSelectedSpellIdsChange(normalizeSelections(spellIds))}
    slotUses={slotUses} onSlotUsesChange={(uses) => onSlotUsesChange(normalizeSpellSlotUses(uses, slots))} onRefreshDay={refreshDay}
    onAddEffect={onAddEffect}
    arcaneSpellFailureChance={arcaneSpellFailureChance}
    ritualSpellFailure={ritualSpellFailure}
    deafened={deafened}
    silentCasting={silentCasting}
    grappleCasting={grappleRules}
    unconsciousFromNonlethal={unconsciousFromNonlethal}
    spellCastRestriction={spellCastRestriction}
    conduitSurge={conduitSurge}
    onDimensionalTravel={onDimensionalTravel}
    crashingWaves={crashingWaves}
    castingEnhancement={castingEnhancement}
    rapture={rapture}
    reckoning={reckoning}
    onDivinationCast={onDivinationCast}
    touchSpellCasting={touchSpellCasting}
  />;
  return <Spellbook
    key={characterClass.id} spells={preparedCatalogue} sourceBook={sourceBook} spellTraitBonuses={spellTraitBonuses} spellArchetypeBonuses={spellArchetypeBonuses}
    classId={spellListClassId} className={characterClass.name} casterLevel={casterLevel} castingAbilityName={abilityLabels[castingAbility]}
    slots={preparedCasting?.slots ?? []} preparedLimits={preparedLimits} spellDcs={spellDcs} maximumSpellLevel={maximumSpellLevel}
    preparedSpellIds={selectedSpellIds} onPreparedSpellIdsChange={(spellIds) => onSelectedSpellIdsChange(normalizeSelections(spellIds))}
    slotUses={slotUses} onSlotUsesChange={(uses) => onSlotUsesChange(normalizeSpellSlotUses(uses, slots))}
    reservoir={reservoir} onReservoirChange={onReservoirPointsChange} onRefreshDay={refreshDay}
    consumeSpells={consumeSpells}
    oppositionSchoolIds={oppositionSchoolIds} oppositionSpellIds={oppositionSpellIds} restrictedBonus={restrictedBonus}
    onDemandSpellCosts={onDemandSpellCosts} requiredPreparedSchool={requiredSchool}
    spellAutomation={classSpellAutomation(characterClass, classLevel, Object.values(selectedOptions))}
    criticalStrikeResource={criticalStrikeResource} bondedObjectCastResource={bondedObjectCastResource}
    preparationBlockReason={preparationBlockReason}
    refreshDayBlocked={refreshDayBlocked}
    abilityModifiers={calculateAbilityModifiers(abilities)} activeEffects={activeEffects} onAddEffect={onAddEffect} onRemoveEffectByName={onRemoveEffectByName}
    arcaneSpellFailureChance={arcaneSpellFailureChance}
    ritualSpellFailure={ritualSpellFailure}
    deafened={deafened}
    silentCasting={silentCasting}
    grappleCasting={grappleRules}
    unconsciousFromNonlethal={unconsciousFromNonlethal}
    spellCastRestriction={spellCastRestriction}
    conduitSurge={conduitSurge}
    dimensionalAugmentation={dimensionalAugmentation}
    onDimensionalTravel={onDimensionalTravel}
    crashingWaves={crashingWaves}
    castingEnhancement={castingEnhancement}
    rapture={rapture}
    reckoning={reckoning}
    familiarDivination={familiarDivination}
    onDivinationCast={onDivinationCast}
    touchSpellCasting={touchSpellCasting}
    frozenCaress={frozenCaress}
    jinxCasting={jinxCasting}
  />;
}
