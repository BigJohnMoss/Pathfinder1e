import { useMemo, useState } from "react";
import printedSpellIds from "../../../packages/data/src/primal-warden-spells.json";
import { spellHasSchool, spellSaveDC } from "../../../packages/engine/src/index.js";
import type { ActiveEffect, CharacterSpell } from "../../../packages/types/src/index.js";
import { useGrappleCasting, type GrappleCastingRules } from "./grapple-casting";
import { hasteSelfCastEffect } from "./haste-effect";
import { useRitualSpellFailure } from "./ritual-hex";
import { SpellDetails } from "./spell-details";
import type { ConduitSpellcasting } from "./witch-conduit-surge";

export const unstableCastingFeatureId = "shaman-primal-warden-unstable-spirit-magic-1";
export const unstablePendingOptionId = "shaman-primal-warden-pending-spell";
export const unstableRerollMarkerId = "primal-warden-rerolled-this-round";

type PendingSpell = { slot: number; spellId: string; rerolled: boolean };
type SpiritSlot = { level: number; count: number };
type RerollResource = { remaining: number; maximum: number; usedThisRound: boolean; onUse: () => void };
const spellLevelFor = (slot: number) => Math.min(slot + 1, 9);
const ordinal = (level: number) => `${level}${({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[level] ?? "th"}`;
const idsBySpellLevel: Record<number, string[]> = printedSpellIds;

function readPending(value?: string): PendingSpell | undefined {
  if (!value) return undefined;
  const [slotText, spellId, rerolled] = value.split("|");
  const slot = Number(slotText);
  if (!Number.isInteger(slot) || slot < 1 || slot > 9 || !idsBySpellLevel[spellLevelFor(slot)]?.includes(spellId)) return undefined;
  return { slot, spellId, rerolled: rerolled === "1" };
}

import type { CrashingWavesCasting } from "./waves-crashing";
import type { SpellCastingEnhancement } from "./spell-casting-enhancement";
import { trackedRaptureTarget, type RaptureCasting } from "./witch-rapture";
import type { ReckoningCasting } from "./witch-reckoning";

