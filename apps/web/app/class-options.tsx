import { useEffect, useState } from "react";
import { spells as characterSpells, type CharacterSpell } from "./character-catalogue";
import { alignmentsWithinOneStep, channelEnergyChoices, domainSpellOptionId, separatistDomainFeatureId, separatistDomainOptions, separatistDomainPowerContext } from "../../../packages/engine/src/cleric-alignment.js";
import { channelEnergyProgression } from "../../../packages/engine/src/channel-energy.js";
import { calculateFavoredTerrainBonuses } from "../../../packages/engine/src/index.js";
import { optionsGrantedBySelection } from "../../../packages/engine/src/dependent-options.js";
import { arcaneBondDetailOptions } from "../../../packages/engine/src/wizard-arcane-bond.js";
import { oppositionSchoolOptions } from "../../../packages/engine/src/wizard-schools.js";
import { specialistSchoolSpells } from "../../../packages/engine/src/wizard-specialist-slots.js";
import type { AbilityName, ActiveEffect, CharacterOption } from "../../../packages/types/src/index.js";
import type { DailyResource } from "./class-features";

type BloodlineVariant = NonNullable<CharacterOption["variants"]>[number];
type Option = Pick<CharacterOption, "id" | "name" | "benefit"> & Partial<Omit<CharacterOption, "id" | "name" | "benefit">>;
type Choice = { id: string; name: string; level: number; classLevel?: number; favoredTerrainBaseBonus?: number; companionRoster?: { label: string; budgetBase?: number; levelMultiplier?: number; levelAdjustment?: number; minimumBudget?: number; lockAllocatedLevels?: boolean }; options: Option[]; selected?: Option; requiredOptionId?: string; requiredOptionMessage?: string };
type ChoiceChangeRule = { locked: boolean; preventClear?: boolean; message: string };

const domainSpellLevel = (choice: Choice) => Number(choice.id.match(/^(?:cleric|druid|sacred-servant|faith-singer)-domain-spell-(\d+)$/)?.[1] ?? 0);
const specialistSpellLevel = (choice: Choice) => Number(choice.id.match(/^(?:wizard|school-savant)-specialist-spell-(\d+)$/)?.[1] ?? 0);
const isArcaneSchoolChoice = (choice: Choice) => choice.id === "wizard-arcane-school-1" || choice.id === "school-savant-school-focus-1";
const isWizardOpposition = (choice: Choice) => choice.id.startsWith("wizard-opposition-school-") || choice.id.startsWith("school-savant-opposition-school-");
const isPaladinMercy = (choice: Choice) => choice.id.startsWith("paladin-mercy-");
const isOracleRevelation = (choice: Choice) => choice.id.startsWith("oracle-revelation-");
const choiceOrder = (choice: Choice) => {
  if (choice.id === "wizard-arcane-bond-1") return 5;
  if (choice.id === "wizard-familiar-1" || choice.id === "wizard-bonded-object-1") return 6;
  if (choice.id === "cleric-deity-1" || choice.id === "sacred-servant-deity-1" || choice.id === "faith-singer-deity-1" || isArcaneSchoolChoice(choice) || choice.id === "sorcerer-bloodline-1") return 10;
  if (choice.id === "paladin-divine-bond-5") return 11;
  if (choice.id === "cleric-alignment-1" || choice.id === "faith-singer-alignment-1" || choice.id.endsWith("opposition-school-1-first")) return 20;
  if (choice.id.endsWith("opposition-school-1-second")) return 21;
  const specialistLevel = specialistSpellLevel(choice);
  if (specialistLevel) return 30 + specialistLevel;
  if (choice.id === "cleric-channel-energy-type-1") return 30;
  if (choice.id === "cleric-domain-1-first" || choice.id === "sacred-servant-domain-4" || choice.id === "faith-singer-domain-2") return 40;
  if (choice.id === "cleric-domain-1-second" || choice.id === separatistDomainFeatureId) return 41;
  const domainLevel = domainSpellLevel(choice);
  return domainLevel ? 50 + domainLevel : 100;
};

const variantDetail = (variant: BloodlineVariant) => variant.breathShape ?? variant.movement ?? "";

const normalizedRuleName = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const replacedNestedPower = (power: { name: string; level: number }, replacesText: string) => {
  const normalized = normalizedRuleName(replacesText);
  if (normalized.includes(normalizedRuleName(power.name))) return true;
  if (!/\b(?:domain|bloodline|school)\s+powers?\b|\brevelations?\b/.test(normalized)) return false;
  const levels = [...replacesText.matchAll(/\b(\d+)(?:st|nd|rd|th)\b/gi)].map((match) => Number(match[1]));
  return levels.length ? levels.includes(power.level) : true;
};

