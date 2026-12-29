import { useState, type Dispatch, type SetStateAction } from "react";
import { rollDice } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

const prefix = "witch-death-interrupted-soul-";
const lockPrefix = "witch-death-interrupted-limit-";
const label = "Sheltered soul · ";
export const isShelteredSoul = (effect: ActiveEffect) => effect.id.startsWith(prefix);

const normalizeName = (text: string) => text.trim().replace(/\s+/g, " ");
const valid = (input: string, minimum: number, maximum: number) =>
  Boolean(input.trim()) && Number.isInteger(Number(input)) && Number(input) >= minimum && Number(input) <= maximum;

export function DeathInterruptedHex({ level, casterLevel, familiarName, effects, restriction, onEffectsChange }: {
  level: number;
  casterLevel: number;
  familiarName?: string;
  effects: ActiveEffect[];
  restriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [target, setTarget] = useState("");
  const [remains, setRemains] = useState(false);
  const [familiar, setFamiliar] = useState(false);
  const [willing, setWilling] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const [distance, setDistance] = useState("300");
  const [hours, setHours] = useState("1");
  const [result, setResult] = useState("");
  const name = normalizeName(target);
  const key = name.toLowerCase();
  const id = prefix + key;
  const souls = effects.filter(isShelteredSoul);
  const selected = souls.find((effect) => effect.id === selectedId) ?? souls[0];
  const restored = effects.find((effect) => effect.id === lockPrefix + key);
  const canShelter = !restriction && name && remains && familiar && willing && !restored && !souls.some((effect) => effect.id === id);
  const canReturn = !restriction && valid(distance, 0, 99999);
  const shelter = () => {
    if (!canShelter) return;
    const effect: ActiveEffect = {
      id, name: label + name, target: "allies", bonus: 0, roundsRemaining: level * 600,
      description: "You can speak to the soul telepathically. The soul cannot take actions.",
    };
    onEffectsChange((current) => current.some((entry) => entry.id === id || entry.id === lockPrefix + key)
      ? current : [...current, effect].slice(-20));
    setSelectedId(id);
    setResult(`${name} may remain with your familiar for ${level} hours.`);
  };

  const restore = (effect: ActiveEffect) => {
    if (!canReturn) return;
    const recipient = effect.name.slice(label.length);
    const inRange = Number(distance) <= 300;
    const hp = inRange ? rollDice(5, 8, casterLevel).total : 0;
    const lock: ActiveEffect = {
      id: lockPrefix + recipient.toLowerCase(), name: `Death Interrupted · ${recipient}`, target: "allies", bonus: 0,
      roundsRemaining: 1, daysRemaining: 1, description: `Returned to life with ${hp} hit points. May benefit again after 24 hours.`,
    };
    onEffectsChange((current) => [...current.filter(({ id }) => id !== effect.id), ...(inRange ? [lock] : [])].slice(-20));
    setResult(inRange ? `${recipient} returns to life with ${hp} hit points.`
      : `${recipient} remains dead because the body is more than 300 feet away. The soul leaves the familiar.`);
  };

  return <section className="class-options" aria-label="Witch Death Interrupted">
    <article>
      <h3>Death Interrupted</h3>
      <p>Touch the remains with your familiar adjacent. Keep the soul for up to {level} hours, then restore it within 300 feet of its body.</p>
      <label>Deceased ally<input value={target} maxLength={54} onChange={(event) => {
        setTarget(event.target.value);
        setRemains(false);
        setFamiliar(false);
        setWilling(false);
        setResult("");
      }} /></label>
      <label><input type="checkbox" checked={remains} onChange={(event) => setRemains(event.target.checked)} /> Touching the ally’s remains</label>
      <label><input type="checkbox" checked={familiar} onChange={(event) => setFamiliar(event.target.checked)} />
        Your familiar{familiarName ? ` (${familiarName})` : ""} is adjacent</label>
      <label><input type="checkbox" checked={willing} onChange={(event) => setWilling(event.target.checked)} />
        The ally’s soul is free and willing to return</label>
      <button type="button" disabled={!canShelter} title={restriction} onClick={shelter}>Shelter the soul</button>
      {restored && <p>{restored.description}</p>}
      {selected && <fieldset>
        <legend>Sheltered souls</legend>
        <label>Sheltered ally<select value={selected.id} onChange={(event) => {
          setSelectedId(event.target.value);
          setResult("");
        }}>{souls.map(({ id, name }) => <option key={id} value={id}>{name.slice(label.length)}</option>)}</select></label>
        <output aria-label="Sheltered soul status">{selected.name} · {selected.roundsRemaining} rounds remaining</output>
        <p>You may speak to the sheltered soul telepathically.</p>
        <label>Distance to the body in feet<input type="number" min="0" max="99999" value={distance} onChange={(event) => setDistance(event.target.value)} /></label>
        <button type="button" disabled={!canReturn} title={restriction} onClick={() => restore(selected)}>Return ally to life</button>
        <label>Hours of shelter elapsed<input type="number" min="1" max="24" value={hours} onChange={(event) => setHours(event.target.value)} /></label>
        <button type="button" disabled={!valid(hours, 1, 24)} onClick={() => {
          const elapsed = Number(hours) * 600;
          const expired = souls.filter((effect) => effect.roundsRemaining <= elapsed).map(({ name }) => name.slice(label.length));
          onEffectsChange((current) => current.flatMap((effect) => !isShelteredSoul(effect) ? [effect]
            : effect.roundsRemaining > elapsed ? [{ ...effect, roundsRemaining: effect.roundsRemaining - elapsed }] : []));
          setResult(expired.length ? `The shelter expires for ${expired.join(", ")}. Those allies remain dead.` : "");
        }}>Advance shelter time</button>
      </fieldset>}
      {result && <output aria-label="Death Interrupted result">{result}</output>}
    </article>
  </section>;
}
