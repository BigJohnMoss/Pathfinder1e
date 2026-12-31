import { isResistEnergy, ResistEnergyCast, resistEnergySelfEffect } from "./resist-energy-cast";
import { hasteSelfCastEffect } from "./haste-effect";
import { useEffect, useMemo, useState } from "react";
import { spellHasSchool } from "../../../packages/engine/src/index.js";
import { spellSavingThrowDcText } from "./spell-saving-throw-dc";
import type { ActiveEffect, CharacterSpell, SpellModifierSummary } from "../../../packages/types/src/index.js";
import { SpellDetails } from "./spell-details";
import { useGrappleCasting, type GrappleCastingRules } from "./grapple-casting";
import { useRitualSpellFailure } from "./ritual-hex";
import { useDeafenedSpellFailure } from "./deafened-spell-failure";
import type { ConduitSpellcasting } from "./witch-conduit-surge";

import type { TouchSpellCasting, TouchSpellDelivery } from "./spirit-animal-casting";
import type { DimensionalTravel } from "./dimensional-waypoints";

import type { CrashingWavesCasting } from "./waves-crashing";
import type { SpellCastingEnhancement } from "./spell-casting-enhancement";
import { trackedRaptureTarget, type RaptureCasting } from "./witch-rapture";
import type { ReckoningCasting } from "./witch-reckoning";

type Spell = CharacterSpell;
type Slot = { level: number; base: number; bonus: number; count: number };
type KnownLimit = { level: number; count: number };
type SpellTraitBonuses = Record<string, { casterLevel: number; metamagicLevelAdjustment: number }>;
type SpellArchetypeBonuses = Record<string, SpellModifierSummary>;

const levelLabel = (level: number) => level === 0 ? "Cantrips" : `${level}${level === 1 ? "st" : level === 2 ? "nd" : level === 3 ? "rd" : "th"}-level`;