export function UnstableSpiritMagic({ spells, slots, slotUses, onSpendSlot, pendingValue, onPendingChange, casterLevel, wisdom,
  grappleCasting, unconscious, spellCastRestriction, ritualSpellFailure, rerolls, onAddEffect, blockedReason, conduitSurge, crashingWaves, castingEnhancement, rapture, reckoning, onDivinationCast,
}: {
  spells: CharacterSpell[];
  slots: SpiritSlot[];
  slotUses: Record<number, number>;
  onSpendSlot: (level: number) => void;
  pendingValue?: string;
  onPendingChange: (value: string) => void;
  casterLevel: number;
  wisdom: number;
  grappleCasting?: GrappleCastingRules;
  unconscious: boolean;
  spellCastRestriction?: (spell: CharacterSpell) => string | undefined;
  conduitSurge?: ConduitSpellcasting;
  crashingWaves?: CrashingWavesCasting;
  castingEnhancement?: SpellCastingEnhancement;
  rapture?: RaptureCasting;
  reckoning?: ReckoningCasting;
  onDivinationCast?: (spell: CharacterSpell, level: number) => void;
  ritualSpellFailure: boolean;
  rerolls?: RerollResource;
  onAddEffect: (effect: ActiveEffect) => void;
  blockedReason?: string;
}) {
  const [result, setResult] = useState("");
  const grapple = useGrappleCasting(grappleCasting);
  const ritualFailure = useRitualSpellFailure(ritualSpellFailure);
  const spellsById = useMemo(() => new Map(spells.map((spell) => [spell.id, spell])), [spells]);
  const requested = readPending(pendingValue);
  const pending = requested && slots.some(({ level }) => level === requested.slot) ? requested : undefined;
  const spell = pending ? spellsById.get(pending.spellId) : undefined;
  const resolvedLevel = pending ? spellLevelFor(pending.slot) : 0;
  const casterLevelBoost = (pending?.slot === 9 ? 2 : 0) + (conduitSurge?.casterLevelBonus ?? 0) + (spell ? crashingWaves?.bonus(spell) ?? 0 : 0);
  const resolvedCasterLevel = casterLevel + casterLevelBoost;
  const spellBlockReason = spell && spellCastRestriction?.(spell);
  const saveDc = spellSaveDC(wisdom, resolvedLevel) + (spell ? castingEnhancement?.saveDcBonus?.(spell) ?? 0 : 0);
  const canReroll = Boolean(rerolls && rerolls.remaining > 0 && !rerolls.usedThisRound && pending && !pending.rerolled);
  const remainder = ({ level, count }: SpiritSlot) => Math.max(0, count - (slotUses[level] ?? 0));
  const canRoll = (slot: SpiritSlot) =>
    !pending && !unconscious && !blockedReason && wisdom >= 10 + slot.level && remainder(slot) > 0
    && idsBySpellLevel[spellLevelFor(slot.level)].every((id) => spellsById.has(id));
  const draw = (slot: number, rerolled: boolean) => {
    const pool = idsBySpellLevel[spellLevelFor(slot)];
    const id = pool[Math.floor(Math.random() * pool.length)];
    onPendingChange(`${slot}|${id}|${rerolled ? 1 : 0}`);
    setResult("");
  };
  const resolve = (includeSelf = false) => {
    if (!spell || unconscious || blockedReason || spellBlockReason || !grapple.canAttempt(spell)) return;
    onPendingChange("");
    conduitSurge?.cast(spell, resolvedLevel, resolvedCasterLevel);
    if (!grapple.resolve(spell, resolvedLevel, casterLevelBoost) || !ritualFailure.resolve(spell.name)) {
      setResult(`${spell.name} was lost. The Spirit Magic slot was spent.`);
      castingEnhancement?.onCast(spell, false, saveDc);
      return;
    }
    const haste = includeSelf ? hasteSelfCastEffect(spell, resolvedCasterLevel) : undefined;
    if (haste) onAddEffect(rapture?.extend(haste) ?? haste);
    crashingWaves?.onCast(spell, resolvedCasterLevel);
    castingEnhancement?.onCast(spell, true, saveDc);
    rapture?.record(spell, resolvedCasterLevel, trackedRaptureTarget(spell, includeSelf));
    reckoning?.record(spell);
    if (onDivinationCast && spellHasSchool(spell, "divination")) onDivinationCast(spell, resolvedLevel);
    setResult(`Cast ${spell.name} at caster level ${resolvedCasterLevel}.`);
  };
  return <section className="spell-panel" aria-label="Spirit Magic">
    <h2>Unstable Spirit Magic</h2>
    <p>Spend a Spirit Magic slot to roll a spell from the Advanced Class Guide. At 9th level, add 2 to caster level.</p>
    {blockedReason && <p role="status">{blockedReason}</p>}
    {grapple.controls}
    {ritualFailure.feedback}
    {rerolls && <p aria-label="Unstable Spirit Magic rerolls">{rerolls.remaining} of {rerolls.maximum} daily rerolls remaining
      {rerolls.usedThisRound ? " · used this round" : ""}</p>}
    {slots.length ? <ul>
      {slots.map((slot) => <li key={slot.level}>
        <button type="button" disabled={!canRoll(slot)} onClick={() => {
          if (!canRoll(slot)) return;
          onSpendSlot(slot.level);
          draw(slot.level, false);
        }}>Roll with a {ordinal(slot.level)}-level Spirit Magic slot</button>
        <span> {remainder(slot)}/{slot.count} remaining</span>
      </li>)}
    </ul> : <p>No Spirit Magic slots available.</p>}
    {pending && spell && <article className="archetype-spell-controls">
      <h3>{spell.name}</h3>
      <p>{ordinal(resolvedLevel)}-level spell · caster level {resolvedCasterLevel} · save DC {saveDc}</p>
      <p>{spell.summary}</p>
      {spell.castingTime && <p>Casting time {spell.castingTime}{spell.components?.length ? ` · ${spell.components.join(", ")}` : ""}</p>}
      <SpellDetails spell={spell} />
      {spellBlockReason && <p role="status">{spellBlockReason}</p>}
      {rerolls && <button type="button" disabled={!canReroll || unconscious || Boolean(blockedReason)} onClick={() => {
        if (!canReroll) return;
        rerolls.onUse();
        draw(pending.slot, true);
      }}>Reroll unstable spell (free action)</button>}
      <button type="button" disabled={unconscious || Boolean(blockedReason || spellBlockReason) || !grapple.canAttempt(spell)}
        onClick={() => resolve()}>Cast unstable spell</button>
      {spell.id === "haste" && <button type="button" disabled={unconscious || Boolean(blockedReason || spellBlockReason) || !grapple.canAttempt(spell)}
        onClick={() => resolve(true)}>Cast unstable Haste including self</button>}
      {(spellBlockReason || blockedReason || unconscious) && <button type="button" onClick={() => {
        onPendingChange("");
        setResult(`${spell.name} was lost. The Spirit Magic slot was spent.`);
      }}>Discard blocked spell</button>}
    </article>}
    {result && <output aria-label="Unstable Spirit Magic result" aria-live="polite">{result}</output>}
  </section>;
}