function OptionDetails({ option, archetypeReplacesText = "", domainPowerContext }: {
  option: Option;
  archetypeReplacesText?: string;
  domainPowerContext?: ReturnType<typeof separatistDomainPowerContext>;
}) {
  const bloodline = Boolean(option.arcana || option.bonusSpells || option.bonusFeats || option.classSkill);
  const visiblePowers = option.powers?.filter((power) => !replacedNestedPower(power, archetypeReplacesText));
  return <div className="option-details">
    <p>{option.benefit}</p>
    {option.parentDomainId && <p><strong>Associated domain:</strong> {option.parentDomainId.replace(/^domain-/, "").replace(/-/g, " ")}</p>}
    {option.replacesPower && <p><strong>Replaces:</strong> {option.replacesPower}</p>}
    {option.requiredOptionIds?.length ? <p><strong>Requires selected option:</strong> {option.requiredOptionIds.map((id) => id.replaceAll("-", " ")).join(", ")}</p> : null}
    {option.classSkills && option.classSkills.length > 0 && <p><strong>Granted class skills:</strong> {option.classSkills.join(", ")}</p>}
    {option.classSkill && <p><strong>Bloodline class skill:</strong> {option.classSkill}</p>}
    {option.arcana && <p><strong>Bloodline arcana:</strong> {option.arcana}</p>}
    {option.variants && <div className="domain-powers"><strong>Bloodline variants</strong><ul>{option.variants.map((variant) => <li key={variant.id}><b>{variant.name}</b><span>{variant.energyType}{variantDetail(variant) && ` \u00b7 ${variantDetail(variant)}`}</span></li>)}</ul></div>}
    {domainPowerContext && <p aria-label="Second domain power values">
      Effective cleric level {domainPowerContext.level} · Wisdom modifier {domainPowerContext.wisdomModifier} · Charisma modifier {domainPowerContext.charismaModifier}
    </p>}
    {visiblePowers && visiblePowers.length > 0 && <div className="domain-powers">
      <strong>{bloodline ? "Bloodline powers" : "Granted powers"}</strong>
      <ul>{visiblePowers.map((power) => <li key={`${power.level}-${power.name}`}>
        <b>{power.name}</b> <small>{domainPowerContext && domainPowerContext.level < power.level
          ? `available at cleric level ${power.level + 2}`
          : `level ${domainPowerContext && power.level > 1 ? power.level + 2 : power.level}`}</small>
        {(!domainPowerContext || domainPowerContext.level >= power.level) && <span>{power.summary}</span>}
      </li>)}</ul>
    </div>}
    {option.bonusSpells && <div className="domain-spells"><strong>Bloodline bonus spells</strong><ol>{option.bonusSpells.map((spell) => <li key={spell.sorcererLevel}><b>{spell.sorcererLevel}</b><span>{spell.name} <small>spell level {spell.spellLevel}</small></span></li>)}</ol></div>}
    {option.bonusFeats && <div className="domain-powers"><strong>Bloodline bonus feats</strong><ul>{option.bonusFeats.map((feat) => <li key={feat}><span>{feat}</span></li>)}</ul></div>}
    {option.revelations && <div className="domain-powers"><strong>Revelations</strong><ul>{option.revelations.map((revelation) => <li key={revelation.id}><b>{revelation.name}</b> <small>level {revelation.minimumLevel}</small><span>{revelation.summary}</span></li>)}</ul></div>}
    {option.mysterySpells && <div className="domain-spells"><strong>Mystery spells</strong><ol>{option.mysterySpells.map((spell) => <li key={spell.oracleLevel}><b>{spell.oracleLevel}</b><span>{spell.name} <small>spell level {spell.spellLevel}</small></span></li>)}</ol></div>}
    {option.finalRevelation && <p><strong>Final revelation:</strong> {option.finalRevelation}</p>}
    {option.domainSpells && <div className="domain-spells"><strong>Domain spells</strong><ol>{option.domainSpells.map((spell) => <li key={spell.level}><b>{spell.level}</b><span>{spell.name}</span></li>)}</ol></div>}
  </div>;
}

function ChannelEnergyTracker({ level, charismaModifier, used, onUsedChange }: { level: number; charismaModifier: number; used: number; onUsedChange: (used: number) => void }) {
  const progression = channelEnergyProgression(level, charismaModifier);
  const normalizedUsed = Math.min(used, progression.usesPerDay);
  const remaining = progression.usesPerDay - normalizedUsed;
  return <div className="channel-tracker">
    <div><strong>{progression.dice}d6</strong><span>Will DC {progression.saveDC}</span></div>
    <output aria-label="Channel energy uses">{remaining}/{progression.usesPerDay} uses remaining</output>
    <div><button type="button" onClick={() => onUsedChange(normalizedUsed + 1)} disabled={remaining <= 0}>Use channel energy</button><button type="button" onClick={() => onUsedChange(0)} disabled={normalizedUsed === 0}>Refresh channels</button></div>
  </div>;
}

const isCompanionRoster = (choice: Choice) => Boolean(choice.companionRoster || choice.id === "beast-master-companion-roster-4");