export function SpontaneousSpellbook({ spells, spellTraitBonuses = {}, spellArchetypeBonuses = {}, classId, className, casterLevel, castingAbilityName, slots, knownLimits, spellDcs, maximumSpellLevel, knownSpellIds, grantedSpellIds = [], grantedSpellLabel = classId === "witch" ? "Patron" : classId === "oracle" ? "Mystery" : "Bloodline", onKnownSpellIdsChange, slotUses, onSlotUsesChange, onRefreshDay, fixedSpellListTitle, arcaneSpellFailureChance = 0, silentCasting = false, grappleCasting, unconsciousFromNonlethal = false, onAddEffect, touchSpellCasting, spellCastRestriction, ritualSpellFailure = false, deafened = false, conduitSurge, onDimensionalTravel, crashingWaves, castingEnhancement, rapture, reckoning, onDivinationCast }: {
  spells: Spell[];
  spellTraitBonuses?: SpellTraitBonuses;
  spellArchetypeBonuses?: SpellArchetypeBonuses;
  classId: string;
  className: string;
  casterLevel?: number;
  castingAbilityName: string;
  slots: Slot[];
  knownLimits: KnownLimit[];
  spellDcs: Record<number, number>;
  maximumSpellLevel: number;
  knownSpellIds: string[];
  grantedSpellIds?: string[];
  grantedSpellLabel?: string;
  onKnownSpellIdsChange: (spellIds: string[]) => void;
  slotUses: Record<number, number>;
  onSlotUsesChange: (uses: Record<number, number>) => void;
  onRefreshDay?: () => void;
  fixedSpellListTitle?: string;
  arcaneSpellFailureChance?: number;
  ritualSpellFailure?: boolean;
  deafened?: boolean;
  silentCasting?: boolean;
  grappleCasting?: GrappleCastingRules;
  unconsciousFromNonlethal?: boolean;
  spellCastRestriction?: (spell: Spell) => string | undefined;
  onAddEffect?: (effect: ActiveEffect) => void;
  touchSpellCasting?: TouchSpellCasting;
  conduitSurge?: ConduitSpellcasting;
  onDimensionalTravel?: DimensionalTravel;
  crashingWaves?: CrashingWavesCasting;
  castingEnhancement?: SpellCastingEnhancement;
  rapture?: RaptureCasting;
  reckoning?: ReckoningCasting;
  onDivinationCast?: (spell: Spell, level: number) => void;
}) {
  const [query, setQuery] = useState("");
  const [levelFilter, setLevelFilter] = useState(String(maximumSpellLevel));
  const [visibleLimit, setVisibleLimit] = useState(250);
  const [arcaneSpellFailureResult, setArcaneSpellFailureResult] = useState("");
  const grapple = useGrappleCasting(grappleCasting);
  const ritualFailure = useRitualSpellFailure(ritualSpellFailure);
  const deafenedFailure = useDeafenedSpellFailure(deafened && !silentCasting);
  const canAttemptCast = (spell: Spell) => !unconsciousFromNonlethal && grapple.canAttempt(spell) && !spellCastRestriction?.(spell);
  useEffect(() => setLevelFilter(String(maximumSpellLevel)), [maximumSpellLevel]);

  const granted = useMemo(() => new Set(grantedSpellIds), [grantedSpellIds]);
  const knownCount = (level: number) => knownSpellIds.filter((id) => spells.find((spell) => spell.id === id)?.levelByClass[classId] === level).length;
  const bonusKnown = (level: number) => {
    const grantedAtLevel = spells.filter((spell) => granted.has(spell.id) && spell.levelByClass[classId] === level);
    if (!grantedAtLevel.length) return "";
    const labels = new Set(grantedAtLevel.map((spell) => spell.bonusSpellSource ?? grantedSpellLabel));
    const label = labels.size === 1 ? grantedAtLevel[0].bonusSpellSource ?? grantedSpellLabel.toLowerCase() : "bonus";
    return ` + ${grantedAtLevel.length} ${label}`;
  };
  const limitFor = (level: number) => knownLimits.find((entry) => entry.level === level)?.count ?? 0;
  const remainingSlots = (level: number) => { const slot = slots.find((entry) => entry.level === level); return slot ? Math.max(0, slot.count - (slotUses[level] ?? 0)) : Infinity; };
  const filteredSpells = useMemo(() => spells.filter((spell) => {
    const level = spell.levelByClass[classId];
    const matchesLevel = Boolean(fixedSpellListTitle) || Boolean(query) || levelFilter === "all" || level === Number(levelFilter);
    return matchesLevel && `${spell.name} ${spell.summary}`.toLowerCase().includes(query.trim().toLowerCase());
  }).sort((left, right) => Number(granted.has(right.id) || knownSpellIds.includes(right.id)) - Number(granted.has(left.id) || knownSpellIds.includes(left.id))), [classId, fixedSpellListTitle, granted, knownSpellIds, levelFilter, query, spells]);
  const groupedSpells = useMemo(() => filteredSpells.slice(0, visibleLimit).reduce((groups, spell) => {
    const level = spell.levelByClass[classId];
    (groups[level] ??= []).push(spell);
    return groups;
  }, {} as Record<number, Spell[]>), [classId, filteredSpells, visibleLimit]);
  useEffect(() => setVisibleLimit(250), [query, levelFilter, classId]);

  const castSpell = (spell: Spell, level: number, effect?: ActiveEffect, delivery?: TouchSpellDelivery) => {
    const bonus = delivery ? delivery.casterLevelBonus(spell) : 0;
    if (!canAttemptCast(spell) || bonus === undefined) return;
    deafenedFailure.clear();
    if (level > 0) onSlotUsesChange({ ...slotUses, [level]: (slotUses[level] ?? 0) + 1 });
    const traitBonus = spellTraitBonuses[spell.baseSpellId ?? spell.id]?.casterLevel ?? 0;
    const archetypeBonus = spellArchetypeBonuses[spell.id];
    const saveDc = (spellDcs[level] ?? 10) + (archetypeBonus?.saveDc ?? 0) + (castingEnhancement?.saveDcBonus?.(spell) ?? 0);
    const casterLevelAdjustment = traitBonus + (archetypeBonus?.casterLevel ?? 0) + bonus + (conduitSurge?.casterLevelBonus ?? 0) + (crashingWaves?.bonus(spell) ?? 0);
    const effectiveCasterLevel = (casterLevel ?? 0) + casterLevelAdjustment;
    conduitSurge?.cast(spell, level, effectiveCasterLevel);
    if (!grapple.resolve(spell, level, casterLevelAdjustment + (archetypeBonus?.concentration ?? 0))) {
      setArcaneSpellFailureResult("");
      castingEnhancement?.onCast(spell, false, saveDc);
      return;
    }
    if (!ritualFailure.resolve(spell.name) || !deafenedFailure.resolve(spell)) {
      setArcaneSpellFailureResult("");
      castingEnhancement?.onCast(spell, false, saveDc);
      return;
    }
    if (arcaneSpellFailureChance > 0 && spell.components?.some((component) => component.split("/").includes("S"))) {
      const roll = Math.floor(Math.random() * 100) + 1;
      setArcaneSpellFailureResult(`${spell.name}: rolled ${roll} against ${arcaneSpellFailureChance}% arcane spell failure — ${roll > arcaneSpellFailureChance ? "spell cast" : "spell lost"}.`);
      if (roll <= arcaneSpellFailureChance) {
        castingEnhancement?.onCast(spell, false, saveDc);
        return;
      }
    } else setArcaneSpellFailureResult("");
    touchSpellCasting?.clearCharge();
    delivery?.holdCharge(spell, effectiveCasterLevel, saveDc);
    if (effect) onAddEffect?.(rapture?.extend(effect) ?? effect);
    onDimensionalTravel?.(spell, effectiveCasterLevel);
    crashingWaves?.onCast(spell, effectiveCasterLevel);
    castingEnhancement?.onCast(spell, true, saveDc);
    rapture?.record(spell, effectiveCasterLevel, trackedRaptureTarget(spell, Boolean(effect)));
    reckoning?.record(spell);
    if (onDivinationCast && spellHasSchool(spell, "divination")) onDivinationCast(spell, level);
  };

  return <section className="spell-panel" aria-label={fixedSpellListTitle}>
    {!fixedSpellListTitle && <p className="eyebrow">SPELLS KNOWN</p>}
    <h2>{fixedSpellListTitle ?? "Spontaneous spells"}</h2>
    {casterLevel !== undefined && <p><strong>Caster level:</strong> <output aria-label={`${className} caster level`}>{casterLevel}</output></p>}
    <p>{className} slots: {slots.length > 0 ? slots.map((slot) => `${remainingSlots(slot.level)}/${slot.count} ${levelLabel(slot.level)}${slot.bonus ? ` (${slot.base} base + ${slot.bonus} ${castingAbilityName})` : ""}`).join(", ") : "no leveled spell slots available"}.</p>
    {arcaneSpellFailureChance > 0 && <p role="status"><strong>Equipped arcane spell failure:</strong> {arcaneSpellFailureChance}% for spells with somatic components.</p>}
    {arcaneSpellFailureResult && <output aria-label="Arcane spell failure result">{arcaneSpellFailureResult}</output>}
    {grapple.controls}
    {conduitSurge?.panel}
    {conduitSurge?.feedback}
    {castingEnhancement?.panel}
    {ritualFailure.feedback}
    {deafenedFailure.feedback}
    {!fixedSpellListTitle && <><p>{knownLimits.map((limit) => `${knownCount(limit.level)}/${limit.count} known ${levelLabel(limit.level)}${bonusKnown(limit.level)}`).join(" · ")}</p>
    {onRefreshDay && <div className="spell-day-controls"><button type="button" onClick={onRefreshDay}>Refresh day</button></div>}
    <div className="spell-controls">
      <label>Search spells<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name or effect" /></label>
      <label>Spell level<select aria-label="Spell level filter" value={levelFilter} disabled={Boolean(query)} onChange={(event) => setLevelFilter(event.target.value)}><option value="all">All levels</option>{Array.from({ length: maximumSpellLevel + 1 }, (_, level) => <option key={level} value={level}>{levelLabel(level)}</option>)}</select></label>
    </div></>}
    {maximumSpellLevel === 0 && <p className="hint">Increase {castingAbilityName} to 11 or higher to cast 1st-level spells.</p>}
    {filteredSpells.length === 0 && (!fixedSpellListTitle || maximumSpellLevel > 0) ? <p className="hint">{fixedSpellListTitle ? "Choose a spirit in Features to see its spells." : "No spells match this search."}</p> : <>{Object.entries(groupedSpells).map(([rawLevel, spellsAtLevel]) => {
      const level = Number(rawLevel);
      return <section className="spell-level" key={level}>
        <h3>{levelLabel(level)} <small>{spellsAtLevel.length} spells</small></h3>
        <div className="spell-list">{spellsAtLevel.map((spell) => {
          const learned = knownSpellIds.includes(spell.id);
          const isGranted = granted.has(spell.id);
          const known = learned || isGranted;
          const full = knownCount(level) >= limitFor(level);
          const canCast = (level === 0 || remainingSlots(level) > 0) && canAttemptCast(spell);
          const traitBonus = spellTraitBonuses[spell.baseSpellId ?? spell.id];
          const effectiveCasterLevel = (casterLevel ?? 0) + (traitBonus?.casterLevel ?? 0) + (spellArchetypeBonuses[spell.id]?.casterLevel ?? 0) + (conduitSurge?.casterLevelBonus ?? 0) + (crashingWaves?.bonus(spell) ?? 0);
          const effect = onAddEffect && hasteSelfCastEffect(spell, effectiveCasterLevel);
          return <article key={spell.id}>
            <div><strong>{spell.name}</strong><small>level {level} · {spellSavingThrowDcText(spellDcs[level] + (castingEnhancement?.saveDcBonus?.(spell) ?? 0), spellArchetypeBonuses[spell.id])} · {spell.summary}{traitBonus?.casterLevel ? ` · trait: +${traitBonus.casterLevel} caster level` : ""}{traitBonus?.metamagicLevelAdjustment ? ` · trait: ${traitBonus.metamagicLevelAdjustment} metamagic level adjustment` : ""}{spellArchetypeBonuses[spell.id]?.sources.length ? ` · ${spellArchetypeBonuses[spell.id].sources.join("; ")}` : ""}</small></div>
            <div className="spell-actions">{onAddEffect && isResistEnergy(spell) ? <ResistEnergyCast fixedEnergy={spell.restrictedEnergyType} casterLevel={effectiveCasterLevel}
              disabled={!known || !canCast} onCast={(energy) => castSpell(spell, level, energy && resistEnergySelfEffect(energy, effectiveCasterLevel))} /> : <><button type="button" className="cast-spell-button" aria-label={effect ? "Cast Haste on others only" : `Cast ${spell.name}`} disabled={!known || !canCast} onClick={() => castSpell(spell, level)}>{effect ? "Cast (others only)" : "Cast"}</button>{effect && <button type="button" aria-label="Cast Haste including self" disabled={!known || !canCast} onClick={() => castSpell(spell, level, effect)}>Cast (include self)</button>}</>}
              {touchSpellCasting?.deliveries.map((delivery) => delivery.casterLevelBonus(spell) !== undefined && <button
                key={delivery.label} type="button" aria-label={delivery.accessibleLabel(spell)} disabled={!known || !canCast}
                onClick={() => castSpell(spell, level, undefined, delivery)}>{delivery.label}</button>)}{!fixedSpellListTitle && <div className="spell-selection-control"><button type="button" aria-label={`Forget ${spell.name}`} disabled={!learned || isGranted} onClick={() => onKnownSpellIdsChange(knownSpellIds.filter((id) => id !== spell.id))}>Forget</button><output aria-label={`${spell.name} known`}>{isGranted ? spell.bonusSpellSource ?? grantedSpellLabel : learned ? "Known" : "Unknown"}</output><button type="button" aria-label={`Learn ${spell.name}`} disabled={known || full} onClick={() => onKnownSpellIdsChange([...knownSpellIds, spell.id])}>Learn</button></div>}</div>
            {spellCastRestriction?.(spell) && <small>{spellCastRestriction(spell)}</small>}
            <SpellDetails spell={spell} silentCasting={silentCasting} />
          </article>;
        })}</div>
      </section>;
    })}{visibleLimit < filteredSpells.length && <button type="button" className="spell-show-more" onClick={() => setVisibleLimit(current => current + 100)}>Show 100 more spells</button>}</>}
  </section>;
}
