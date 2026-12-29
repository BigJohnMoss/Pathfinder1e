import { useState, type Dispatch, type SetStateAction } from "react";
import { resolveAttackRoll, rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

type EffectSetter = Dispatch<SetStateAction<ActiveEffect[]>>;
const valid = (input: string, minimum: number, maximum: number) =>
  Boolean(input.trim()) && Number.isInteger(Number(input)) && Number(input) >= minimum && Number(input) <= maximum;
const nameKey = (name: string) => name.trim().replace(/\s+/g, " ");
export const feralSpeechId = "witch-feral-speech";
const factions = ["Amphibians", "Birds", "Fish", "Mammals", "Reptiles", "Vermin"];

export function FeralSpeechHex({ level, casterLevel, effect, restriction, onEffectsChange }: {
  level: number; casterLevel: number; effect?: ActiveEffect; restriction?: string; onEffectsChange: EffectSetter;
}) {
  const [kind, setKind] = useState("");
  return <section className="class-options" aria-label="Witch Feral Speech">
    <article>
      <h3>Feral Speech</h3>
      <p>Standard action · one kind of creature within speaking distance · {casterLevel} minutes</p>
      <label>Creatures to speak with<select value={kind} onChange={(event) => setKind(event.target.value)}>
        <option value="">Choose one kind</option>{factions.slice(0, level >= 12 ? 6 : 5).map((value) => <option key={value}>{value}</option>)}
      </select></label>
      <button type="button" disabled={!kind || Boolean(restriction) || casterLevel < 1} title={restriction} onClick={() =>
        onEffectsChange((current) => [...current.filter(({ id }) => id !== feralSpeechId), {
          id: feralSpeechId, name: `Feral Speech · ${kind}`, target: "self" as const, bonus: 0, roundsRemaining: casterLevel * 10,
          description: "You can speak with and understand these creatures. Their attitude remains unchanged.",
        }].slice(-20))}>Use Feral Speech</button>
      {effect && <output aria-label="Feral Speech status">{effect.name} · {effect.roundsRemaining} rounds remaining</output>}
    </article>
  </section>;
}

const scarPrefix = "witch-scar-active-";
export const scarHexTargets = (effects: ActiveEffect[]) => effects.filter(({ id }) => id.startsWith(scarPrefix));

export function ScarHex({ level, intelligenceModifier, touchModifier, effects, restriction, onEffectsChange }: {
  level: number; intelligenceModifier: number; touchModifier: number; effects: ActiveEffect[];
  restriction?: string; onEffectsChange: EffectSetter;
}) {
  const [target, setTarget] = useState("");
  const [design, setDesign] = useState("");
  const [consent, setConsent] = useState(false);
  const [touchAc, setTouchAc] = useState("10");
  const [will, setWill] = useState("0");
  const [selectedId, setSelectedId] = useState("");
  const [result, setResult] = useState("");
  const name = nameKey(target);
  const id = scarPrefix + name.toLowerCase();
  const dc = 10 + Math.floor(level / 2) + intelligenceModifier;
  const scars = scarHexTargets(effects);
  const maximum = Math.max(0, intelligenceModifier);
  const selected = scars.find((entry) => entry.id === selectedId) ?? scars[0];
  const canUse = !restriction && name && design.trim() && scars.length < maximum && !scars.some((entry) => entry.id === id)
    && valid(will, -99, 99) && (consent || valid(touchAc, 1, 999));
  const scar = () => {
    if (!canUse) return;
    if (!consent) {
      const touch = rollD20Check(touchModifier);
      if (!resolveAttackRoll(touch, Number(touchAc)).hit) {
        setResult(`${name} · Touch ${touch.total} vs. AC ${touchAc}. Misses.`);
        return;
      }
    }
    const save = rollD20Check(Number(will));
    const negated = save.natural === 20 || save.natural !== 1 && save.total >= dc;
    if (!negated) {
      const effect: ActiveEffect = {
        id, name, target: "enemy", bonus: 0, roundsRemaining: 1, untilEnded: true,
        description: `Scar · ${design.trim()}.`,
      };
      onEffectsChange((current) => current.some((entry) => entry.id === id) ? current : [...current, effect].slice(-20));
      setSelectedId(id);
    }
    setResult(`${name} · Will ${save.total} (rolled ${save.natural}) vs. DC ${dc}. ${negated ? "Negates Scar." : "Scar takes hold."}`);
  };

  return <section className="class-options" aria-label="Witch Scar">
    <article>
      <h3>Scar</h3>
      <p>Standard action · touch · Will DC {dc} · {scars.length}/{maximum} supernatural scars maintained</p>
      <label>Scar target<input value={target} maxLength={54} onChange={(event) => {
        setTarget(event.target.value);
        setConsent(false);
      }} /></label>
      <label>Scar design<input value={design} maxLength={150} onChange={(event) => setDesign(event.target.value)} /></label>
      <label><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} /> Target permits the touch</label>
      {!consent && <label>Target touch AC<input type="number" min="1" max="999" value={touchAc} onChange={(event) => setTouchAc(event.target.value)} /></label>}
      <label>Target Will save modifier<input type="number" min="-99" max="99" value={will} onChange={(event) => setWill(event.target.value)} /></label>
      <button type="button" disabled={!canUse} title={restriction} onClick={scar}>Use Scar</button>
      {selected && <fieldset>
        <legend>Active marks</legend>
        <label>Scarred creature<select value={selected.id} onChange={(event) => setSelectedId(event.target.value)}>
          {scars.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
        </select></label>
        <output aria-label="Scar status">{selected.name} · {selected.description}</output>
        <p>Persists across disguise and shapechanging. Your hexes can reach this creature at one mile. Use the body part connection for scrying.</p>
        <button type="button" disabled={Boolean(restriction)} title={restriction} onClick={() =>
          onEffectsChange((current) => current.filter(({ id }) => id !== selected.id))}>Withdraw scar (move action)</button>
        <button type="button" onClick={() => onEffectsChange((current) => current.filter(({ id }) => id !== selected.id))}>
          Record curse removal</button>
      </fieldset>}
      {result && <output aria-label="Scar result">{result}</output>}
    </article>
  </section>;
}

const unnervePrefix = "witch-unnerve-beasts-";
export const isUnnervedBeasts = ({ id }: ActiveEffect) => id.startsWith(unnervePrefix + "active-");

export function UnnerveBeastsHex({ level, intelligenceModifier, effects, restriction, onEffectsChange }: {
  level: number; intelligenceModifier: number; effects: ActiveEffect[]; restriction?: string; onEffectsChange: EffectSetter;
}) {
  const [target, setTarget] = useState("");
  const [will, setWill] = useState("0");
  const [result, setResult] = useState("");
  const name = nameKey(target);
  const key = name.toLowerCase();
  const id = unnervePrefix + "active-" + key;
  const lockId = unnervePrefix + "limit-" + key;
  const duration = Math.max(0, intelligenceModifier);
  const dc = 10 + Math.floor(level / 2) + intelligenceModifier;
  const active = effects.filter(isUnnervedBeasts);
  const blocked = effects.some(({ id: effectId }) => effectId === lockId);
  const canUse = !restriction && name && duration > 0 && !blocked && !active.some((effect) => effect.id === id) && valid(will, -99, 99);

  return <section className="class-options" aria-label="Witch Unnerve Beasts">
    <article>
      <h3>Unnerve Beasts</h3>
      <p>Standard action · Will DC {dc} negates · {duration} hours</p>
      <label>Unnerve Beasts target<input value={target} maxLength={50} onChange={(event) => {
        setTarget(event.target.value);
        setResult("");
      }} /></label>
      <label>Target Will save modifier<input type="number" min="-99" max="99" value={will} onChange={(event) => setWill(event.target.value)} /></label>
      <button type="button" disabled={!canUse} title={restriction} onClick={() => {
        if (!canUse) return;
        const save = rollD20Check(Number(will));
        const negated = save.natural === 20 || save.natural !== 1 && save.total >= dc;
        const effect: ActiveEffect = negated ? {
          id: lockId, name: `Unnerve Beasts immunity · ${name}`, target: "enemy", bonus: 0, roundsRemaining: 1, daysRemaining: 1,
          description: "Immune for 24 hours after a successful save.",
        } : {
          id, name, target: "enemy", bonus: 0, roundsRemaining: duration * 600,
          description: "Animals susceptible to mind-affecting charms react with distress or aggression.",
        };
        onEffectsChange((current) => current.some((entry) => entry.id === effect.id) ? current : [...current, effect].slice(-20));
        setResult(`${name} · Will ${save.total} (rolled ${save.natural}) vs. DC ${dc}. ${negated ? "Immune for 24 hours." : "Unnerve Beasts takes hold."}`);
      }}>Use Unnerve Beasts</button>
      {blocked && <p>This creature is immune today.</p>}
      {active.length > 0 && <ul aria-label="Unnerve Beasts effects">{active.map((entry) =>
        <li key={entry.id}>{entry.name} · {entry.roundsRemaining} rounds remaining · {entry.description}</li>)}</ul>}
      {result && <output aria-label="Unnerve Beasts result">{result}</output>}
    </article>
  </section>;
}