function CompanionRoster({ choice, selectedOptions, classLevel, onOptionChange }: { choice: Choice; selectedOptions: Record<string, string>; classLevel: number; onOptionChange: (featureId: string, optionId: string) => void }) {
  const config = choice.companionRoster;
  const budget = config
    ? Math.max(config.minimumBudget ?? 1, (config.budgetBase ?? 0) + classLevel * (config.levelMultiplier ?? 1) + (config.levelAdjustment ?? 0))
    : classLevel >= 12 ? classLevel : Math.max(1, classLevel - 3);
  const rosterLabel = config?.label ?? "Beast Master";
  const key = (index: number, field: "companion" | "level") => `${choice.id}-${index}-${field}`;
  const entries = Array.from({ length: budget }, (_, index) => ({
    index,
    companionId: selectedOptions[key(index, "companion")] ?? "",
    level: Math.max(0, Number.parseInt(selectedOptions[key(index, "level")] ?? "0", 10) || 0)
  })).filter((entry) => entry.companionId);
  const allocated = entries.reduce((total, entry) => total + entry.level, 0);
  const nextIndex = Array.from({ length: budget }, (_, index) => index).find((index) => !selectedOptions[key(index, "companion")]);

  useEffect(() => {
    const configured = entries.length > 0;
    if (configured && selectedOptions[choice.id] !== "roster-configured") onOptionChange(choice.id, "roster-configured");
    if (!configured && selectedOptions[choice.id] === "roster-configured") onOptionChange(choice.id, "");
    let remaining = budget;
    for (let index = 0; index < 20; index += 1) {
      const companionKey = key(index, "companion");
      const levelKey = key(index, "level");
      const companionId = selectedOptions[companionKey];
      if (index >= budget) {
        if (companionId) onOptionChange(companionKey, "");
        if (selectedOptions[levelKey]) onOptionChange(levelKey, "");
        continue;
      }
      if (!companionId) {
        if (selectedOptions[levelKey]) onOptionChange(levelKey, "");
        continue;
      }
      const current = Math.max(1, Number.parseInt(selectedOptions[levelKey] ?? "1", 10) || 1);
      const normalized = Math.min(current, remaining);
      if (String(normalized) !== selectedOptions[levelKey]) onOptionChange(levelKey, String(normalized));
      remaining -= normalized;
      if (remaining <= 0) {
        for (let later = index + 1; later < 20; later += 1) {
          if (selectedOptions[key(later, "companion")]) onOptionChange(key(later, "companion"), "");
          if (selectedOptions[key(later, "level")]) onOptionChange(key(later, "level"), "");
        }
        break;
      }
    }
  }, [budget, choice.id, selectedOptions, onOptionChange]);

  const row = (index: number, companionId: string, level: number) => {
    const otherAllocated = allocated - level;
    const maximum = Math.max(1, budget - otherAllocated);
    return <div className="beast-master-companion" key={index}>
      <label>Companion {index + 1}<select aria-label={`${rosterLabel} companion ${index + 1}`} value={companionId} onChange={(event) => { onOptionChange(key(index, "companion"), event.target.value); onOptionChange(key(index, "level"), event.target.value ? "1" : ""); }}><option value="">Choose a companion</option>{choice.options.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}</select></label>
      {companionId && <label>Effective Druid levels<select aria-label={`${rosterLabel} companion ${index + 1} effective levels`} value={level || 1} onChange={(event) => onOptionChange(key(index, "level"), event.target.value)}>{Array.from({ length: maximum }, (_, value) => value + 1).map((value) => <option key={value} value={value} disabled={Boolean(config?.lockAllocatedLevels && value < level)}>{value}</option>)}</select></label>}
      {companionId && <button type="button" onClick={() => { onOptionChange(key(index, "companion"), ""); onOptionChange(key(index, "level"), ""); }}>Remove companion {index + 1}</button>}
    </div>;
  };

  return <article className="choice-card beast-master-roster"><h3>{choice.name} <small>level {choice.level}</small></h3><p>Allocate up to {budget} effective Druid level{budget === 1 ? "" : "s"} across any number of companions.</p>{config?.lockAllocatedLevels && <small>Allocated levels remain attached to a companion until it is released or lost.</small>}<output aria-label={`${rosterLabel} allocation`}>{allocated}/{budget} levels allocated</output>{entries.map((entry) => row(entry.index, entry.companionId, entry.level))}{nextIndex !== undefined && allocated < budget && row(nextIndex, "", 0)}</article>;
}

const spellAsOption = (spell: CharacterSpell, schoolName: string): Option => ({
  id: spell.id,
  name: spell.name,
  benefit: `Prepare ${spell.name} in this dedicated ${schoolName} specialist slot. ${spell.summary}`
});

