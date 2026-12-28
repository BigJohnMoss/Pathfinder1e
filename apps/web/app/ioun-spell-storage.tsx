import { useState } from "react";
import { spellcastingProgression } from "../../../packages/engine/src/index.js";
import type { ActiveEffect, CharacterSpell, EnergyType, StoredIounSpell } from "../../../packages/types/src/index.js";
import { classes } from "./character-catalogue";
import { concentrationCasterLevel } from "./grapple-casting";
import { hasteSelfCastEffect } from "./haste-effect";
import type { SpellStoringIounStone } from "./ioun-stones";
import { isResistEnergy, ResistEnergyCast, resistEnergySelfEffect } from "./resist-energy-cast";
import { useSpellCatalogue } from "./use-spell-catalogue";

const casterClasses = classes.filter(({ spellcasting }) => spellcasting && !["extracts", "formula"].includes(spellcasting.castingType));
const storageCost = (slotLevel: number) => Math.max(1, slotLevel);
const storedCasterLevel = (spell: CharacterSpell, classId: string) => {
  const characterClass = casterClasses.find(({ id }) => id === classId);
  const spellLevel = spell.levelByClass[classId];
  if (!characterClass || spellLevel === undefined) return;
  const classLevel = Array.from({ length: 20 }, (_, index) => index + 1).find((level) =>
    (spellcastingProgression(characterClass, level, { abilityScore: 19 })?.maximumSpellLevel ?? -1) >= spellLevel);
  return classLevel === undefined ? undefined : Math.max(1, concentrationCasterLevel(classId, classLevel));
};

function StoredSpellCast({ entry, spell, actor, blocked, onCast, onEmpty, onAddEffect }: {
  entry: StoredIounSpell;
  spell?: CharacterSpell;
  actor: "self" | "animal";
  blocked?: string;
  onCast: (name: string) => void;
  onEmpty: () => void;
  onAddEffect: (effect: ActiveEffect) => void;
}) {
  const casterLevel = spell && storedCasterLevel(spell, entry.classId);
  const time = spell?.castingTime;
  const activation = !time || /^(?:(?:1|one)\s+)?(?:free|swift|immediate)/i.test(time) ? "1 standard action" : time;
  const cast = (energy?: EnergyType) => {
    if (!spell || blocked || !casterLevel) return;
    const effect = actor === "self"
      ? energy ? resistEnergySelfEffect(energy, casterLevel) : hasteSelfCastEffect(spell, casterLevel)
      : undefined;
    if (effect) onAddEffect(effect);
    onCast(spell.name);
  };
  return <li>
    <strong>{spell?.name ?? entry.spellId}</strong>
    <p>{storageCost(entry.slotLevel)} stored level{storageCost(entry.slotLevel) === 1 ? "" : "s"}
      {casterLevel ? ` · caster level ${casterLevel} · ${activation}` : ""}</p>
    {spell && actor === "self" && isResistEnergy(spell)
      ? <ResistEnergyCast casterLevel={casterLevel ?? 0} disabled={Boolean(blocked || !casterLevel)} title={blocked} onCast={cast} />
      : <button type="button" disabled={Boolean(blocked || !casterLevel)} title={blocked} onClick={() => cast()}>
        Cast stored {spell?.name ?? entry.spellId}
      </button>}
    <button type="button" className="secondary-button" onClick={onEmpty}>Remove stored {spell?.name ?? entry.spellId}</button>
  </li>;
}

