import { isResistEnergy, ResistEnergyCast, resistEnergySelfEffect } from "./resist-energy-cast";
import { ArcanistConsumeSpells, type ConsumeSpellsResource } from "./arcanist-consume-spells";
import { hasteSelfCastEffect } from "./haste-effect";
import { useEffect, useMemo, useState } from "react";
import {
  preparedSpellSlotUsage,
  spellPreparationCost,
} from "../../../packages/engine/src/wizard-opposition-preparation.js";
import {
  extendedSpellDuration,
  isPersonalRangeSpell,
  rollDice,
  spellHasDescriptor,
  spellHasSchool,
} from "../../../packages/engine/src/index.js";
import { spellSavingThrowDcText } from "./spell-saving-throw-dc";
import type { AbilityName, ActiveEffect, CharacterSpell, EnergyType, SpellModifierSummary } from "../../../packages/types/src/index.js";
import type { PreparedSpellAutomation } from "./archetype-spell-automation";
import { SpellDetails } from "./spell-details";
import { VisionaryDivination, type VisionaryDivinationCast } from "./visionary-divination";
import { useGrappleCasting, type GrappleCastingRules } from "./grapple-casting";
import { useRitualSpellFailure } from "./ritual-hex";
import { useDeafenedSpellFailure } from "./deafened-spell-failure";
import type { ConduitSpellcasting } from "./witch-conduit-surge";
import type { FrozenCaressCasting } from "./witch-winter-hexes";
import type { JinxCasting } from "./witch-jinx-eating";

import type { TouchSpellCasting } from "./spirit-animal-casting";
import { augmentDimensionalSpell, type DimensionalAugmentationResource } from "./dimensional-augmentation";
import type { DimensionalTravel } from "./dimensional-waypoints";

import type { CrashingWavesCasting } from "./waves-crashing";
import type { SpellCastingEnhancement } from "./spell-casting-enhancement";
import { trackedRaptureTarget, type RaptureCasting } from "./witch-rapture";
import type { ReckoningCasting } from "./witch-reckoning";

type Spell = CharacterSpell;
type CastSource = "quick" | "catalogue";
type Slot = { level: number; base: number; bonus: number; count: number };
type PreparedLimit = { level: number; count: number };
type SpellTraitBonuses = Record<
  string,
  { casterLevel: number; metamagicLevelAdjustment: number }
>;
type SpellArchetypeBonuses = Record<string, SpellModifierSummary>;
type OnDemandSpellCost = {
  resourceId?: string;
  cost: number;
  label: string;
  consumesSpellSlot?: boolean;
  saveDcBonus?: number;
  concentrationBonus?: number;
  signatureSpellTechniques?: boolean;
  summonTracker?: { name: string; description: string; rounds: number; replaceExisting?: boolean; untilDismissed: boolean };
};

const levelLabel = (level: number) =>
  level === 0
    ? "Cantrips"
    : `${level}${level === 1 ? "st" : level === 2 ? "nd" : level === 3 ? "rd" : "th"}-level`;

const signatureEffectName = (spell: Spell) => `Signature spell: ${spell.name}`;
const spellAreaText = (spell: Spell) => (spell.area ?? "").toLowerCase();
const isLineSpell = (spell: Spell) => /\bline\b/.test(spellAreaText(spell));
const isConeSpell = (spell: Spell) => /\bcone\b/.test(spellAreaText(spell));
const isBurstOrSpreadSpell = (spell: Spell) => /\b(?:burst|spread)\b/.test(spellAreaText(spell));
const spellAreaDimension = (spell: Spell) => {
  const areaFeet = Number(spell.area?.match(/(\d+)\s*-?\s*ft/i)?.[1] ?? 0);
  const rangeFeet = Number(spell.range?.match(/(\d+)\s*-?\s*ft/i)?.[1] ?? 0);
  return Math.max(5, areaFeet || rangeFeet || 5);
};
const signatureDurationRounds = (spell: Spell, casterLevel: number) => {
  const duration = spell.duration?.toLowerCase().trim() ?? "";
  if (!duration || /instantaneous/.test(duration)) return 0;
  const amount = Number(duration.match(/(\d+)/)?.[1] ?? 1);
  if (/rounds?\/level/.test(duration)) return Math.min(999, amount * Math.max(1, casterLevel));
  if (/minutes?\/level/.test(duration)) return Math.min(999, amount * 10 * Math.max(1, casterLevel));
  if (/hours?\/level/.test(duration)) return 999;
  if (/\brounds?\b/.test(duration)) return Math.min(999, amount);
  if (/\bminutes?\b/.test(duration)) return Math.min(999, amount * 10);
  return 999;
};