export function ClassOptions({ choices, selectedOptions, classLevel, charismaModifier, abilityModifiers = {}, dailyResources = [], archetypeReplacesText = "", choiceChangeRules = {}, onOptionChange, onAddEffect }: { choices: Choice[]; selectedOptions: Record<string, string>; classLevel: number; charismaModifier: number; abilityModifiers?: Partial<Record<AbilityName, number>>; dailyResources?: DailyResource[]; archetypeReplacesText?: string; choiceChangeRules?: Record<string, ChoiceChangeRule>; onOptionChange: (featureId: string, optionId: string) => void; onAddEffect?: (effect: ActiveEffect) => void }) {
  const [actionAmounts, setActionAmounts] = useState<Record<string, number>>({});
  const [actionResults, setActionResults] = useState<Record<string, string>>({});
  const orderedChoices = [...choices].sort((left, right) => choiceOrder(left) - choiceOrder(right));
  const selectedDeity = orderedChoices.find((choice) => choice.id === "cleric-deity-1" || choice.id === "sacred-servant-deity-1" || choice.id === "faith-singer-deity-1" || choice.id === "nature-priest-deity-1")?.selected;
  const selectedAlignment = orderedChoices.find((choice) => choice.id === "cleric-alignment-1" || choice.id === "faith-singer-alignment-1" || choice.id === "nature-priest-alignment-1")?.selected;
  const selectedArcaneBond = orderedChoices.find((choice) => choice.id === "wizard-arcane-bond-1")?.selected;
  const selectedHuntersBond = orderedChoices.find((choice) => choice.id === "ranger-hunters-bond-4")?.selected;
  const selectedNatureBond = orderedChoices.find((choice) => choice.id === "druid-nature-bond-1")?.selected;
  const selectedWizardSchool = orderedChoices.find(isArcaneSchoolChoice)?.selected;
  const selectedSorcererBloodline = orderedChoices.find((choice) => choice.id === "sorcerer-bloodline-1")?.selected;
  const selectedBloodArcanistBloodline = orderedChoices.find((choice) => choice.id === "blood-arcanist-bloodline-1")?.selected;
  const selectedOracleMystery = orderedChoices.find((choice) => choice.id === "oracle-mystery-1")?.selected;
  const selectedDomains = orderedChoices.filter((choice) => choice.id === "cleric-domain-1-first" || choice.id === "cleric-domain-1-second" || choice.id === separatistDomainFeatureId || choice.id === "druid-domain-1" || choice.id === "sacred-servant-domain-4" || choice.id === "faith-singer-domain-2").flatMap((choice) => choice.selected ? [choice.selected] : []);
  const hasSeparatistDomain = orderedChoices.some(({ id }) => id === separatistDomainFeatureId);
  const preservesSpentDomainSlot = (choice: Choice) => hasSeparatistDomain && choice.id.startsWith("cleric-domain-spell-");
  const domainSlotChoices = orderedChoices.filter((choice) => domainSpellLevel(choice) > 0);
  const specialistSlotChoices = orderedChoices.filter((choice) => specialistSpellLevel(choice) > 0);
  const bloodlineSkillKey = "sorcerer-bloodline-class-skill";
  const bloodlineSkillChoices = selectedSorcererBloodline?.classSkillChoices ?? [];
  const bloodlineVariantKey = "sorcerer-bloodline-variant";
  const bloodlineVariants = selectedSorcererBloodline?.variants ?? [];
  const selectedBloodlineVariant = bloodlineVariants.find((variant) => variant.id === selectedOptions[bloodlineVariantKey]);
  const isElementalBloodline = selectedSorcererBloodline?.id === "sorcerer-bloodline-elemental";
  const channelUsedKey = "cleric-channel-energy-used";
  const channelClassLevel = orderedChoices.find((choice) => choice.id === "cleric-channel-energy-type-1")?.classLevel ?? classLevel;
  const channelProgression = channelEnergyProgression(channelClassLevel, charismaModifier);
  const channelUsed = Math.max(0, Number.parseInt(selectedOptions[channelUsedKey] ?? "0", 10) || 0);
  const domainSpellOptions = (level: number) => {
    const byId = new Map<string, Option>();
    for (const domain of selectedDomains) {
      const spell = domain.domainSpells?.find((entry) => entry.level === level);
      if (!spell) continue;
      const id = domainSpellOptionId(level, spell.name);
      if (!byId.has(id)) byId.set(id, { id, name: spell.name, benefit: `Prepare ${spell.name} in this dedicated domain slot. Granted by ${domain.name}.` });
    }
    return [...byId.values()].sort((left, right) => left.name.localeCompare(right.name));
  };
  const specialistOptions = (level: number) => {
    const schoolName = selectedWizardSchool?.name.replace(/ School$/, "") ?? "school";
    return specialistSchoolSpells(characterSpells, selectedWizardSchool, level).map((spell) => spellAsOption(spell, schoolName));
  };
  const selectedOptionIdSet = new Set(Object.values(selectedOptions).filter(Boolean));
  const eligibleOptionsFor = (choice: Choice) => optionsFor(choice).filter((option) => option.requiredOptionIds?.every((id) => selectedOptionIdSet.has(id)) ?? true);
  const optionsFor = (choice: Choice) => {
    if (choice.id === "blood-arcanist-bloodline-1" && selectedSorcererBloodline) return choice.options.filter((option) => (option.familyId ?? option.id) === selectedSorcererBloodline.id && (!selectedBloodlineVariant || option.selectedVariant?.id === selectedBloodlineVariant.id));
    if (choice.id === "sorcerer-bloodline-1" && selectedBloodArcanistBloodline) return choice.options.filter((option) => option.id === (selectedBloodArcanistBloodline.familyId ?? selectedBloodArcanistBloodline.id));
    if (choice.id === "cleric-alignment-1" || choice.id === "faith-singer-alignment-1" || choice.id === "nature-priest-alignment-1") return alignmentsWithinOneStep(choice.options, selectedDeity?.alignment);
    if (choice.id === "cleric-channel-energy-type-1") return channelEnergyChoices(choice.options, selectedAlignment?.alignment, selectedDeity?.alignment);
    if (choice.id === "wizard-familiar-1") return arcaneBondDetailOptions(choice.options, selectedArcaneBond, "wizard-arcane-bond-familiar");
    if (choice.id === "wizard-bonded-object-1") return arcaneBondDetailOptions(choice.options, selectedArcaneBond, "wizard-arcane-bond-object");
    if (isPaladinMercy(choice)) {
      const selectedByOtherMercy = orderedChoices
        .filter((other) => other.id !== choice.id && isPaladinMercy(other))
        .map((other) => selectedOptions[other.id])
        .filter((id): id is string => Boolean(id));
      return choice.options
        .filter((option) => !selectedByOtherMercy.includes(option.id))
        .map((option) => option.choice?.optionSource === "selected-favored-terrains"
          ? { ...option, choice: { ...option.choice, options: favoredTerrainDetailOptions(choice, option) } }
          : option);
    }
    if (isOracleRevelation(choice)) {
      const selectedOptionIds = Object.values(selectedOptions);
      const selectedByOtherRevelation = orderedChoices
        .filter((other) => other.id !== choice.id && isOracleRevelation(other))
        .map((other) => selectedOptions[other.id])
        .filter((id): id is string => Boolean(id));
      return choice.options.filter((option) =>
        (option.mysteryId ? option.mysteryId === selectedOracleMystery?.id : (option.minimumLevel ?? 1) <= choice.level)
        && !selectedByOtherRevelation.includes(option.id)
        && !option.incompatibleOptionIds?.some((id) => selectedOptionIds.includes(id))
      );
    }
    const specialistLevel = specialistSpellLevel(choice);
    if (specialistLevel) return specialistOptions(specialistLevel);
    if (isWizardOpposition(choice)) return oppositionSchoolOptions(choice.options, selectedWizardSchool);
    const domainLevel = domainSpellLevel(choice);
    if (domainLevel) return domainSpellOptions(domainLevel);
    if (choice.id === "druid-domain-1") return selectedDeity ? optionsGrantedBySelection(choice.options, selectedDeity) : choice.options;
    if (choice.id === "sacred-servant-domain-4" || choice.id === "faith-singer-domain-2") return optionsGrantedBySelection(choice.options, selectedDeity);
    if (hasSeparatistDomain && (choice.id === "cleric-domain-1-first" || choice.id === separatistDomainFeatureId)) {
      return separatistDomainOptions(choice.options, selectedDeity, selectedAlignment?.alignment,
        choice.id === separatistDomainFeatureId ? "second" : "first");
    }
    if (!choice.id.startsWith("cleric-domain-")) return choice.options;
    return optionsGrantedBySelection(choice.options, selectedDeity);
  };
  const optionSelectionLimit = (option: Option) => option.selectionLimit ?? (option.repeatable ? Number.POSITIVE_INFINITY : 1);
  const selectedByOtherChoices = (choice: Choice, option: Option) => orderedChoices
    .filter((other) => other.id !== choice.id && other.selected?.id === option.id)
    .length;
  const terrainSelectedByOtherChoice = (choice: Choice, option: Option) => {
    const terrainId = terrainIdForOption(option);
    return Boolean(terrainId && orderedChoices.some((other) => other.id !== choice.id && terrainIdForOption(other.selected) === terrainId));
  };
  const conflictsWithSelectedFamily = (choice: Choice, option: Option) => Boolean(option.exclusiveGroupId && orderedChoices.some((other) =>
    other.id !== choice.id
    && other.selected?.exclusiveGroupId === option.exclusiveGroupId
    && other.selected?.familyId !== option.familyId
  ));
  const terrainIdForOption = (option?: Option) => option?.favoredTerrainId ?? (option?.groupId === "ranger-favored-terrains" ? option.id : undefined);
  const favoredTerrainDetailOptions = (choice: Choice, option: Option) => {
    if (option.choice?.optionSource !== "selected-favored-terrains") return option.choice?.options ?? [];
    const choiceIndex = orderedChoices.findIndex((candidate) => candidate.id === choice.id);
    const terrainNames = new Map<string, string>();
    for (const candidate of orderedChoices.slice(0, choiceIndex + 1)) {
      const selectedCandidate = candidate.id === choice.id ? option : candidate.selected;
      const terrainId = terrainIdForOption(selectedCandidate);
      if (!terrainId) continue;
      const catalogueOption = orderedChoices.flatMap((item) => item.options).find((item) => item.id === terrainId);
      terrainNames.set(terrainId, catalogueOption?.name ?? selectedCandidate?.name.replace(/ favored terrain$/i, "") ?? terrainId);
    }
    return [...terrainNames].map(([id, name]) => ({ id, name })).sort((left, right) => left.name.localeCompare(right.name));
  };
  const favoredTerrainBonuses = calculateFavoredTerrainBonuses(
    orderedChoices.map((choice) => ({ featureId: choice.id, level: choice.level, baseBonus: choice.favoredTerrainBaseBonus, option: choice.selected })),
    selectedOptions,
  );

  useEffect(() => {
    const seenMercies = new Set<string>();
    const seenUniqueDetails = new Set<string>();
    for (const choice of orderedChoices) {
      if (isCompanionRoster(choice)) continue;
      const selectedId = selectedOptions[choice.id];
      if ((isPaladinMercy(choice) || isOracleRevelation(choice)) && selectedId) {
        if (seenMercies.has(selectedId)) {
          onOptionChange(choice.id, "");
          continue;
        }
        seenMercies.add(selectedId);
      }
      const options = eligibleOptionsFor(choice);
      if (choice.id.endsWith("opposition-school-1-first") && selectedWizardSchool?.elementalOppositionSchool && options.length === 1 && selectedId !== options[0].id) {
        onOptionChange(choice.id, options[0].id);
        continue;
      }
      if (choice.id.endsWith("opposition-school-1-second") && selectedWizardSchool?.elementalOppositionSchool && selectedId) {
        onOptionChange(choice.id, "");
        continue;
      }
      if (selectedId && !options.some((option) => option.id === selectedId)) onOptionChange(choice.id, "");
      const selectedOption = options.find((option) => option.id === selectedId);
      if (selectedOption?.choice) {
        const detailKey = `${choice.id}-${selectedOption.choice.key}`;
        const detailValue = selectedOptions[detailKey];
        if (detailValue && !selectedOption.choice.allowCustom && !favoredTerrainDetailOptions(choice, selectedOption).some((option) => option.id === detailValue)) onOptionChange(detailKey, "");
        if (detailValue && selectedOption.choice.uniqueAcrossSelections) {
          const uniqueKey = `${selectedOption.id}:${selectedOption.choice.key}:${detailValue}`;
          if (seenUniqueDetails.has(uniqueKey)) onOptionChange(detailKey, "");
          else seenUniqueDetails.add(uniqueKey);
        }
      }
      if (choice.id === "cleric-channel-energy-type-1" && options.length === 1 && selectedId !== options[0].id) onOptionChange(choice.id, options[0].id);
      if (!selectedId && !preservesSpentDomainSlot(choice) && (domainSpellLevel(choice) || specialistSpellLevel(choice)) && selectedOptions[`${choice.id}-used`]) onOptionChange(`${choice.id}-used`, "");
    }
    const selectedBloodlineSkill = selectedOptions[bloodlineSkillKey];
    if (selectedBloodlineSkill && !bloodlineSkillChoices.includes(selectedBloodlineSkill)) onOptionChange(bloodlineSkillKey, "");
    const selectedVariantId = selectedOptions[bloodlineVariantKey];
    if (selectedBloodArcanistBloodline?.selectedVariant?.id && selectedVariantId !== selectedBloodArcanistBloodline.selectedVariant.id) {
      onOptionChange(bloodlineVariantKey, selectedBloodArcanistBloodline.selectedVariant.id);
    } else if (selectedVariantId && !bloodlineVariants.some((variant) => variant.id === selectedVariantId)) onOptionChange(bloodlineVariantKey, "");
    if (channelUsed > channelProgression.usesPerDay) onOptionChange(channelUsedKey, String(channelProgression.usesPerDay));
  }, [choices, selectedDeity?.id, selectedAlignment?.id, selectedArcaneBond?.id, selectedHuntersBond?.id, selectedNatureBond?.id, selectedWizardSchool?.id, selectedSorcererBloodline?.id, selectedBloodArcanistBloodline?.id, selectedOracleMystery?.id, selectedOptions, classLevel, charismaModifier, onOptionChange]);

  const refreshDomainSlots = () => domainSlotChoices.forEach((choice) => onOptionChange(`${choice.id}-used`, ""));
  const refreshSpecialistSlots = () => specialistSlotChoices.forEach((choice) => onOptionChange(`${choice.id}-used`, ""));

  return <section className="choice-panel"><div><p className="eyebrow">FEATURE CHOICES</p><h2>Configure class features</h2><p>Dependent choices are ordered so each selection unlocks the next legal options.</p></div>{favoredTerrainBonuses.length > 0 && <aside className="favored-terrain-summary" aria-label="Favored terrain bonuses"><strong>Favored terrain bonuses</strong><ul>{favoredTerrainBonuses.map((terrain) => <li key={terrain.id}><span>{terrain.name}</span><b>+{terrain.bonus}</b></li>)}</ul></aside>}{domainSlotChoices.length > 0 && <button type="button" className="domain-slot-refresh" onClick={refreshDomainSlots}>Refresh domain spell slots</button>}{specialistSlotChoices.length > 0 && <button type="button" className="domain-slot-refresh" onClick={refreshSpecialistSlots}>Refresh specialist school slots</button>}{orderedChoices.map((choice) => {
    if (isCompanionRoster(choice)) return <CompanionRoster key={choice.id} choice={choice} selectedOptions={selectedOptions} classLevel={choice.classLevel ?? classLevel} onOptionChange={onOptionChange} />;
    const options = eligibleOptionsFor(choice);
    const domainLevel = domainSpellLevel(choice);
    const specialistLevel = specialistSpellLevel(choice);
    const trackedSpellSlot = Boolean(domainLevel || specialistLevel);
    const wizardOpposition = isWizardOpposition(choice);
    const specialistUniversalist = Boolean(specialistLevel) && selectedWizardSchool?.id === "wizard-school-universalist";
    const wizardUniversalist = wizardOpposition && selectedWizardSchool?.id === "wizard-school-universalist";
    const elementalSecondOpposition = choice.id.endsWith("opposition-school-1-second") && Boolean(selectedWizardSchool?.elementalOppositionSchool);
    const needsWizardSchool = (wizardOpposition || Boolean(specialistLevel)) && !selectedWizardSchool;
    const familiarChoice = choice.id === "wizard-familiar-1";
    const objectChoice = choice.id === "wizard-bonded-object-1";
    const companionChoice = choice.id === "ranger-animal-companion-4";
    const druidCompanionChoice = choice.id === "druid-animal-companion-1";
    const druidDomainChoice = choice.id === "druid-domain-1";
    const druidDomainSlot = choice.id.startsWith("druid-domain-spell-");
    const needsArcaneBond = (familiarChoice || objectChoice) && !selectedArcaneBond;
    const wrongArcaneBond = (familiarChoice && selectedArcaneBond?.id === "wizard-arcane-bond-object") || (objectChoice && selectedArcaneBond?.id === "wizard-arcane-bond-familiar");
    const needsHuntersBond = companionChoice && !selectedHuntersBond;
    const wrongHuntersBond = companionChoice && selectedHuntersBond?.id !== "ranger-hunters-bond-animal";
    const needsNatureBond = (druidCompanionChoice || druidDomainChoice || druidDomainSlot) && !selectedNatureBond;
    const hasDomainNatureBond = selectedNatureBond?.id?.endsWith("nature-bond-domain") ?? false;
    const wrongNatureBond = (druidCompanionChoice && selectedNatureBond?.id !== "druid-nature-bond-animal") || ((druidDomainChoice || druidDomainSlot) && !hasDomainNatureBond);
    const needsDeity = (choice.id === "cleric-alignment-1" || choice.id === "faith-singer-alignment-1" || choice.id === "nature-priest-alignment-1" || choice.id === "sacred-servant-domain-4" || choice.id === "faith-singer-domain-2" || (choice.id === "druid-domain-1" && orderedChoices.some((candidate) => candidate.id === "nature-priest-deity-1")) || (!domainLevel && choice.id.startsWith("cleric-domain-"))) && !selectedDeity;
    const needsAlignment = (choice.id === "cleric-channel-energy-type-1" ||
      (hasSeparatistDomain && (choice.id === "cleric-domain-1-first" || choice.id === separatistDomainFeatureId))) && !selectedAlignment;
    const needsDomains = Boolean(domainLevel) && selectedDomains.length === 0;
    const needsOracleMystery = isOracleRevelation(choice) && !selectedOracleMystery;
    const needsRequiredOption = Boolean(choice.requiredOptionId && !Object.values(selectedOptions).includes(choice.requiredOptionId));
    const unavailableDomainDetails = Boolean(domainLevel) && selectedDomains.length > 0 && options.length === 0;
    const unavailableSpecialistSpells = Boolean(specialistLevel) && Boolean(selectedWizardSchool) && !specialistUniversalist && options.length === 0;
    const selected = options.find((option) => option.id === selectedOptions[choice.id]);
    const changeRule = choiceChangeRules[choice.id];
    const usedKey = `${choice.id}-used`;
    const used = selectedOptions[usedKey] === "used";
    const placeholder = needsRequiredOption ? choice.requiredOptionMessage ?? "Choose the prerequisite option first" : needsArcaneBond ? "Choose an arcane bond first" : wrongArcaneBond ? familiarChoice ? "Familiar bond not selected" : "Bonded object not selected" : needsHuntersBond ? "Choose Hunter's Bond first" : wrongHuntersBond ? "Animal Companion bond not selected" : needsNatureBond ? "Choose Nature Bond first" : wrongNatureBond ? druidCompanionChoice ? "Animal Companion bond not selected" : "Nature Domain bond not selected" : needsWizardSchool ? "Choose an arcane school first" : specialistUniversalist ? "Universalists have no specialist slots" : wizardUniversalist ? "Universalists have no opposition schools" : elementalSecondOpposition ? "Elementalists choose one opposition element" : needsOracleMystery ? "Choose a mystery first" : needsDeity ? "Choose a deity first" : needsAlignment ? "Choose alignment first" : needsDomains ? "Choose domains first" : unavailableDomainDetails ? "Domain spell details unavailable" : unavailableSpecialistSpells ? "No matching specialist spells available" : options.length === 1 && choice.id === "cleric-channel-energy-type-1" ? "Determined by alignment" : "Choose an option";
    const disabled = needsRequiredOption || needsArcaneBond || wrongArcaneBond || needsHuntersBond || wrongHuntersBond || needsNatureBond || wrongNatureBond || needsWizardSchool || specialistUniversalist || wizardUniversalist || elementalSecondOpposition || needsOracleMystery || needsDeity || needsAlignment || needsDomains || unavailableDomainDetails || unavailableSpecialistSpells || (choice.id === "cleric-channel-energy-type-1" && options.length === 1) || Boolean(selected && changeRule?.locked);
    const domainEquivalent = (option: Option) => option.parentDomainId ?? option.id;
    const domainSelection = choice.id.startsWith("cleric-domain-") || choice.id === "druid-domain-1" || choice.id === "sacred-servant-domain-4" || choice.id === "faith-singer-domain-2";
    const detailKey = selected?.choice ? `${choice.id}-${selected.choice.key}` : "";
    const usedDetailValues = selected?.choice?.uniqueAcrossSelections ? orderedChoices.filter((other) => other.id !== choice.id && other.selected?.id === selected.id).map((other) => selectedOptions[`${other.id}-${selected.choice!.key}`]).filter(Boolean) : [];
    return <article className="choice-card" key={choice.id}><label>{choice.name} <small>level {choice.level}</small><select value={selectedOptions[choice.id] ?? ""} onChange={(event) => { if (selected?.choice) onOptionChange(detailKey, ""); onOptionChange(choice.id, event.target.value); if (trackedSpellSlot && !preservesSpentDomainSlot(choice)) onOptionChange(usedKey, ""); }} disabled={disabled}><option value="" disabled={Boolean(selected && changeRule?.preventClear)}>{placeholder}</option>{options.map((option) => <option key={option.id} value={option.id} disabled={!trackedSpellSlot && (terrainSelectedByOtherChoice(choice, option) || (domainSelection ? orderedChoices.some((other) => other.id !== choice.id && other.selected && domainEquivalent(other.selected) === domainEquivalent(option)) : conflictsWithSelectedFamily(choice, option) || selectedByOtherChoices(choice, option) >= optionSelectionLimit(option)))}>{option.name}</option>)}</select></label>{changeRule && <small className="field-help">{changeRule.message}</small>}{selected && <OptionDetails option={selected} archetypeReplacesText={archetypeReplacesText}
      domainPowerContext={choice.id === separatistDomainFeatureId ? separatistDomainPowerContext(choice.classLevel ?? classLevel, abilityModifiers.wisdom ?? 0, charismaModifier) : undefined} />}{selected?.resourceActions?.map((action) => {
      const resource = dailyResources.find((candidate) => candidate.id === action.resourceId);
      const remaining = resource?.maximum === null ? Number.POSITIVE_INFINITY : Math.max(0, (resource?.maximum ?? 0) - (resource?.used ?? 0));
      const maximumCost = Math.max(action.variableCost?.minimum ?? action.cost, Math.min(action.variableCost?.maximum ?? Number.POSITIVE_INFINITY, remaining));
      const cost = action.variableCost ? Math.max(action.variableCost.minimum, Math.min(actionAmounts[action.id] ?? action.variableCost.minimum, maximumCost)) : action.cost;
      const configuredEffects = action.activeEffects ?? (action.activeEffect ? [action.activeEffect] : []);
      const primaryEffect = configuredEffects[0];
      const bonus = action.activeEffect?.bonusAbilityModifier ? Math.max(0, abilityModifiers[action.activeEffect.bonusAbilityModifier] ?? 0) : primaryEffect?.bonus ?? 0;
      const rounds = primaryEffect?.durationAbilityModifier ? Math.max(0, abilityModifiers[primaryEffect.durationAbilityModifier] ?? 0) : primaryEffect?.defaultRounds ?? 1;
      const activate = () => {
        resource?.onUsedChange(resource.used + cost);
        configuredEffects.forEach((effect, index) => {
          const effectRounds = effect.durationAbilityModifier ? Math.max(0, abilityModifiers[effect.durationAbilityModifier] ?? 0) : effect.defaultRounds ?? 1;
          if (effectRounds > 0) onAddEffect?.({ id: `${action.id}-${index}-${Date.now()}-${Math.random()}`, name: effect.name, target: effect.target, bonus: action.activeEffect?.bonusAbilityModifier ? bonus : effect.bonus ?? 0, description: effect.description.replace("{cost}", String(cost)), roundsRemaining: effectRounds, ...(effect.d20Check ? { d20Check: { label: effect.d20Check.label, modifier: effect.d20Check.modifierClassLevel ? classLevel : 0, targetDc: effect.d20Check.targetDcDefault, ...(effect.d20Check.maximumSpellLevelFromCost ? { maximumSpellLevel: cost } : {}) } } : {}) });
        });
        setActionResults((current) => ({ ...current, [action.id]: primaryEffect && rounds > 0 ? `${primaryEffect.name} active for ${rounds} round${rounds === 1 ? "" : "s"}.` : "Ability used." }));
      };
      return <div className="option-resource-action" key={action.id}>{action.variableCost && <label>{action.variableCost.label}<input aria-label={`${action.label} ${action.variableCost.label.toLowerCase()}`} type="number" min={action.variableCost.minimum} max={maximumCost} value={cost} onChange={(event) => setActionAmounts((current) => ({ ...current, [action.id]: Math.max(action.variableCost!.minimum, Math.min(Number(event.target.value) || action.variableCost!.minimum, maximumCost)) }))} /></label>}<button type="button" disabled={!resource || remaining < cost || maximumCost < (action.variableCost?.minimum ?? action.cost) || (primaryEffect?.durationAbilityModifier !== undefined && rounds < 1)} onClick={activate}>{action.label}</button><small>{action.summary ?? `Spend ${cost} ${resource?.unit ?? "resource"}${cost === 1 ? "" : "s"}.`}</small>{actionResults[action.id] && <output aria-label={`${action.label} result`}>{actionResults[action.id]}</output>}</div>;
    })}{selected?.choice && <label>{selected.choice.label}{selected.choice.allowCustom ? <input aria-label={`${choice.name} ${selected.choice.label}`} value={selectedOptions[detailKey] ?? ""} onChange={(event) => onOptionChange(detailKey, event.target.value)} /> : <select aria-label={`${choice.name} ${selected.choice.label}`} value={selectedOptions[detailKey] ?? ""} onChange={(event) => onOptionChange(detailKey, event.target.value)}><option value="">Choose {selected.choice.label.toLowerCase()}</option>{(selected.choice.options ?? []).map((option) => <option key={option.id} value={option.id} disabled={usedDetailValues.includes(option.id)}>{option.name}</option>)}</select>}</label>}{choice.id === "sorcerer-bloodline-1" && selected?.classSkillChoices && selected.classSkillChoices.length > 0 && <label>Bloodline class skill<select aria-label="Bloodline class skill choice" value={selectedOptions[bloodlineSkillKey] ?? ""} onChange={(event) => onOptionChange(bloodlineSkillKey, event.target.value)}><option value="">Choose a Knowledge skill</option>{selected.classSkillChoices.map((skill) => <option key={skill} value={skill}>{skill}</option>)}</select></label>}{choice.id === "sorcerer-bloodline-1" && selected?.variants && selected.variants.length > 0 && <label>{isElementalBloodline ? "Element" : "Dragon type"}<select aria-label="Bloodline variant choice" value={selectedOptions[bloodlineVariantKey] ?? ""} onChange={(event) => onOptionChange(bloodlineVariantKey, event.target.value)}><option value="">{isElementalBloodline ? "Choose an element" : "Choose a dragon type"}</option>{selected.variants.map((variant) => <option key={variant.id} value={variant.id}>{variant.name}</option>)}</select></label>}{choice.id === "sorcerer-bloodline-1" && selectedBloodlineVariant && <p aria-label="Selected bloodline variant"><strong>{selectedBloodlineVariant.name}:</strong> {selectedBloodlineVariant.energyType}{variantDetail(selectedBloodlineVariant) && ` \u00b7 ${variantDetail(selectedBloodlineVariant)}`}</p>}{choice.id === "cleric-channel-energy-type-1" && selected && <ChannelEnergyTracker level={choice.classLevel ?? classLevel} charismaModifier={charismaModifier} used={channelUsed} onUsedChange={(next) => onOptionChange(channelUsedKey, String(next))} />}{trackedSpellSlot && selected && <div className="domain-slot-use"><output aria-label={`${choice.name} status`}>{used ? "Used" : "Available"}</output><button type="button" aria-label={`Cast ${selected.name} from ${choice.name}`} disabled={used} onClick={() => onOptionChange(usedKey, "used")}>{used ? "Used" : "Cast prepared spell"}</button></div>}</article>;
  })}</section>;
}