export function IounSpellStorage({ stones, shares, animalCanAct, restriction, longCastRestriction, onChange, onAddEffect }: {
  stones: SpellStoringIounStone[];
  shares: boolean;
  animalCanAct: boolean;
  restriction?: string;
  longCastRestriction?: string;
  onChange: (stone: SpellStoringIounStone, update: (stored: StoredIounSpell[]) => StoredIounSpell[]) => void;
  onAddEffect: (effect: ActiveEffect) => void;
}) {
  const { spells } = useSpellCatalogue(true);
  const [stoneKey, setStoneKey] = useState("");
  const [query, setQuery] = useState("");
  const [spellId, setSpellId] = useState("");
  const [sourceId, setSourceId] = useState("");
  const [slotChoice, setSlotChoice] = useState<number>();
  const [caster, setCaster] = useState<"self" | "animal">("self");
  const [result, setResult] = useState("");
  const stone = stones.find(({ key }) => key === stoneKey) ?? stones[0];
  if (!stone) return null;
  const foundSpell = spells.find(({ id }) => id === spellId);
  const sources = foundSpell ? casterClasses.filter(({ id }) => {
    const level = foundSpell.levelByClass[id];
    return level !== undefined && level >= 0 && level <= stone.capacity;
  }) : [];
  const source = sources.find(({ id }) => id === sourceId) ?? sources[0];
  const baseRank = foundSpell && source ? foundSpell.levelByClass[source.id] : undefined;
  const effectiveSlot = slotChoice ?? baseRank;
  const used = stone.stored.reduce((total, entry) => total + storageCost(entry.slotLevel), 0);
  const canRecord = baseRank !== undefined && effectiveSlot !== undefined && effectiveSlot >= baseRank
    && used + storageCost(effectiveSlot) <= stone.capacity;
  const actor = shares ? caster : stone.owner;
  const blocked = actor === "self" ? restriction : animalCanAct ? undefined : "Your spirit animal cannot act.";
  const filter = query.trim().toLowerCase();
  const spellOptions = filter.length < 2 ? [] : spells.filter((spell) => spell.name.toLowerCase().includes(filter)
    && casterClasses.some(({ id }) => (spell.levelByClass[id] ?? Infinity) <= stone.capacity)).slice(0, 60);
  const record = () => {
    if (!foundSpell || !source || effectiveSlot === undefined || !canRecord) return;
    onChange(stone, (stored) => [...stored, { spellId: foundSpell.id, classId: source.id, slotLevel: effectiveSlot }]);
    setResult(`Stored ${foundSpell.name}.`);
    setQuery("");
    setSpellId("");
    setSourceId("");
    setSlotChoice(undefined);
  };

  return <section className="class-options" aria-label="Ioun stone spell storage">
    <article>
      <h3>Ioun stone spell storage</h3>
      <label>Spell-storing stone<select value={stone.key} onChange={(event) => {
        setStoneKey(event.target.value);
        setResult("");
      }}>
        {stones.map(({ key, label }) => <option value={key} key={key}>{label}</option>)}
      </select></label>
      <p>{used}/{stone.capacity} spell levels stored.</p>
      <label>Find a spell that was cast into the stone<input type="search" value={query} onChange={(event) => {
        setQuery(event.target.value);
        setSpellId("");
        setSourceId("");
        setSlotChoice(undefined);
      }} /></label>
      {spellOptions.length > 0 && <label>Spell to store<select value={spellId} onChange={(event) => {
        setSpellId(event.target.value);
        setSourceId("");
        setSlotChoice(undefined);
      }}>
        <option value="">Choose a spell</option>
        {spellOptions.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
      </select></label>}
      {sources.length > 0 && <label>Source spell list<select value={source?.id ?? ""} onChange={(event) => {
        setSourceId(event.target.value);
        setSlotChoice(undefined);
      }}>
        {sources.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
      </select></label>}
      {baseRank !== undefined && <label>Slot level used<select value={effectiveSlot} onChange={(event) => setSlotChoice(Number(event.target.value))}>
        {Array.from({ length: stone.capacity - baseRank + 1 }, (_, step) => baseRank + step)
          .map((level) => <option key={level} value={level}>{level === 0 ? "0 (one storage level)" : level}</option>)}
      </select></label>}
      <button type="button" disabled={!canRecord} onClick={record}>Record spell cast into stone</button>
      {shares && <label>Use stored spell as<select value={actor} onChange={(event) => setCaster(event.target.value as "self" | "animal")}>
        <option value="self">Your character</option><option value="animal">Spirit animal</option>
      </select></label>}
      {stone.stored.length > 0 && <ul aria-label="Stored spells">{stone.stored.map((entry, index) => {
        const spell = spells.find(({ id }) => id === entry.spellId);
        const longCast = /full.round|\b(?:round|minute|hour|day)s?\b/i.test(spell?.castingTime ?? "");
        const remove = () => onChange(stone, (stored) => stored.filter((_, position) => position !== index));
        return <StoredSpellCast key={`${entry.classId}-${entry.spellId}-${index}`} entry={entry} spell={spell} actor={actor}
          blocked={blocked ?? (actor === "self" && longCast ? longCastRestriction : undefined)}
          onEmpty={() => { remove(); setResult(""); }} onAddEffect={onAddEffect}
          onCast={(name) => { remove(); setResult(`${name} released from the stone.`); }} />;
      })}</ul>}
      {result && <p role="status">{result}</p>}
    </article>
  </section>;
}