export function Spellbook({
  spells,
  sourceBook,
  spellTraitBonuses = {},
  spellArchetypeBonuses = {},
  classId,
  className,
  casterLevel,
  castingAbilityName,
  slots,
  preparedLimits,
  spellDcs,
  maximumSpellLevel,
  preparedSpellIds,
  onPreparedSpellIdsChange,
  slotUses,
  onSlotUsesChange,
  reservoir,
  onReservoirChange,
  consumeSpells,
  onRefreshDay,
  oppositionSchoolIds = [],
  oppositionSpellIds = [],
  restrictedBonus = null,
  onDemandSpellCosts = {},
  requiredPreparedSchool,
  spellAutomation,
  criticalStrikeResource,
  bondedObjectCastResource,
  preparationBlockReason,
  refreshDayBlocked = false,
  ritualSpellFailure = false,
  deafened = false,
  abilityModifiers = {},
  spellMastery,
  activeEffects = [],
  onAddEffect,
  onRemoveEffectByName,
  arcaneSpellFailureChance = 0,
  silentCasting = false,
  grappleCasting,
  unconsciousFromNonlethal = false,
  spellCastRestriction,
  touchSpellCasting,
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
}: {
  spells: Spell[];
  sourceBook?: {
    label: string;
    catalogue: Spell[];
    knownSpellIds: string[];
    automaticSpellIds: string[];
    capacity: number;
    bonusCapacity?: number;
    favoredChoices?: {
      slots: Array<{ key: string; spellId: string }>;
      spells: Spell[];
      onChange: (key: string, spellId: string) => void;
    };
    readOnly?: boolean;
    learnedCantripIds?: readonly string[];
    onChange: (ids: string[]) => void;
  };
  spellTraitBonuses?: SpellTraitBonuses;
  spellArchetypeBonuses?: SpellArchetypeBonuses;
  classId: string;
  className: string;
  casterLevel?: number;
  castingAbilityName: string;
  slots: Slot[];
  preparedLimits: PreparedLimit[];
  spellDcs: Record<number, number>;
  maximumSpellLevel: number;
  preparedSpellIds: string[];
  onPreparedSpellIdsChange: (spellIds: string[]) => void;
  slotUses: Record<number, number>;
  onSlotUsesChange: (uses: Record<number, number>) => void;
  reservoir: { current: number; maximum: number; dailyRefresh: number; potentMagic?: boolean } | null;
  onReservoirChange: (value: number) => void;
  consumeSpells?: ConsumeSpellsResource;
  onRefreshDay: () => void;
  oppositionSchoolIds?: string[];
  oppositionSpellIds?: string[];
  restrictedBonus?: { eligibleSpellIds: string[]; countPerLevel: number; label: string } | null;
  onDemandSpellCosts?: Record<string, OnDemandSpellCost>;
  requiredPreparedSchool?: string;
  spellAutomation?: PreparedSpellAutomation;
  criticalStrikeResource?: { maximum: number | null; used: number; onUsedChange: (used: number) => void };
  bondedObjectCastResource?: {
    label: string;
    maximum: number | null;
    used: number;
    onUsedChange: (used: number) => void;
    objectName?: string;
    accepts?: (spell: Spell, level: number) => boolean;
    itemSpells?: { spell: Spell; level: number }[];
    unmodified?: boolean;
  };
  preparationBlockReason?: string;
  refreshDayBlocked?: boolean;
  ritualSpellFailure?: boolean;
  deafened?: boolean;
  abilityModifiers?: Partial<Record<AbilityName, number>>;
  spellMastery?: { limit: number; selectedIds: string[]; catalogue: Spell[]; onChange: (spellIds: string[]) => void };
  activeEffects?: ActiveEffect[];
  onAddEffect?: (effect: ActiveEffect) => void;
  onRemoveEffectByName?: (name: string) => void;
  arcaneSpellFailureChance?: number;
  silentCasting?: boolean;
  grappleCasting?: GrappleCastingRules;
  unconsciousFromNonlethal?: boolean;
  spellCastRestriction?: (spell: Spell) => string | undefined;
  touchSpellCasting?: TouchSpellCasting;
  conduitSurge?: ConduitSpellcasting;
  dimensionalAugmentation?: DimensionalAugmentationResource;
  onDimensionalTravel?: DimensionalTravel;
  crashingWaves?: CrashingWavesCasting;
  castingEnhancement?: SpellCastingEnhancement;
  rapture?: RaptureCasting;
  reckoning?: ReckoningCasting;
  familiarDivination?: boolean;
  onDivinationCast?: (spell: Spell, level: number) => void;
  frozenCaress?: FrozenCaressCasting;
  jinxCasting?: JinxCasting;
}) {
  const [castBoost, setCastBoost] = useState<{ spellId: string; source: CastSource }>();
  const [query, setQuery] = useState("");
  const [divinationCast, setDivinationCast] = useState<VisionaryDivinationCast>();
  const [sourceQuery, setSourceQuery] = useState("");
  const [sourceLevel, setSourceLevel] = useState("all");
  const [visibleLimit, setVisibleLimit] = useState(250);
  const [levelFilter, setLevelFilter] = useState(String(maximumSpellLevel));
  const [shareTarget, setShareTarget] = useState("");
  const [shareResult, setShareResult] = useState("");
  const [fastHealingSlotLevel, setFastHealingSlotLevel] = useState(0);
  const [fastHealingResult, setFastHealingResult] = useState("");
  const [descriptorBoostResult, setDescriptorBoostResult] = useState("");
  const [masteryQuery, setMasteryQuery] = useState("");
  const [spellstrikeResult, setSpellstrikeResult] = useState("");
  const [bondedObjectCastResult, setBondedObjectCastResult] = useState("");
  const [signatureTechniqueResults, setSignatureTechniqueResults] = useState<Record<string, string>>({});
  const [armamentEnhancementBonuses, setArmamentEnhancementBonuses] = useState<Record<string, number>>({});
  const [armamentPropertyIds, setArmamentPropertyIds] = useState<Record<string, string[]>>({});
  const [spellwarpModes, setSpellwarpModes] = useState<Record<string, "reduce" | "line">>({});
  const [spellwarpSizes, setSpellwarpSizes] = useState<Record<string, number>>({});
  const [arcaneSpellFailureResult, setArcaneSpellFailureResult] = useState("");
  const grapple = useGrappleCasting(grappleCasting);
  const ritualFailure = useRitualSpellFailure(ritualSpellFailure);
  const deafenedFailure = useDeafenedSpellFailure(deafened && !silentCasting && !["alchemist", "investigator"].includes(classId));
  const [augmentNextSpell, setAugmentNextSpell] = useState(false);
  const [augmentationResult, setAugmentationResult] = useState("");
  const [sendDivination, setSendDivination] = useState(false);
  const [familiarDivinationResult, setFamiliarDivinationResult] = useState("");
  const augmentationMaximum = dimensionalAugmentation?.maximum ?? 0;
  const augmentationRemaining = Math.max(0, augmentationMaximum - (dimensionalAugmentation?.used ?? 0));
  const augmentationReady = augmentNextSpell && augmentationRemaining > 0;
  const canAttemptCast = (spell: Spell, unmodified = false) => {
    const cast = augmentationReady && !unmodified ? augmentDimensionalSpell(spell, spell.levelByClass[classId] ?? 0) : spell;
    return !unconsciousFromNonlethal && grapple.canAttempt(cast) && !spellCastRestriction?.(cast);
  };
  useEffect(
    () => setLevelFilter(String(maximumSpellLevel)),
    [maximumSpellLevel],
  );

  const preparedUsage = useMemo(
    () =>
      preparedSpellSlotUsage(
        preparedSpellIds,
        spells,
        classId,
        oppositionSchoolIds,
        oppositionSpellIds,
      ),
    [
      classId,
      oppositionSchoolIds,
      oppositionSpellIds,
      preparedSpellIds,
      spells,
    ],
  );
  const preparedSelections = useMemo(() => {
    const counts = new Map<string, number>();
    for (const id of preparedSpellIds)
      counts.set(id, (counts.get(id) ?? 0) + 1);
    return [...counts.entries()]
      .flatMap(([id, count]) => {
        const spell = spells.find((item) => item.id === id);
        return spell
          ? [{ spell, count, level: spell.levelByClass[classId] }]
          : [];
      })
      .sort(
        (left, right) =>
          left.level - right.level ||
          left.spell.name.localeCompare(right.spell.name),
      );
  }, [classId, preparedSpellIds, spells]);
  const preparedCount = (level: number) => preparedUsage[level] ?? 0;
  const restrictedEligibleIds = useMemo(
    () => new Set(restrictedBonus?.eligibleSpellIds ?? []),
    [restrictedBonus],
  );
  const restrictedIneligibleUsage = useMemo(
    () => preparedSpellIds.reduce<Record<number, number>>((usage, id) => {
      if (restrictedEligibleIds.has(id)) return usage;
      const spell = spells.find((candidate) => candidate.id === id);
      const level = spell?.levelByClass[classId];
      if (!spell || !Number.isInteger(level)) return usage;
      usage[level as number] = (usage[level as number] ?? 0) + spellPreparationCost(spell, oppositionSchoolIds, oppositionSpellIds);
      return usage;
    }, {}),
    [classId, oppositionSchoolIds, oppositionSpellIds, preparedSpellIds, restrictedEligibleIds, spells],
  );
  const limitFor = (level: number) =>
    (preparedLimits.find((entry) => entry.level === level)?.count ?? 0) + (level > 0 ? restrictedBonus?.countPerLevel ?? 0 : 0);
  const remainingSlots = (level: number) => {
    const slot = slots.find((entry) => entry.level === level);
    return slot ? slot.count - (slotUses[level] ?? 0) : Infinity;
  };
  const deathReleaseEffect = activeEffects.find((effect) => effect.deathRelease);
  const deathReleaseActive = Boolean(deathReleaseEffect);
  const deathReleaseBlocks = (spell: Spell) => {
    const rulesText = [spell.range, spell.effect, spell.summary, spell.description].filter(Boolean).join(" ");
    return spell.range?.trim().toLowerCase() === "touch" || /\b(?:melee|ranged) touch attack\b/i.test(rulesText);
  };
  const deathReleaseCost = (level: number) => 1 + level;
  const canCastWithDeathRelease = (spell: Spell, level: number) => !deathReleaseActive || Boolean(reservoir && !deathReleaseBlocks(spell) && reservoir.current >= deathReleaseCost(level));
  const spendDeathRelease = (spell: Spell, level: number) => {
    if (!deathReleaseActive) return true;
    if (!reservoir || deathReleaseBlocks(spell) || reservoir.current < deathReleaseCost(level)) return false;
    const remaining = reservoir.current - deathReleaseCost(level);
    onReservoirChange(remaining);
    onRemoveEffectByName?.(deathReleaseEffect!.name);
    if (remaining > 0 && onAddEffect) onAddEffect({
      ...deathReleaseEffect!,
      id: `death-release-${Date.now()}-${Math.random()}`,
      roundsRemaining: 2,
      description: `${spell.name} cast from the corpse for ${deathReleaseCost(level)} reservoir points. Cast again next round or the spirit disappears.`,
    });
    return true;
  };
  const fastHealingRules = spellAutomation?.fastHealingAura;
  const eligibleFastHealingSlots = fastHealingRules
    ? slots.filter((slot) => slot.level >= fastHealingRules.minimumSpellLevel && slot.count > 0)
    : [];
  const selectedFastHealingSlotLevel = eligibleFastHealingSlots.some(
    (slot) => slot.level === fastHealingSlotLevel,
  )
    ? fastHealingSlotLevel
    : (eligibleFastHealingSlots[0]?.level ?? 0);
  const fastHealingValue = fastHealingRules && selectedFastHealingSlotLevel
    ? Math.max(1, Math.floor(selectedFastHealingSlotLevel / fastHealingRules.healingDivisor))
    : 0;
  const fastHealingRounds = fastHealingRules
    ? Math.max(
        fastHealingRules.minimumRounds,
        abilityModifiers[fastHealingRules.durationAbility] ?? 0,
      )
    : 0;
  const canUseFastHealing = Boolean(
    fastHealingRules &&
      reservoir &&
      onAddEffect &&
      selectedFastHealingSlotLevel &&
      reservoir.current >= fastHealingRules.reservoirCost &&
      remainingSlots(selectedFastHealingSlotLevel) > 0,
  );
  const descriptorBoostRules = spellAutomation?.descriptorReservoirBoost;
  const qualifyingDescriptor = (spell: Spell) => descriptorBoostRules?.descriptors.find(
    (descriptor) => spellHasDescriptor(spell, descriptor),
  );
  const canUseDescriptorBoost = (spell: Spell, level: number) => canAttemptCast(spell) && Boolean(
    descriptorBoostRules &&
      qualifyingDescriptor(spell) &&
      reservoir &&
      reservoir.current >= descriptorBoostRules.reservoirCost &&
      (level === 0 || remainingSlots(level) > 0),
  );
  const shareRules = spellAutomation?.sharePersonalRange;
  const shareEligible = (spell: Spell) =>
    Boolean(shareRules && spellHasSchool(spell, shareRules.school) && isPersonalRangeSpell(spell));
  const derivedDuration = (spell: Spell) =>
    spellAutomation?.automaticExtendDuration && spellHasSchool(spell, spellAutomation.automaticExtendDuration.school)
      ? extendedSpellDuration(spell.duration)
      : null;
  const useSpellSlot = (level: number) => {
    if (level > 0)
      onSlotUsesChange({
        ...slotUses,
        [level]: (slotUses[level] ?? 0) + 1,
      });
  };
  const usePreparedSpellSlot = (spell: Spell, level: number) => {
    const jinx = jinxCasting?.consume(spell, level);
    if (!jinx?.preserveSlot) useSpellSlot(level);
    return jinx?.bonus ?? 0;
  };
  const castSaveDc = (spell: Spell, level: number) => (spellDcs[level] ?? 10) + (spellArchetypeBonuses[spell.id]?.saveDc ?? 0)
    + (onDemandSpellCosts[spell.id]?.saveDcBonus ?? 0) + (castingEnhancement?.saveDcBonus?.(spell) ?? 0);
  const resolveSpellCasting = (spell: Spell, level: number, extraCasterLevel = 0, unmodified = false,
    raptureTarget?: Parameters<RaptureCasting["record"]>[2]) => {
    deafenedFailure.clear();
    const augmented = dimensionalAugmentation && augmentationReady && !unmodified;
    if (augmented) {
      spell = augmentDimensionalSpell(spell, level);
      dimensionalAugmentation.onUsedChange(dimensionalAugmentation.used + 1);
      setAugmentNextSpell(false);
    }
    const infused = !unmodified && frozenCaress?.appliesTo(spell);
    const routed = !unmodified && familiarDivination && sendDivination && spellHasSchool(spell, "divination");
    if (routed) setSendDivination(false);
    const finish = (succeeds: boolean) => {
      if (augmented) setAugmentationResult(`${spell.name} ${succeeds ? "cast" : "lost"} at caster level ${effectiveCasterLevel(spell, extraCasterLevel)}. Casting time: ${spell.castingTime}.`);
      if (infused) frozenCaress?.resolve(spell, (spellDcs[level] ?? 10) + (spellArchetypeBonuses[spell.id]?.saveDc ?? 0), succeeds);
      if (routed) setFamiliarDivinationResult(succeeds
        ? `${spell.name} originates at your familiar’s location for range and area. You receive its results.`
        : `${spell.name} was lost before your familiar could serve as its origin.`);
      if (succeeds) {
        const resolvedCasterLevel = unmodified ? casterLevel ?? 0 : effectiveCasterLevel(spell, extraCasterLevel);
        onDimensionalTravel?.(spell, resolvedCasterLevel);
        if (!unmodified) crashingWaves?.onCast(spell, resolvedCasterLevel);
        rapture?.record(spell, resolvedCasterLevel, raptureTarget, unmodified ? undefined : derivedDuration(spell));
        reckoning?.record(spell);
        if (onDivinationCast && spellHasSchool(spell, "divination")) onDivinationCast(spell, level);
      }
      if (!unmodified) castingEnhancement?.onCast(spell, succeeds, castSaveDc(spell, level));
      return succeeds;
    };
    const traitBonus = unmodified ? 0 : spellTraitBonuses[spell.baseSpellId ?? spell.id]?.casterLevel ?? 0;
    const archetypeBonus = unmodified ? undefined : spellArchetypeBonuses[spell.id];
    const concentrationBonus = onDemandSpellCosts[spell.id]?.concentrationBonus ?? 0;
    if (!unmodified) conduitSurge?.cast(spell, level, effectiveCasterLevel(spell, extraCasterLevel));
    if (!grapple.resolve(spell, level, traitBonus + (archetypeBonus?.casterLevel ?? 0) + (archetypeBonus?.concentration ?? 0) + concentrationBonus + extraCasterLevel + Number(Boolean(augmented)) + (unmodified ? 0 : (conduitSurge?.casterLevelBonus ?? 0) + (crashingWaves?.bonus(spell) ?? 0)))) {
      setArcaneSpellFailureResult("");
      return finish(false);
    }
    if (!ritualFailure.resolve(spell.name) || !deafenedFailure.resolve(spell)) {
      setArcaneSpellFailureResult("");
      return finish(false);
    }
    if (arcaneSpellFailureChance <= 0 || !spell.components?.some((component) => component.split("/").includes("S"))) {
      setArcaneSpellFailureResult("");
      touchSpellCasting?.clearCharge();
      return finish(true);
    }
    const roll = Math.floor(Math.random() * 100) + 1;
    const succeeds = roll > arcaneSpellFailureChance;
    setArcaneSpellFailureResult(`${spell.name}: rolled ${roll} against ${arcaneSpellFailureChance}% arcane spell failure — ${succeeds ? "spell cast" : "spell lost"}.`);
    if (succeeds) touchSpellCasting?.clearCharge();
    return finish(succeeds);
  };
  const shareSpell = (spell: Spell, level: number) => {
    if (!shareRules || !reservoir || !shareTarget.trim() || !canAttemptCast(spell)) return;
    onReservoirChange(reservoir.current - shareRules.reservoirCost);
    const jinxBonus = usePreparedSpellSlot(spell, level);
    if (!resolveSpellCasting(spell, level, jinxBonus, false, "others")) return;
    setShareResult(
      `Shared ${spell.name} with ${shareTarget.trim()} ${shareRules.range === "touch" ? "by touch" : `within ${shareRules.range}`}.`,
    );
  };
  // Extract delivery (including the Infusion discovery) is not a spell cast.
  const canTrackResistEnergy = (spell: Spell) => onAddEffect && classId !== "alchemist" && classId !== "investigator" && isResistEnergy(spell);
  const effectiveCasterLevel = (spell: Spell, extraCasterLevel = 0) =>
    (casterLevel ?? 0) + (spellTraitBonuses[spell.baseSpellId ?? spell.id]?.casterLevel ?? 0) + (spellArchetypeBonuses[spell.id]?.casterLevel ?? 0) + extraCasterLevel + Number(augmentationReady) + (conduitSurge?.casterLevelBonus ?? 0) + (crashingWaves?.bonus(spell) ?? 0);
  const recordImprovedDivination = (spell: Spell, extraCasterLevel: number) => {
    const kind = spell.baseSpellId ?? spell.id;
    if (!spellAutomation?.improvedDivination || (kind !== "augury" && kind !== "divination" && kind !== "scrying")) return;
    setDivinationCast((current) => ({ kind, casterLevel: effectiveCasterLevel(spell, extraCasterLevel), sequence: (current?.sequence ?? 0) + 1 }));
  };
  const selfHasteEffect = (spell: Spell, extraCasterLevel = 0) =>
    onAddEffect && hasteSelfCastEffect(spell, effectiveCasterLevel(spell, extraCasterLevel));
  const addResistEnergyEffect = (spell: Spell, energy: EnergyType, extraCasterLevel: number) => {
    const effect = resistEnergySelfEffect(energy, effectiveCasterLevel(spell, extraCasterLevel), Boolean(derivedDuration(spell)));
    if (effect) onAddEffect?.(rapture?.extend(effect) ?? effect);
  };
  const deathReleaseBlockReason = (spell: Spell, level: number) => !deathReleaseActive ? undefined
    : deathReleaseBlocks(spell) ? "Death's Release cannot deliver touch or ranged-touch spells."
    : reservoir && reservoir.current < deathReleaseCost(level) ? `Death's Release requires ${deathReleaseCost(level)} reservoir points.` : undefined;
  const supportsCasterLevelBoost = (spell: Spell) => (spell.id === "haste" || canTrackResistEnergy(spell))
    && reservoir && !deathReleaseActive
    && !activeEffects.some(({ name, target }) => name === "Eldritch Surge spell" && target === "casterLevel");
  const reservoirCasterLevelBonus = reservoir?.potentMagic ? 2 : 1;
  const boostSelected = (spell: Spell, source: CastSource) => castBoost?.spellId === spell.id && castBoost.source === source;
  const selectedCasterLevelBoost = (spell: Spell, source: CastSource, canCast: boolean) =>
    canCast && boostSelected(spell, source) && supportsCasterLevelBoost(spell) && reservoir && reservoir.current >= 1
      ? reservoirCasterLevelBonus : 0;
  const casterLevelBoostChoice = (spell: Spell, source: CastSource, canCast: boolean) => supportsCasterLevelBoost(spell) && (
    <label className="spell-reservoir-boost">
      <input type="checkbox" aria-label={`Boost ${source === "quick" ? "quick " : ""}${spell.name} caster level`}
        checked={selectedCasterLevelBoost(spell, source, canCast) > 0} disabled={!canCast || !reservoir || reservoir.current < 1}
        onChange={(event) => setCastBoost(event.target.checked ? { spellId: spell.id, source } : undefined)} />
      +{reservoirCasterLevelBonus} caster level (1 reservoir point)
    </label>
  );
  const spendCasterLevelBoost = (spell: Spell, source: CastSource, eligible: boolean) => {
    const bonus = selectedCasterLevelBoost(spell, source, eligible);
    if (castBoost) setCastBoost(undefined);
    if (bonus && reservoir) onReservoirChange(reservoir.current - 1);
    return bonus;
  };
  const castPreparedSpell = (spell: Spell, level: number, includeSelf = false, selfEnergy?: EnergyType) => {
    if (!canAttemptCast(spell) || !spendDeathRelease(spell, level)) return;
    const extraCasterLevel = spendCasterLevelBoost(spell, "quick", true) + usePreparedSpellSlot(spell, level);
    if (!resolveSpellCasting(spell, level, extraCasterLevel, false, trackedRaptureTarget(spell, includeSelf || Boolean(selfEnergy)))) return;
    recordImprovedDivination(spell, extraCasterLevel);
    const effect = includeSelf && selfHasteEffect(spell, extraCasterLevel);
    if (effect) onAddEffect?.(rapture?.extend(effect) ?? effect);
    if (selfEnergy) addResistEnergyEffect(spell, selfEnergy, extraCasterLevel);
  };
  const touchSpellCastButtons = (spell: Spell, level: number, canCast: boolean) => touchSpellCasting?.deliveries.map((delivery) => {
    const bonus = delivery.casterLevelBonus(spell);
    if (bonus === undefined) return null;
    return <button key={delivery.label} type="button" aria-label={delivery.accessibleLabel(spell)} disabled={!canCast}
      onClick={() => {
        if (!canCast || !spendDeathRelease(spell, level)) return;
        const extraCasterLevel = bonus + usePreparedSpellSlot(spell, level);
        if (!resolveSpellCasting(spell, level, extraCasterLevel)) return;
        delivery.holdCharge(spell, effectiveCasterLevel(spell, extraCasterLevel),
          (spellDcs[level] ?? 10) + (spellArchetypeBonuses[spell.id]?.saveDc ?? 0) + (castingEnhancement?.saveDcBonus?.(spell) ?? 0));
      }}>{delivery.label}</button>;
  });
  const spellstrikeEligible = (spell: Spell) => Boolean(
    spellAutomation?.spellstrike && (
      spell.range?.toLowerCase() === "touch" ||
      (spellAutomation.spellstrike.closeRange && /\bray\b/i.test([spell.name, spell.summary, spell.effect].filter(Boolean).join(" ")))
    ),
  );
  const useSpellstrike = (spell: Spell, level: number) => {
    if (!spellstrikeEligible(spell) || !canAttemptCast(spell) || (level > 0 && remainingSlots(level) <= 0)) return;
    const jinxBonus = usePreparedSpellSlot(spell, level);
    if (!resolveSpellCasting(spell, level, jinxBonus)) return;
    const closeRange = spell.range?.toLowerCase() !== "touch";
    const description = closeRange
      ? `${spell.name} is converted from a ray to a single melee touch effect and delivered with the bonded weapon; additional rays are lost.`
      : `${spell.name} is delivered through the bonded weapon as a free melee attack at your highest base attack bonus.`;
    onAddEffect?.({ id: `spellstrike-${Date.now()}-${Math.random()}`, name: `${spellAutomation!.spellstrike!.label}: ${spell.name}`, target: "self", bonus: 0, description, roundsRemaining: 1 });
    setSpellstrikeResult(description);
  };
  const criticalStrikeEligible = (spell: Spell) => Boolean(spellAutomation?.criticalStrike && spell.range?.toLowerCase() === "touch");
  const useCriticalStrike = (spell: Spell, level: number) => {
    if (!criticalStrikeEligible(spell) || !canAttemptCast(spell) || !criticalStrikeResource || (criticalStrikeResource.maximum !== null && criticalStrikeResource.used >= criticalStrikeResource.maximum) || (level > 0 && remainingSlots(level) <= 0)) return;
    const jinxBonus = usePreparedSpellSlot(spell, level);
    criticalStrikeResource.onUsedChange(criticalStrikeResource.used + 1);
    if (!resolveSpellCasting(spell, level, jinxBonus)) return;
    const description = `${spell.name} is cast as a swift action after a melee critical hit and delivered against that target with a free touch attack.`;
    onAddEffect?.({ id: `critical-strike-${Date.now()}-${Math.random()}`, name: `${spellAutomation!.criticalStrike!.label}: ${spell.name}`, target: "self", bonus: 0, description, roundsRemaining: 1 });
    setSpellstrikeResult(description);
  };
  const bondedObjectCastEligible = (spell: Spell, level: number) =>
    Boolean(bondedObjectCastResource && (bondedObjectCastResource.accepts?.(spell, level) ?? true));
  const noBondedSpellAugmentation = Boolean(bondedObjectCastResource?.unmodified || bondedObjectCastResource?.itemSpells);
  const useBondedObjectCast = (spell: Spell, level: number) => {
    if (!canAttemptCast(spell, noBondedSpellAugmentation) || !bondedObjectCastResource || !bondedObjectCastEligible(spell, level)
      || (bondedObjectCastResource.maximum !== null && bondedObjectCastResource.used >= bondedObjectCastResource.maximum)) return;
    setBondedObjectCastResult("");
    bondedObjectCastResource.onUsedChange(bondedObjectCastResource.used + 1);
    if (!resolveSpellCasting(spell, level, 0, noBondedSpellAugmentation)) return;
    setBondedObjectCastResult(`Cast ${spell.name} from the ${bondedObjectCastResource.objectName ?? "bonded blade"} without preparing it or consuming a spell slot.`);
  };
  const useFastHealing = () => {
    if (
      !fastHealingRules ||
      !reservoir ||
      !onAddEffect ||
      !selectedFastHealingSlotLevel ||
      reservoir.current < fastHealingRules.reservoirCost ||
      remainingSlots(selectedFastHealingSlotLevel) <= 0
    ) return;
    onReservoirChange(reservoir.current - fastHealingRules.reservoirCost);
    useSpellSlot(selectedFastHealingSlotLevel);
    const description = `Allies within ${fastHealingRules.range} gain fast healing ${fastHealingValue}`;
    onAddEffect({
      id: `fast-healing-${Date.now()}-${Math.random()}`,
      name: fastHealingRules.label,
      target: "allies",
      bonus: fastHealingValue,
      fastHealing: fastHealingValue,
      description,
      roundsRemaining: fastHealingRounds,
    });
    setFastHealingResult(`${description} for ${fastHealingRounds} round${fastHealingRounds === 1 ? "" : "s"}.`);
  };
  const useDescriptorBoost = (spell: Spell, level: number, mode: "casterLevel" | "saveDc") => {
    if (!descriptorBoostRules || !reservoir || !canUseDescriptorBoost(spell, level)) return;
    const descriptor = qualifyingDescriptor(spell);
    if (!descriptor) return;
    onReservoirChange(reservoir.current - descriptorBoostRules.reservoirCost);
    const jinxBonus = usePreparedSpellSlot(spell, level);
    if (!resolveSpellCasting(spell, level, jinxBonus + (mode === "casterLevel" ? descriptorBoostRules.casterLevelBonus : 0))) return;
    const bonus = mode === "casterLevel"
      ? descriptorBoostRules.casterLevelBonus
      : descriptorBoostRules.saveDcBonus;
    const statistic = mode === "casterLevel" ? "caster level" : "save DC";
    setDescriptorBoostResult(`Cast ${spell.name} with ${descriptorBoostRules.label}: +${bonus} ${statistic} (${descriptor} descriptor).`);
  };
  const requiredSchoolPrepared = (level: number) => !requiredPreparedSchool || preparedSpellIds.some((id) => {
    const spell = spells.find((candidate) => candidate.id === id);
    return spell?.levelByClass[classId] === level && spellHasSchool(spell, requiredPreparedSchool);
  });
  const conversionIds = spellAutomation?.preparedKeywordConversion?.requiresTargetPrepared
    ? undefined : spellAutomation?.preparedKeywordConversion?.spellIds;
  const conversionOnlySpells = useMemo(() => {
    if (!sourceBook || !conversionIds?.length) return [];
    const spellIds = new Set(spells.map(({ id }) => id));
    return sourceBook.catalogue.filter(({ id, levelByClass }) =>
      conversionIds.includes(id) && !spellIds.has(id) && levelByClass[classId] > 0 && levelByClass[classId] <= maximumSpellLevel);
  }, [classId, conversionIds, maximumSpellLevel, sourceBook, spells]);
  const filteredSpells = useMemo(
    () =>
      [...spells, ...conversionOnlySpells].filter((spell) => {
        const level = spell.levelByClass[classId];
        const matchesLevel = query
          ? true
          : levelFilter === "all" || level === Number(levelFilter);
        return (
          matchesLevel &&
          `${spell.name} ${spell.summary}`
            .toLowerCase()
            .includes(query.trim().toLowerCase())
        );
      }),
    [classId, conversionOnlySpells, levelFilter, query, spells],
  );
  const groupedSpells = useMemo(
    () =>
      filteredSpells.slice(0, visibleLimit).reduce(
        (groups, spell) => {
          const level = spell.levelByClass[classId];
          (groups[level] ??= []).push(spell);
          return groups;
        },
        {} as Record<number, Spell[]>,
      ),
    [classId, filteredSpells, visibleLimit],
  );
  useEffect(() => setVisibleLimit(250), [query, levelFilter, classId]);
  const masteredSpellIdSet = new Set(spellMastery?.selectedIds ?? []);
  const masteredSpells = spellMastery?.selectedIds.flatMap((spellId) => {
    const spell = spellMastery.catalogue.find((candidate) => candidate.id === spellId);
    return spell ? [spell] : [];
  }) ?? [];
  const masteryCandidates = spellMastery?.catalogue
    .filter((spell) => !masteredSpellIdSet.has(spell.id) && (!masteryQuery.trim() || `${spell.name} ${spell.summary}`.toLowerCase().includes(masteryQuery.trim().toLowerCase())))
    .sort((left, right) => (left.levelByClass.arcanist ?? 0) - (right.levelByClass.arcanist ?? 0) || left.name.localeCompare(right.name))
    .slice(0, 30) ?? [];

  return (
    <section className="spell-panel">
      <p className="eyebrow">SPELLBOOK</p>
      <h2>Prepared spells</h2>
      {casterLevel !== undefined && <p><strong>Caster level:</strong> <output aria-label={`${className} caster level`}>{casterLevel}</output></p>}
      <p>
        {className} slots:{" "}
        {slots
          .map(
            (slot) =>
              `${remainingSlots(slot.level)}/${slot.count} ${levelLabel(slot.level)}${slot.bonus ? ` (${slot.base} base + ${slot.bonus} ${castingAbilityName})` : ""}`,
          )
          .join(", ")}
        .
      </p>
      {arcaneSpellFailureChance > 0 && <p role="status"><strong>Equipped arcane spell failure:</strong> {arcaneSpellFailureChance}% for spells with somatic components.</p>}
      {arcaneSpellFailureResult && <output aria-label="Arcane spell failure result">{arcaneSpellFailureResult}</output>}
      {grapple.controls}
      {conduitSurge?.feedback}
      {familiarDivination !== undefined && <fieldset className="archetype-spell-controls">
        <legend>Infiltrating Vessel</legend>
        <label><input type="checkbox" checked={familiarDivination && sendDivination} disabled={!familiarDivination}
          onChange={(event) => { setSendDivination(event.target.checked); setFamiliarDivinationResult(""); }} /> Cast the next divination through your familiar</label>
        {!familiarDivination && <p>Select your Witch familiar to use Infiltrating Vessel.</p>}
        {familiarDivinationResult && <output aria-label="Infiltrating Vessel result" aria-live="polite">{familiarDivinationResult}</output>}
      </fieldset>}
      {dimensionalAugmentation && <fieldset className="archetype-spell-controls">
        <legend>Dimensional Augmentation</legend>
        <output aria-label="Dimensional Augmentation uses">{augmentationRemaining} of {augmentationMaximum} uses remaining</output>
        <label><input type="checkbox" checked={augmentationReady} disabled={augmentationRemaining === 0}
          onChange={(event) => { setAugmentNextSpell(event.target.checked); setAugmentationResult(""); }} /> Augment the next Witch spell</label>
        <p>Prepare a writing surface and medium for the added somatic and material components. Gain +1 caster level. Allow one round per spell level, with a minimum of one round. Casting times of at least one minute keep their original length.</p>
        {augmentationResult && <output aria-label="Dimensional Augmentation result">{augmentationResult}</output>}
      </fieldset>}
      {frozenCaress?.panel}
      {castingEnhancement?.panel}
      {frozenCaress?.feedback}
      {jinxCasting?.feedback}
      {ritualFailure.feedback}
      {deafenedFailure.feedback}
      {spellMastery && (
        <section className="archetype-spell-controls spell-mastery-controls" aria-label="Spell Mastery">
          <div>
            <strong>Spell Mastery</strong>
            <span>Master {spellMastery.limit} Arcanist spell{spellMastery.limit === 1 ? "" : "s"} across your copies of the feat. These spells can be prepared without a spellbook.</span>
          </div>
          <output aria-label="Spell Mastery selections">{masteredSpells.length}/{spellMastery.limit} mastered</output>
          {masteredSpells.length > 0 && <ul className="spell-mastery-list">{masteredSpells.map((spell) => <li key={spell.id}><span>{spell.name} · {levelLabel(spell.levelByClass.arcanist ?? 0)}</span><button type="button" aria-label={`Forget mastered spell ${spell.name}`} onClick={() => spellMastery.onChange(spellMastery.selectedIds.filter((spellId) => spellId !== spell.id))}>Remove</button></li>)}</ul>}
          {masteredSpells.length < spellMastery.limit && <>
            <label>Find an Arcanist spell<input type="search" aria-label="Search Spell Mastery spells" value={masteryQuery} placeholder="Spell name or effect" onChange={(event) => setMasteryQuery(event.target.value)} /></label>
            <div className="spell-mastery-results">{masteryCandidates.map((spell) => <button type="button" key={spell.id} aria-label={`Master ${spell.name}`} onClick={() => spellMastery.onChange([...spellMastery.selectedIds, spell.id])}>{spell.name} <small>{levelLabel(spell.levelByClass.arcanist ?? 0)}</small></button>)}</div>
          </>}
        </section>
      )}
      <p>
        {preparedLimits
          .map(
            (limit) =>
              `${preparedCount(limit.level)}/${limitFor(limit.level)} prepared ${levelLabel(limit.level)}`,
          )
          .join(" · ")}
      </p>
      {restrictedBonus && (
        <p className="hint">
          Each spell level includes 1 {restrictedBonus.label}; preparations beyond the normal limit must match that element.
        </p>
      )}
      {requiredPreparedSchool && (
        <p className="hint" role="status">
          Required preparation: at least one {requiredPreparedSchool} spell at every available spell level. Casting remains locked for levels still missing one.
        </p>
      )}
      {shareRules && (
        <section className="archetype-spell-controls" aria-label={shareRules.label}>
          <div>
            <strong>{shareRules.label}</strong>
            <span>
              Personal-range {shareRules.school} spells can target one {shareRules.willingOnly ? "willing " : ""}creature {shareRules.range === "touch" ? "by touch" : `within ${shareRules.range}`} for {shareRules.reservoirCost} reservoir point.
            </span>
          </div>
          <label>
            {shareRules.willingOnly ? "Willing target" : "Target"}
            <input
              aria-label={`${shareRules.label} ${shareRules.willingOnly ? "willing " : ""}target`}
              value={shareTarget}
              placeholder="Creature name"
              onChange={(event) => {
                setShareTarget(event.target.value);
                setShareResult("");
              }}
            />
          </label>
          {shareResult && <output aria-label={`${shareRules.label} result`}>{shareResult}</output>}
        </section>
      )}
      {fastHealingRules && (
        <section className="archetype-spell-controls" aria-label={fastHealingRules.label}>
          <div>
            <strong>{fastHealingRules.label}</strong>
            <span>
              Spend {fastHealingRules.reservoirCost} reservoir point and a {levelLabel(fastHealingRules.minimumSpellLevel)} or higher slot. Allies within {fastHealingRules.range} gain fast healing equal to half the sacrificed slot level for {fastHealingRounds} round{fastHealingRounds === 1 ? "" : "s"}.
            </span>
          </div>
          <div className="archetype-spell-action">
            <label>
              Sacrificed spell slot
              <select
                aria-label={`${fastHealingRules.label} spell slot`}
                value={selectedFastHealingSlotLevel}
                onChange={(event) => {
                  setFastHealingSlotLevel(Number(event.target.value));
                  setFastHealingResult("");
                }}
              >
                {eligibleFastHealingSlots.map((slot) => (
                  <option key={slot.level} value={slot.level} disabled={remainingSlots(slot.level) <= 0}>
                    {levelLabel(slot.level)} ({remainingSlots(slot.level)}/{slot.count} remaining) · fast healing {Math.max(1, Math.floor(slot.level / fastHealingRules.healingDivisor))}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" disabled={!canUseFastHealing} onClick={useFastHealing}>
              Use {fastHealingRules.label}
            </button>
          </div>
          {fastHealingResult && <output aria-label={`${fastHealingRules.label} result`}>{fastHealingResult}</output>}
        </section>
      )}
      {descriptorBoostRules && (
        <section className="archetype-spell-controls" aria-label={descriptorBoostRules.label}>
          <div>
            <strong>{descriptorBoostRules.label}</strong>
            <span>
              Spend {descriptorBoostRules.reservoirCost} reservoir point while casting an eligible spell to apply +{descriptorBoostRules.casterLevelBonus} caster level or +{descriptorBoostRules.saveDcBonus} save DC. Spells with the {descriptorBoostRules.descriptors.join(", ")} descriptors are marked below.
            </span>
          </div>
          {descriptorBoostResult && <output aria-label={`${descriptorBoostRules.label} result`}>{descriptorBoostResult}</output>}
        </section>
      )}
      {spellAutomation?.improvedDivination && divinationCast && <VisionaryDivination key={divinationCast.sequence} cast={divinationCast} />}
      {preparationBlockReason && <p className="hint" role="status">{preparationBlockReason}</p>}
      <div className="spell-day-controls">
        <button type="button" onClick={() => { setAugmentNextSpell(false); setAugmentationResult(""); onRefreshDay(); }} disabled={refreshDayBlocked || Boolean(preparationBlockReason)}>
          Refresh day
        </button>
        {reservoir && (
          <div className="reservoir-control">
            <output aria-label="Arcane Reservoir points">
              {reservoir.current}/{reservoir.maximum} reservoir
            </output>
            <button
              type="button"
              aria-label="Spend reservoir point"
              disabled={reservoir.current === 0}
              onClick={() => onReservoirChange(reservoir.current - 1)}
            >
              -
            </button>
            <button
              type="button"
              aria-label="Gain reservoir point"
              disabled={reservoir.current === reservoir.maximum}
              onClick={() => onReservoirChange(reservoir.current + 1)}
            >
              +
            </button>
          </div>
        )}
      </div>
      {consumeSpells && reservoir && <ArcanistConsumeSpells
        unconsciousFromNonlethal={unconsciousFromNonlethal}
        resource={consumeSpells}
        reservoir={reservoir}
        availableSlots={slots.filter(({ level }) => level > 0).map(({ level }) => ({ level, remaining: remainingSlots(level) }))}
        onConsumeSlot={useSpellSlot}
        onReservoirChange={onReservoirChange}
      />}
      {Boolean(bondedObjectCastResource?.itemSpells?.length) && <section className="archetype-spell-controls" aria-label="Bonded Item spells">
        <h3>Bonded Item spells</h3>
        <p>Choose one spell each day without spending a normal slot.</p>
        <ul>{bondedObjectCastResource?.itemSpells?.map(({ spell, level }) => <li key={spell.id}>
          <div><strong>{spell.name}</strong> · spell level {level} · {spell.summary}</div>
          <SpellDetails spell={spell} silentCasting={silentCasting} />
          <button type="button" disabled={!canAttemptCast(spell, noBondedSpellAugmentation)
            || (bondedObjectCastResource.maximum !== null && bondedObjectCastResource.used >= bondedObjectCastResource.maximum)}
            title={spellCastRestriction?.(spell)} onClick={() => useBondedObjectCast(spell, level)}>
            Cast {spell.name} from {bondedObjectCastResource.objectName}
          </button>
        </li>)}</ul>
      </section>}
      {sourceBook && (
        <details className="prepared-source-book" open>
          <summary>
            <strong>{sourceBook.label}</strong>{" "}
            <span>
              {sourceBook.knownSpellIds.filter((id) => !sourceBook.learnedCantripIds?.includes(id)).length}/{sourceBook.capacity} chosen
              {sourceBook.bonusCapacity ? ` · ${sourceBook.bonusCapacity} favoured-class` : ""}
            </span>
          </summary>
          <p className="hint">
            Learn or copy spells here before preparing them.
            Most cantrips and granted spells are included automatically.
          </p>
          {sourceBook.favoredChoices && <fieldset>
            <legend>Favored-class familiar spells</legend>
            {sourceBook.favoredChoices.slots.map(({ key, spellId }, index) => <label key={key}>Favored familiar spell {index + 1}
              <select value={spellId} disabled={sourceBook.readOnly || !sourceBook.favoredChoices?.spells.length}
                onChange={(event) => sourceBook.favoredChoices?.onChange(key, event.target.value)}>
                <option value="">{sourceBook.favoredChoices?.spells.length ? "Choose a lower-level spell" : "No new lower-level spells available"}</option>
                {sourceBook.favoredChoices?.spells.map(({ id, name, levelByClass }) => <option key={id} value={id}
                  disabled={sourceBook.favoredChoices?.slots.some((slot) => slot.key !== key && slot.spellId === id)}>
                  {name} (level {levelByClass[classId]})
                </option>)}
              </select>
            </label>)}
          </fieldset>}
          <div className="prepared-source-filters">
            <label>Search {sourceBook.label}<input type="search" aria-label={`Search ${sourceBook.label}`} value={sourceQuery} placeholder="Spell name or effect" onChange={event => setSourceQuery(event.target.value)} /></label>
            <label>Spell level<select aria-label={`${sourceBook.label} spell level`} value={sourceLevel} onChange={event => setSourceLevel(event.target.value)}><option value="all">All levels</option>{Boolean(sourceBook.learnedCantripIds?.length) && <option value="0">Cantrips</option>}{Array.from({ length: maximumSpellLevel }, (_, index) => index + 1).map(level => <option key={level} value={level}>{levelLabel(level)}</option>)}</select></label>
          </div>
          {sourceBook.knownSpellIds.length > 0 && <div className="recorded-spells" aria-label={`${sourceBook.label} recorded spells`}><strong>Recorded spells</strong><div>{sourceBook.knownSpellIds.map(id => sourceBook.catalogue.find(spell => spell.id === id)).filter((spell): spell is Spell => Boolean(spell)).map(spell => <button type="button" key={spell.id} disabled={sourceBook.readOnly} onClick={() => sourceBook.onChange(sourceBook.knownSpellIds.filter(id => id !== spell.id))} aria-label={`Remove ${spell.name} from ${sourceBook.label}`}>{spell.name} ×</button>)}</div></div>}
          <div className="prepared-source-list">
            {sourceBook.catalogue
              .filter((spell) => (spell.levelByClass[classId] ?? 0) > 0 || sourceBook.learnedCantripIds?.includes(spell.id))
              .filter((spell) => sourceLevel === "all" || spell.levelByClass[classId] === Number(sourceLevel))
              .filter((spell) => !sourceQuery.trim() || `${spell.name} ${spell.summary}`.toLowerCase().includes(sourceQuery.trim().toLowerCase()))
              .slice(0, 500)
              .map((spell) => {
                const known = sourceBook.knownSpellIds.includes(spell.id);
                const automatic = sourceBook.automaticSpellIds.includes(
                  spell.id,
                );
                return (
                  <label key={spell.id}>
                    <input
                      type="checkbox"
                      checked={known || automatic}
                      disabled={
                        sourceBook.readOnly || automatic ||
                        (!known && !sourceBook.learnedCantripIds?.includes(spell.id) &&
                          sourceBook.knownSpellIds.filter((id) => !sourceBook.learnedCantripIds?.includes(id)).length >= sourceBook.capacity)
                      }
                      onChange={() =>
                        sourceBook.onChange(
                          known
                            ? sourceBook.knownSpellIds.filter(
                                (id) => id !== spell.id,
                              )
                            : [...sourceBook.knownSpellIds, spell.id],
                        )
                      }
                    />
                    <span>
                      <strong>{spell.name}</strong>
                      <small>
                        level {spell.levelByClass[classId]}
                        {automatic ? " · granted" : ""}
                      </small>
                    </span>
                  </label>
                );
              })}
          </div>
        </details>
      )}
      <section
        className="prepared-summary"
        aria-labelledby="prepared-today-heading"
      >
        {deathReleaseActive && <aside className="death-release-casting" role="status"><strong>Death&apos;s Release spirit active</strong><span>Each spell costs 1 + its spell level in reservoir points. Touch and ranged-touch spells are unavailable. Cast this round or the spirit disappears.</span></aside>}
        {spellstrikeResult && <output aria-label="Spellstrike result">{spellstrikeResult}</output>}
        {bondedObjectCastResult && <output aria-label={`${bondedObjectCastResource?.label ?? "Bonded object"} result`}>{bondedObjectCastResult}</output>}
        <div className="prepared-summary-heading">
          <div>
            <p className="eyebrow">READY TO CAST</p>
            <h3 id="prepared-today-heading">Prepared today</h3>
          </div>
          <strong>
            {preparedSpellIds.length} spell
            {preparedSpellIds.length === 1 ? "" : "s"}
          </strong>
        </div>
        {preparedSelections.length === 0 ? (
          <p className="hint">
            No spells prepared yet. Browse the catalogue below and use + to
            prepare one.
          </p>
        ) : (
          <div className="prepared-spell-groups">
            {preparedLimits.map(({ level }) => {
              const selections = preparedSelections.filter(
                (selection) => selection.level === level,
              );
              if (selections.length === 0) return null;
              return (
                <section key={level}>
                  <h4>
                    {levelLabel(level)}{" "}
                    <small>
                      {preparedCount(level)}/{limitFor(level)} slots prepared
                    </small>
                  </h4>
                  <ul>
                    {selections.map(({ spell, count }) => {
                      const canCast = (level === 0 || remainingSlots(level) > 0) && canCastWithDeathRelease(spell, level) && canAttemptCast(spell);
                      const shareable = shareEligible(spell);
                      const boostDescriptor = qualifyingDescriptor(spell);
                      const automaticDuration = derivedDuration(spell);
                      const canShare = Boolean(
                        shareable &&
                          shareRules &&
                          reservoir &&
                          reservoir.current >= shareRules.reservoirCost &&
                          shareTarget.trim() &&
                          canCast,
                      );
                      return (
                        <li key={spell.id}>
                          <span>
                            <strong>{spell.name}</strong>
                            <small>
                              {spellSavingThrowDcText(spellDcs[level] + (castingEnhancement?.saveDcBonus?.(spell) ?? 0), spellArchetypeBonuses[spell.id])} · prepared ×{count}{spellArchetypeBonuses[spell.id]?.sources.length ? ` · ${spellArchetypeBonuses[spell.id].sources.join("; ")}` : ""}
                              {automaticDuration ? ` · ${spellAutomation!.automaticExtendDuration!.label}: ${automaticDuration}` : ""}
                              {shareable ? ` · ${shareRules!.label}: ${shareRules!.range}` : ""}
                              {boostDescriptor ? ` · ${descriptorBoostRules!.label}: ${boostDescriptor}` : ""}
                            </small>
                          </span>
                          <div>
                            {canTrackResistEnergy(spell) ? <ResistEnergyCast quick fixedEnergy={spell.restrictedEnergyType} casterLevel={effectiveCasterLevel(spell, selectedCasterLevelBoost(spell, "quick", canCast) + (jinxCasting?.inspect(spell, level).bonus ?? 0))}
                              disabled={!canCast} title={spellCastRestriction?.(spell) ?? deathReleaseBlockReason(spell, level)} extended={Boolean(automaticDuration)}
                              onCast={(energy) => castPreparedSpell(spell, level, false, energy)} /> : <>
                            <button
                              type="button"
                              aria-label={selfHasteEffect(spell) ? "Quick cast Haste on others only" : `Quick cast ${spell.name}`}
                              disabled={!canCast}
                              title={spellCastRestriction?.(spell) ?? deathReleaseBlockReason(spell, level)}
                              onClick={() => castPreparedSpell(spell, level)}
                            >
                              {selfHasteEffect(spell) ? "Cast (others only)" : "Cast"}
                            </button>
                            {selfHasteEffect(spell) && <button type="button" aria-label="Quick cast Haste including self"
                              disabled={!canCast} onClick={() => castPreparedSpell(spell, level, true)}>Cast (include self)</button>}
                            </>}
                            {touchSpellCastButtons(spell, level, canCast)}
                            {casterLevelBoostChoice(spell, "quick", canCast)}
                            {shareable && (
                              <button
                                type="button"
                                aria-label={`Share ${spell.name}`}
                                disabled={!canShare}
                                onClick={() => shareSpell(spell, level)}
                              >
                                Share
                              </button>
                            )}
                            {boostDescriptor && <>
                              <button type="button" className="descriptor-boost-button" aria-label={`Quick cast ${spell.name} with ${descriptorBoostRules!.label} caster level`} disabled={!canUseDescriptorBoost(spell, level)} onClick={() => useDescriptorBoost(spell, level, "casterLevel")}>+{descriptorBoostRules!.casterLevelBonus} CL</button>
                              <button type="button" className="descriptor-boost-button" aria-label={`Quick cast ${spell.name} with ${descriptorBoostRules!.label} save DC`} disabled={!canUseDescriptorBoost(spell, level)} onClick={() => useDescriptorBoost(spell, level, "saveDc")}>+{descriptorBoostRules!.saveDcBonus} DC</button>
                            </>}
                            <button
                              type="button"
                              aria-label={`Remove one prepared ${spell.name}`}
                              onClick={() =>
                                onPreparedSpellIdsChange(
                                  preparedSpellIds.filter(
                                    (id, index) =>
                                      id !== spell.id ||
                                      index !==
                                        preparedSpellIds.lastIndexOf(spell.id),
                                  ),
                                )
                              }
                            >
                              Remove
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>
        )}
      </section>
      {maximumSpellLevel === 0 && (
        <p className="hint">
          Increase {castingAbilityName} to 11 or higher to cast 1st-level
          spells.
        </p>
      )}
      <h3 className="spell-catalogue-heading">Browse spell catalogue</h3>
      <div className="spell-controls">
        <label>
          Search spells
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Name or effect"
          />
        </label>
        <label>
          Spell level
          <select
            aria-label="Spell level filter"
            value={levelFilter}
            disabled={Boolean(query)}
            onChange={(event) => setLevelFilter(event.target.value)}
          >
            <option value="all">All levels</option>
            {Array.from({ length: maximumSpellLevel + 1 }, (_, level) => (
              <option key={level} value={level}>
                {levelLabel(level)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {filteredSpells.length === 0 ? (
        <p className="hint">No spells match this search.</p>
      ) : (
        <>{Object.entries(groupedSpells).map(([rawLevel, spellsAtLevel]) => {
          const level = Number(rawLevel);
          return (
            <section className="spell-level" key={level}>
              <h3>
                {levelLabel(level)} <small>{spellsAtLevel.length} spells</small>
              </h3>
              <div className="spell-list">
                {spellsAtLevel.map((spell) => {
                  const prepared = preparedSpellIds.filter(
                    (id) => id === spell.id,
                  ).length;
                  const preparationCost = spellPreparationCost(
                    spell,
                    oppositionSchoolIds,
                    oppositionSpellIds,
                  );
                  const baseLimit = preparedLimits.find((entry) => entry.level === level)?.count ?? 0;
                  const restrictedIneligibleFull = Boolean(restrictedBonus)
                    && !restrictedEligibleIds.has(spell.id)
                    && (restrictedIneligibleUsage[level] ?? 0) + preparationCost > baseLimit;
                  const reservesRequiredSchoolSlot = Boolean(requiredPreparedSchool)
                    && !requiredSchoolPrepared(level)
                    && !spellHasSchool(spell, requiredPreparedSchool!)
                    && (restrictedIneligibleUsage[level] ?? 0) + preparationCost >= baseLimit;
                  const full =
                    preparedCount(level) + preparationCost > limitFor(level) || restrictedIneligibleFull || reservesRequiredSchoolSlot;
                  const castingAllowed = canAttemptCast(spell);
                  const canCast = (level === 0 || remainingSlots(level) > 0) && requiredSchoolPrepared(level) && canCastWithDeathRelease(spell, level) && castingAllowed;
                  const onDemandCost = onDemandSpellCosts[spell.id];
                  const canCastOnDemand = Boolean(onDemandCost && (!onDemandCost.resourceId || (reservoir && reservoir.current >= onDemandCost.cost)));
                  const consumesSpellSlot = onDemandCost?.consumesSpellSlot ?? true;
                  const signatureTechniques = Boolean(onDemandCost?.signatureSpellTechniques);
                  const signatureRounds = signatureTechniques ? signatureDurationRounds(spell, casterLevel ?? 1) : 0;
                  const activeSignatureEffect = activeEffects.some((effect) => effect.name === signatureEffectName(spell));
                  const lineSpell = signatureTechniques && isLineSpell(spell);
                  const coneSpell = signatureTechniques && isConeSpell(spell);
                  const canUseSignatureTechnique = Boolean(reservoir && reservoir.current >= 1 && canCast);
                  const warpMode = spellwarpModes[spell.id] ?? "reduce";
                  const originalAreaDimension = spellAreaDimension(spell);
                  const maximumReducedDimension = Math.max(5, originalAreaDimension - 5);
                  const reducibleArea = originalAreaDimension > 5;
                  const warpableSpell = signatureTechniques && (coneSpell || (isBurstOrSpreadSpell(spell) && reducibleArea));
                  const warpSize = Math.max(5, Math.min(maximumReducedDimension, spellwarpSizes[spell.id] ?? maximumReducedDimension));
                  const shareable = shareEligible(spell);
                  const boostDescriptor = qualifyingDescriptor(spell);
                  const automaticDuration = derivedDuration(spell);
                  const preparedConversion = spellAutomation?.preparedKeywordConversion;
                  const conversionMatches = Boolean(preparedConversion && (
                    preparedConversion.spellIds?.includes(spell.id) ||
                    (preparedConversion.keyword && spell.name.toLowerCase().includes(preparedConversion.keyword.toLowerCase()))
                  ));
                  const conversionEligible = conversionMatches && (!preparedConversion!.requiresTargetPrepared || prepared > 0);
                  const conversionOnly = conversionOnlySpells.some(({ id }) => id === spell.id);
                  const conversionBlocked = Boolean(
                    preparedConversion?.blockedByActiveEffectName &&
                    activeEffects.some((effect) => effect.name === preparedConversion.blockedByActiveEffectName),
                  );
                  const conversionSourceLevel = conversionEligible
                    ? preparedLimits
                        .map((entry) => entry.level)
                        .filter((sourceLevel) => sourceLevel > 0 && sourceLevel >= level && preparedCount(sourceLevel) > (slotUses[sourceLevel] ?? 0) && remainingSlots(sourceLevel) > 0)
                        .sort((left, right) => left - right)[0]
                    : undefined;
                  const armamentConversion = spellAutomation?.preparedArmamentConversion;
                  const armamentRules = armamentConversion?.spells.find((entry) => entry.spellId === spell.id);
                  const baseEnhancementBonus = armamentRules?.baseEnhancementBonus ?? 0;
                  const maximumEnhancementBonus = armamentRules?.maximumEnhancementBonus ?? baseEnhancementBonus;
                  const armamentEnhancementBonus = Math.max(baseEnhancementBonus, Math.min(maximumEnhancementBonus, armamentEnhancementBonuses[spell.id] ?? baseEnhancementBonus));
                  const selectedArmamentPropertyIds = armamentPropertyIds[spell.id] ?? [];
                  const selectedArmamentProperties = armamentRules?.properties.filter((property) => selectedArmamentPropertyIds.includes(property.id)) ?? [];
                  const armamentEnhancementIncrease = Math.max(0, armamentEnhancementBonus - baseEnhancementBonus);
                  const armamentPropertyCost = selectedArmamentProperties.reduce((total, property) => total + property.priceModifier, 0);
                  const armamentUpgradeCost = armamentEnhancementIncrease + armamentPropertyCost;
                  const armamentLevelIncrease = armamentUpgradeCost > 0 ? Math.max(1, armamentEnhancementIncrease) + armamentPropertyCost : 0;
                  const armamentRequiredLevel = armamentRules ? Math.min(9, armamentRules.baseSpellLevel + armamentLevelIncrease) : undefined;
                  const armamentConfigurationLegal = Boolean(armamentRules) && selectedArmamentProperties.every((property) =>
                    !(property.incompatibleWith ?? []).some((id) => selectedArmamentPropertyIds.includes(id)) &&
                    (property.requires ?? []).every((id) => selectedArmamentPropertyIds.includes(id)),
                  );
                  const armamentSourceLevel = armamentRequiredLevel !== undefined && armamentConfigurationLegal && armamentRules!.baseSpellLevel + armamentLevelIncrease <= 9
                    ? preparedLimits
                        .map((entry) => entry.level)
                        .filter((sourceLevel) => sourceLevel >= armamentRequiredLevel && preparedCount(sourceLevel) > 0 && remainingSlots(sourceLevel) > 0)
                        .sort((left, right) => left - right)[0]
                    : undefined;
                  const canShare = Boolean(
                    shareable &&
                      prepared > 0 &&
                      shareRules &&
                      reservoir &&
                      reservoir.current >= shareRules.reservoirCost &&
                      shareTarget.trim() &&
                      canCast,
                  );
                  const recordSignatureDuration = () => {
                    if (!signatureRounds || !onAddEffect) return;
                    onAddEffect({
                      id: `signature-spell-${spell.id}-${Date.now()}-${Math.random()}`,
                      name: signatureEffectName(spell),
                      target: "area",
                      bonus: 0,
                      description: `${spell.name} is active as a signature spell. Duration: ${spell.duration}. Spell Specialist can dismiss it by spending 1 arcane reservoir point.`,
                      roundsRemaining: signatureRounds,
                    });
                  };
                  const castSpell = (signatureTechnique?: string, includeSelf = false, selfEnergy?: EnergyType) => {
                    if (!castingAllowed || !spendDeathRelease(spell, level)) return;
                    const slotBoost = prepared > 0 ? usePreparedSpellSlot(spell, level) : 0;
                    const extraCasterLevel = spendCasterLevelBoost(spell, "catalogue", prepared > 0 && !signatureTechnique) + slotBoost;
                    if (signatureTechnique && reservoir)
                      onReservoirChange(reservoir.current - 1);
                    else if (prepared === 0 && onDemandCost?.resourceId && reservoir)
                      onReservoirChange(reservoir.current - onDemandCost.cost);
                    if (prepared === 0 && consumesSpellSlot) useSpellSlot(level);
                    if (!resolveSpellCasting(spell, level, extraCasterLevel, false, trackedRaptureTarget(spell, includeSelf || Boolean(selfEnergy)))) return;
                    if (prepared > 0) recordImprovedDivination(spell, extraCasterLevel);
                    const selfEffect = includeSelf && selfHasteEffect(spell, extraCasterLevel);
                    if (selfEffect) onAddEffect?.(rapture?.extend(selfEffect) ?? selfEffect);
                    if (selfEnergy) addResistEnergyEffect(spell, selfEnergy, extraCasterLevel);
                    if (onDemandCost?.summonTracker && onAddEffect) {
                      const tracker = onDemandCost.summonTracker;
                      if (tracker.replaceExisting) onRemoveEffectByName?.(tracker.name);
                      onAddEffect({
                        id: `conjurers-focus-${Date.now()}-${Math.random()}`,
                        name: tracker.name,
                        target: "allies",
                        bonus: 0,
                        description: `${tracker.description.replaceAll("{spell}", spell.name)} ${tracker.untilDismissed ? "Duration: until dismissed." : `Duration: ${tracker.rounds} rounds.`}`,
                        roundsRemaining: tracker.rounds,
                      });
                    }
                    recordSignatureDuration();
                    if (signatureTechnique)
                      setSignatureTechniqueResults((current) => ({ ...current, [spell.id]: signatureTechnique }));
                  };
                  const castPreparedConversion = () => {
                    if (!castingAllowed || !preparedConversion || conversionSourceLevel === undefined) return;
                    onSlotUsesChange({
                      ...slotUses,
                      [conversionSourceLevel]: (slotUses[conversionSourceLevel] ?? 0) + 1,
                    });
                    if (!resolveSpellCasting(spell, level)) return;
                    const strength = /^cure-(light|moderate|serious|critical)-wounds(-mass)?$/.exec(spell.id);
                    const dice = strength ? ["light", "moderate", "serious", "critical"].indexOf(strength[1]) + 1 : 0;
                    const healing = dice ? rollDice(dice, 8, Math.min(effectiveCasterLevel(spell), dice * 5 + (strength?.[2] ? 20 : 0))).total : undefined;
                    setSignatureTechniqueResults((current) => ({
                      ...current,
                      [spell.id]: `${preparedConversion.label}: cast ${spell.name} by losing a prepared ${levelLabel(conversionSourceLevel)} spell.`
                        + (healing === undefined ? "" : ` ${healing} HP healed per living target.`),
                    }));
                  };
                  const castArmamentConversion = () => {
                    if (!castingAllowed || !armamentConversion || !armamentRules || armamentSourceLevel === undefined) return;
                    onSlotUsesChange({
                      ...slotUses,
                      [armamentSourceLevel]: (slotUses[armamentSourceLevel] ?? 0) + 1,
                    });
                    if (!grapple.resolve(spell, level)) return;
                    const enhancements = [
                      armamentEnhancementBonus > 0 ? `+${armamentEnhancementBonus}` : "",
                      ...selectedArmamentProperties.map((property) => property.label),
                    ].filter(Boolean).join(", ");
                    setSignatureTechniqueResults((current) => ({
                      ...current,
                      [spell.id]: `${armamentConversion.label}: cast ${spell.name}${enhancements ? ` with ${enhancements}` : ""} by losing a ${levelLabel(armamentSourceLevel)} prepared spell.`,
                    }));
                  };
                  const toggleArmamentProperty = (propertyId: string, checked: boolean) => {
                    if (!armamentRules) return;
                    const property = armamentRules.properties.find((entry) => entry.id === propertyId);
                    if (!property) return;
                    setArmamentPropertyIds((current) => {
                      let next = (current[spell.id] ?? []).filter((id) => id !== propertyId);
                      if (checked) {
                        next = next.filter((id) => !(property.incompatibleWith ?? []).includes(id));
                        next = [...new Set([...next, ...(property.requires ?? []), propertyId])];
                      } else {
                        next = next.filter((id) => !(armamentRules.properties.find((entry) => entry.id === id)?.requires ?? []).includes(propertyId));
                      }
                      return { ...current, [spell.id]: next };
                    });
                  };
                  return (
                    <article key={spell.id}>
                      <div>
                        <strong>{spell.name}</strong>
                        <small>
                          level {level} · {spellSavingThrowDcText(spellDcs[level] + (onDemandCost?.saveDcBonus ?? 0) + (castingEnhancement?.saveDcBonus?.(spell) ?? 0), spellArchetypeBonuses[spell.id])} · {spell.summary}
                          {spellTraitBonuses[spell.id]?.casterLevel
                            ? ` · trait: +${spellTraitBonuses[spell.id].casterLevel} caster level`
                            : ""}
                          {spellTraitBonuses[spell.id]?.metamagicLevelAdjustment
                            ? ` · trait: ${spellTraitBonuses[spell.id].metamagicLevelAdjustment} metamagic level adjustment`
                            : ""}
                          {spellArchetypeBonuses[spell.id]?.sources.length
                            ? ` · ${spellArchetypeBonuses[spell.id].sources.join("; ")}`
                            : ""}
                          {preparationCost === 2
                            ? " · opposition school: costs 2 prepared slots"
                            : ""}
                          {restrictedBonus && restrictedEligibleIds.has(spell.id)
                            ? ` · eligible for ${restrictedBonus.label}`
                            : ""}
                          {onDemandCost
                            ? ` · ${onDemandCost.label}: cast on demand${onDemandCost.resourceId ? ` for ${onDemandCost.cost} reservoir point${onDemandCost.cost === 1 ? "" : "s"}` : ""}${onDemandCost.concentrationBonus ? ` · +${onDemandCost.concentrationBonus} concentration` : ""}`
                            : ""}
                          {automaticDuration
                            ? ` · ${spellAutomation!.automaticExtendDuration!.label}: ${automaticDuration}`
                            : ""}
                          {shareable
                            ? ` · ${shareRules!.label}: ${shareRules!.range}, ${shareRules!.reservoirCost} reservoir point`
                            : ""}
                          {boostDescriptor
                            ? ` · ${descriptorBoostRules!.label}: ${boostDescriptor}, +${descriptorBoostRules!.casterLevelBonus} caster level or +${descriptorBoostRules!.saveDcBonus} save DC`
                            : ""}
                        </small>
                      </div>
                      <div className="spell-actions">
                        {canTrackResistEnergy(spell) ? <ResistEnergyCast fixedEnergy={spell.restrictedEnergyType} casterLevel={effectiveCasterLevel(spell, selectedCasterLevelBoost(spell, "catalogue", prepared > 0 && canCast) + (prepared > 0 ? jinxCasting?.inspect(spell, level).bonus ?? 0 : 0))}
                          disabled={!castingAllowed || (prepared === 0 && !canCastOnDemand) || (consumesSpellSlot && !canCast)}
                          title={spellCastRestriction?.(spell) ?? deathReleaseBlockReason(spell, level)} extended={Boolean(automaticDuration)}
                          onCast={(energy) => castSpell(undefined, false, energy)} /> : <>
                        <button
                          type="button"
                          className="cast-spell-button"
                          aria-label={selfHasteEffect(spell) ? "Cast Haste on others only" : `Cast ${spell.name}`}
                          disabled={!castingAllowed || (prepared === 0 && !canCastOnDemand) || (consumesSpellSlot && !canCast)}
                          title={spellCastRestriction?.(spell) ?? deathReleaseBlockReason(spell, level)}
                          onClick={() => castSpell()}
                        >
                              {selfHasteEffect(spell) ? "Cast (others only)" : "Cast"}
                            </button>
                            {selfHasteEffect(spell) && <button type="button" aria-label="Cast Haste including self"
                              disabled={!castingAllowed || (prepared === 0 && !canCastOnDemand) || (consumesSpellSlot && !canCast)}
                              onClick={() => castSpell(undefined, true)}>Cast (include self)</button>}
                        </>}
                            {prepared > 0 && casterLevelBoostChoice(spell, "catalogue", canCast)}
                            {signatureTechniques && signatureRounds > 0 && <button type="button" aria-label={`Dismiss ${spell.name} with Spell Specialist`} disabled={!activeSignatureEffect || !reservoir || reservoir.current < 1} onClick={() => {
                              if (!reservoir) return;
                              onReservoirChange(reservoir.current - 1);
                              onRemoveEffectByName?.(signatureEffectName(spell));
                              setSignatureTechniqueResults((current) => ({ ...current, [spell.id]: `${spell.name} dismissed as a swift action. 1 arcane reservoir point spent.` }));
                            }}>Dismiss</button>}
                            {lineSpell && <button type="button" aria-label={`Cast ${spell.name} with Spell Bender`} disabled={!canUseSignatureTechnique} onClick={() => castSpell(`${spell.name}'s line bends up to 90 degrees at one chosen point. 1 arcane reservoir point spent.`)}>Bend line</button>}
                            {touchSpellCastButtons(spell, level, prepared > 0 && canCast)}
                            {spellstrikeEligible(spell) && <button type="button" aria-label={`Cast ${spell.name} with Spellstrike`} disabled={!canCast} onClick={() => useSpellstrike(spell, level)}>Spellstrike</button>}
                            {criticalStrikeEligible(spell) && <button type="button" aria-label={`Cast ${spell.name} with Critical Strike`} disabled={!canCast || !criticalStrikeResource || (criticalStrikeResource.maximum !== null && criticalStrikeResource.used >= criticalStrikeResource.maximum)} onClick={() => useCriticalStrike(spell, level)}>Critical Strike</button>}
                            {bondedObjectCastResource && bondedObjectCastEligible(spell, level) && <button type="button" aria-label={`Cast ${spell.name} with ${bondedObjectCastResource.label}`} disabled={!canAttemptCast(spell, noBondedSpellAugmentation) || (bondedObjectCastResource.maximum !== null && bondedObjectCastResource.used >= bondedObjectCastResource.maximum)} onClick={() => useBondedObjectCast(spell, level)}>{bondedObjectCastResource.label}</button>}
                            {conversionEligible && <button type="button" aria-label={`Cast ${spell.name} with ${preparedConversion!.label}`} title={conversionBlocked ? `Blocked while ${preparedConversion!.blockedByActiveEffectName} is active.` : preparedConversion!.restriction} disabled={!castingAllowed || conversionSourceLevel === undefined || conversionBlocked} onClick={castPreparedConversion}>{preparedConversion!.label}</button>}
                            {armamentRules && <div className="signature-techniques">
                              {maximumEnhancementBonus > baseEnhancementBonus && <label>Enhancement<select aria-label={`${spell.name} enhancement bonus`} value={armamentEnhancementBonus} onChange={(event) => setArmamentEnhancementBonuses((current) => ({ ...current, [spell.id]: Number(event.target.value) }))}>{Array.from({ length: maximumEnhancementBonus - baseEnhancementBonus + 1 }, (_, index) => baseEnhancementBonus + index).map((bonus) => <option key={bonus} value={bonus}>+{bonus}</option>)}</select></label>}
                              <fieldset><legend>Weapon properties</legend>{armamentRules.properties.map((property) => <label key={property.id} title={property.description}><input type="checkbox" checked={selectedArmamentPropertyIds.includes(property.id)} onChange={(event) => toggleArmamentProperty(property.id, event.target.checked)} />{property.label} (+{property.priceModifier})</label>)}</fieldset>
                              <small>{armamentConfigurationLegal ? `Requires a prepared ${levelLabel(armamentRequiredLevel!)} or higher spell.` : "Selected properties do not form a legal combination."}</small>
                              <button type="button" aria-label={`Cast ${spell.name} with ${armamentConversion!.label}`} disabled={!castingAllowed || armamentSourceLevel === undefined} onClick={castArmamentConversion}>{armamentConversion!.label}</button>
                            </div>}
                        {shareable && (
                          <button
                            type="button"
                            className="share-spell-button"
                            aria-label={`Share ${spell.name}`}
                            disabled={!canShare}
                            onClick={() => shareSpell(spell, level)}
                          >
                            Share
                          </button>
                        )}
                        {boostDescriptor && <>
                          <button type="button" className="descriptor-boost-button" aria-label={`Cast ${spell.name} with ${descriptorBoostRules!.label} caster level`} disabled={prepared === 0 || !canUseDescriptorBoost(spell, level) || !requiredSchoolPrepared(level)} onClick={() => useDescriptorBoost(spell, level, "casterLevel")}>+{descriptorBoostRules!.casterLevelBonus} CL</button>
                          <button type="button" className="descriptor-boost-button" aria-label={`Cast ${spell.name} with ${descriptorBoostRules!.label} save DC`} disabled={prepared === 0 || !canUseDescriptorBoost(spell, level) || !requiredSchoolPrepared(level)} onClick={() => useDescriptorBoost(spell, level, "saveDc")}>+{descriptorBoostRules!.saveDcBonus} DC</button>
                        </>}
                        {warpableSpell && <div className="signature-techniques">
                          {coneSpell && <label>Spellwarp mode<select aria-label={`${spell.name} Spellwarp mode`} value={warpMode} onChange={(event) => setSpellwarpModes((current) => ({ ...current, [spell.id]: event.target.value as "reduce" | "line" }))}><option value="reduce">Shorten cone</option><option value="line">Convert cone to line</option></select></label>}
                          {warpMode === "reduce" && <label>{coneSpell ? "Cone length" : "Area radius"}<input aria-label={`${spell.name} Spellwarp size`} type="number" min="5" max={maximumReducedDimension} step="5" value={warpSize} disabled={!reducibleArea} onChange={(event) => setSpellwarpSizes((current) => ({ ...current, [spell.id]: Math.max(5, Math.min(maximumReducedDimension, Math.round((Number(event.target.value) || 5) / 5) * 5)) }))} /> ft.</label>}
                          <button type="button" aria-label={`Cast ${spell.name} with Spellwarp`} disabled={!canUseSignatureTechnique || (warpMode === "reduce" && !reducibleArea)} onClick={() => castSpell(warpMode === "line" && coneSpell ? `${spell.name}'s cone becomes a line with length equal to its ${spell.range ?? "spell range"}. 1 arcane reservoir point spent.` : `${spell.name}'s ${coneSpell ? "cone length" : "area radius"} is reduced to ${warpSize} feet. 1 arcane reservoir point spent.`)}>Spellwarp</button>
                        </div>}
                        {signatureTechniqueResults[spell.id] && <output className="signature-technique-result" aria-label={`${spell.name} signature technique result`}>{signatureTechniqueResults[spell.id]}</output>}
                        <div className="spell-count">
                          <button
                            type="button"
                            aria-label={`Remove ${spell.name}`}
                            disabled={prepared === 0}
                            onClick={() =>
                              onPreparedSpellIdsChange(
                                preparedSpellIds.filter(
                                  (id, index) =>
                                    id !== spell.id ||
                                    index !==
                                      preparedSpellIds.lastIndexOf(spell.id),
                                ),
                              )
                            }
                          >
                            -
                          </button>
                          <output aria-label={`${spell.name} prepared`}>
                            {prepared}
                          </output>
                          <button
                            type="button"
                            aria-label={`Add ${spell.name}`}
                            disabled={full || conversionOnly || Boolean(onDemandCost) || Boolean(preparationBlockReason)}
                            onClick={() =>
                              onPreparedSpellIdsChange([
                                ...preparedSpellIds,
                                spell.id,
                              ])
                            }
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <SpellDetails
                        spell={spellAutomation?.improvedDivination && (spell.baseSpellId ?? spell.id) === "scrying" ? { ...spell, castingTime: "1 minute" } : spell}
                        silentCasting={silentCasting}
                        derivedDuration={automaticDuration ? {
                          label: spellAutomation!.automaticExtendDuration!.label,
                          value: automaticDuration,
                        } : null}
                      />
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}{visibleLimit < filteredSpells.length && <button type="button" className="spell-show-more" onClick={() => setVisibleLimit(current => current + 100)}>Show 100 more spells</button>}</>
      )}
    </section>
  );
}
