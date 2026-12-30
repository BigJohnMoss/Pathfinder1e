import { useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { rollD20Check, spellHasSchool } from "../../../packages/engine/src/index.js";
import { roundsPerMinute } from "../../../packages/engine/src/resist-energy.js";
import type { ActiveEffect, CharacterSpell } from "../../../packages/types/src/index.js";

const storedId = "witch-jinx-eaten-spell";
const spentId = "witch-jinx-ate-this-round";
export const jinxEatingResourceId = "witchJinxEating";
const isEatenJinx = ({ id }: ActiveEffect) => id === storedId;
export const isJinxTrackingEffect = (effect: ActiveEffect) => isEatenJinx(effect) || effect.id === spentId;

const schools = ["abjuration", "conjuration", "divination", "enchantment", "evocation", "illusion", "necromancy", "transmutation", "universal"];
const normalizedName = (value: string) => value.trim().replace(/\s+/g, " ");

type Resource = { maximum: number | null; used: number; onUsedChange: (uses: number) => void };

export type JinxCasting = {
  inspect: (spell: CharacterSpell, spellLevel: number) => { bonus: number; preserveSlot: boolean };
  consume: (spell: CharacterSpell, spellLevel: number) => { bonus: number; preserveSlot: boolean };
  feedback: ReactNode;
};

export function useJinxEating({ level, resource, effects, restriction, onEffects, feast }: {
  level: number; resource?: Resource; effects: ActiveEffect[]; restriction?: string;
  onEffects: Dispatch<SetStateAction<ActiveEffect[]>>;
  feast?: { spells: CharacterSpell[]; witchSpells: CharacterSpell[]; maximumSpellLevel: number; intelligence: number;
    concentration: number; longRestriction?: string };
}) {
  const [name, setName] = useState("");
  const [school, setSchool] = useState("enchantment");
  const [rank, setRank] = useState("1");
  const [saved, setSaved] = useState(false);
  const [multiple, setMultiple] = useState(false);
  const [result, setResult] = useState("");
  const [feastModifier, setFeastModifier] = useState("0");
  if (!resource) return undefined;
  const stored = effects.find(isEatenJinx);
  const jinx = stored?.witchJinx;
  const remaining = Math.max(0, (resource.maximum ?? 0) - resource.used);
  const cost = multiple ? 2 : 1;
  const spellName = normalizedName(name);
  const validRank = Boolean(rank.trim()) && Number.isInteger(Number(rank)) && Number(rank) >= 0 && Number(rank) <= 9;
  const canEat = spellName && validRank && saved && !stored && !restriction && remaining >= cost && !effects.some(({ id }) => id === spentId);

  const eat = () => {
    if (!canEat) return;
    resource.onUsedChange(resource.used + cost);
    const effect: ActiveEffect = {
      id: storedId, name: "Eaten jinx · " + spellName, target: "self", bonus: 0, roundsRemaining: 60 * roundsPerMinute,
      description: `${school} spell level ${rank}. ${multiple ? "Other targets gain +2 on their saves." : "Use its energy with your next prepared spell."}`,
      witchJinx: { school, spellLevel: Number(rank) },
    };
    const spent: ActiveEffect = {
      id: spentId, name: "Jinx-Eating used", target: "self", bonus: 0, roundsRemaining: 1,
      description: "You used Jinx-Eating as an immediate action this round.",
    };
    onEffects((current) => [...current.filter((entry) => !isJinxTrackingEffect(entry)), effect, spent].slice(-20));
    setSaved(false);
    setResult(multiple ? "Other targets gain +2 on their saving throws." : "");
  };

  const inspect: JinxCasting["inspect"] = (spell, spellLevel) => {
    if (!jinx) return { bonus: 0, preserveSlot: false };
    const matches = spellHasSchool(spell, jinx.school);
    return { bonus: matches ? 2 : 1, preserveSlot: level >= 6 && matches && spellLevel <= jinx.spellLevel
      && (!spell.baseSpellId || spell.id === spell.baseSpellId) };
  };

  const consume: JinxCasting["consume"] = (spell, spellLevel) => {
    const boost = inspect(spell, spellLevel);
    if (!boost.bonus) return boost;
    onEffects((current) => current.filter((entry) => !isEatenJinx(entry)));
    setResult(`${spell.name} gains +${boost.bonus} caster level${boost.preserveSlot && spellLevel > 0 ? " and preserves the prepared slot" : ""}.`);
    return boost;
  };
  const storedName = stored?.name.slice("Eaten jinx · ".length) ?? "";
  const feastSpell = level >= 10 && jinx
    ? feast?.spells.find(({ name }) => name.toLowerCase() === storedName.toLowerCase()) : undefined;
  const needsFeastCheck = Boolean(feast && jinx && (jinx.spellLevel > feast.maximumSpellLevel
    || !feast.witchSpells.some(({ name }) => name.toLowerCase() === storedName.toLowerCase())));
  const extraConcentration = Number(feastModifier);
  const validFeastModifier = Boolean(feastModifier.trim()) && Number.isInteger(extraConcentration) && Math.abs(extraConcentration) <= 99;
  const feastRestriction = restriction ?? (feastSpell?.castingTime &&
    /full.round|^\s*(?:\d+|one)\s*(?:round|minute|hour|day)/i.test(feastSpell.castingTime) ? feast?.longRestriction : undefined);
  const castFeast = () => {
    if (!feast || level < 10 || !jinx || feastRestriction || (needsFeastCheck && !validFeastModifier)) return;
    onEffects((current) => current.filter((entry) => !isEatenJinx(entry)));
    let concentration = "";
    if (needsFeastCheck) {
      const roll = rollD20Check(feast.concentration + extraConcentration);
      const dc = 20 + jinx.spellLevel;
      concentration = `Concentration ${roll.total} (rolled ${roll.natural}) vs. DC ${dc}. `;
      if (roll.total < dc) {
        setResult(`${concentration}${storedName} was lost.`);
        return;
      }
    }
    setResult(`${concentration}Cast ${storedName} as a spell-like ability at caster level ${level} and save DC ${10 + jinx.spellLevel + feast.intelligence}.`);
  };
  const feedback = result && <output aria-label="Jinx-Eating result">{result}</output>;

  return {
    inspect, consume, feedback,
    panel: <section className="class-options" aria-label="Witch Jinx-Eating"><article>
      <h3>Jinx-Eating</h3>
      <output aria-label="Jinx-Eating remaining">{remaining} of {resource.maximum ?? 0} daily uses</output>
      <label>Hostile spell name<input value={name} maxLength={54} onChange={(event) => {
        setName(event.target.value);
        setSaved(false);
      }} /></label>
      <label>Hostile spell school<select value={school} onChange={(event) => setSchool(event.target.value)}>
        {schools.map((school) => <option value={school} key={school}>{school}</option>)}
      </select></label>
      <label>Hostile spell level<input type="number" min="0" max="9" value={rank} onChange={(event) => setRank(event.target.value)} /></label>
      <label><input type="checkbox" checked={saved} onChange={(event) => setSaved(event.target.checked)} />
        Your successful Fortitude or Will save negated this hostile spell</label>
      <label><input type="checkbox" checked={multiple} onChange={(event) => setMultiple(event.target.checked)} />
        Area or multiple targets (2 uses)</label>
      <button type="button" disabled={!canEat} title={restriction} onClick={eat}>Eat hostile spell (immediate action)</button>
      {stored && <output aria-label="Eaten spell">{stored.name} · {stored.roundsRemaining} rounds remaining</output>}
      {level >= 10 && jinx && feast && <fieldset>
        <legend>Jinx-Feast</legend>
        <p>Cast the stored spell as a spell-like ability or use the energy on your next prepared spell.</p>
        {needsFeastCheck && <label>Jinx-Feast circumstance modifier<input type="number" min="-99" max="99"
          value={feastModifier} onChange={(event) => setFeastModifier(event.target.value)} /></label>}
        <button type="button" disabled={Boolean(feastRestriction) || (needsFeastCheck && !validFeastModifier)}
          title={feastRestriction} onClick={castFeast}>Cast the eaten spell with Jinx-Feast</button>
      </fieldset>}
      {feedback}
    </article></section>,
  };
}
