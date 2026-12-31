import { useHexSaveDc } from "./hex-save-dc";
import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check, rollDice } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";
import { witchHexRange } from "./witch-scar-range";

const prefix = "witch-nightmares-active-";
const restPrefix = "witch-nightmares-rest-";
const label = "Nightmares · ";
const knowledge = [
  ["None", 10], ["Secondhand", 5], ["Firsthand", 0], ["Familiar", -5],
] as const;
const connections = [
  ["None", 0], ["Likeness or picture", -2], ["Possession or garment", -4], ["Hair, nail, or other body part", -10],
] as const;

const targetName = (effect: ActiveEffect) => effect.name.slice(label.length);
function validSave(text: string) {
  const modifier = Number(text);
  return Boolean(text.trim()) && Number.isInteger(modifier) && modifier >= -99 && modifier <= 99;
}

const succeeds = (save: { natural: number; total: number }, dc: number) =>
  save.natural === 20 || (save.natural !== 1 && save.total >= dc);

export function NightmaresHex({ level, intelligenceModifier, effects, restriction, onEffectsChange }: {
  level: number;
  intelligenceModifier: number;
  effects: ActiveEffect[];
  restriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [target, setTarget] = useState("");
  const [distance, setDistance] = useState("60");
  const [will, setWill] = useState("0");
  const [immune, setImmune] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const [restWill, setRestWill] = useState("0");
  const [familiarity, setFamiliarity] = useState("0");
  const [link, setLink] = useState("0");
  const [result, setResult] = useState("");
  const name = target.trim().replace(/\s+/g, " ");
  const maxRange = witchHexRange(effects, name, 60);
  const id = prefix + name.toLowerCase();
  const feet = Number(distance);
  const dc = useHexSaveDc("Witch", level, intelligenceModifier);
  const active = effects.filter(({ id: effectId }) => effectId.startsWith(prefix));
  const selected = active.find(({ id: effectId }) => effectId === selectedId) ?? active[0];
  const restId = restPrefix + (selected ? targetName(selected).toLowerCase() : "");
  const resolvedRest = effects.find(({ id: effectId }) => effectId === restId);
  const restDc = selected?.nightmaresDc ?? dc;
  const hasHex = active.some(({ id: effectId }) => effectId === id);
  const canHex = !restriction && name && distance.trim() && feet >= 0 && feet <= maxRange && validSave(will) && !immune && !hasHex;
  const canRest = !resolvedRest && validSave(restWill) && (familiarity !== "10" || link !== "0");

  const apply = () => {
    if (!canHex) return;
    const save = rollD20Check(Number(will));
    const negated = succeeds(save, dc);
    if (!negated) {
      const effect: ActiveEffect = {
        id, name: label + name, target: "enemy", bonus: 0, roundsRemaining: 1, untilEnded: true,
        description: "Makes a Will save each night when attempting to rest.", nightmaresDc: dc,
      };
      onEffectsChange((current) => current.some(({ id: effectId }) => effectId === id) ? current : [...current, effect].slice(-20));
      setSelectedId(id);
    }
    setResult(`${name} · Will ${save.total} (rolled ${save.natural}) vs. DC ${dc}. ${negated ? "Negates Nightmares." : "Nightmares take hold."}`);
  };

  const rest = (entry: ActiveEffect) => {
    if (!canRest) return;
    const adjustment = Number(familiarity) + Number(link);
    const save = rollD20Check(Number(restWill) + adjustment);
    const negated = succeeds(save, restDc);
    const description = negated ? "Rest completed this night." :
      `Cannot rest. Takes ${rollDice(1, 10, 0).total} damage, is fatigued, and can’t regain arcane spells for 24 hours.`;
    const effect: ActiveEffect = {
      id: restId, name: `Nightmares rest · ${targetName(entry)}`, target: "enemy", bonus: 0,
      roundsRemaining: 1, daysRemaining: 1, description,
    };
    onEffectsChange((current) => current.some(({ id: effectId }) => effectId === restId) ? current : [...current, effect].slice(-20));
    setResult(`${targetName(entry)} · Will ${save.total} (rolled ${save.natural}${adjustment ? `, ${adjustment > 0 ? "+" : ""}${adjustment} from knowledge and connection` : ""}) vs. DC ${restDc}. ${description}`);
  };

  return <section className="class-options" aria-label="Witch Nightmares">
    <article>
      <h3>Nightmares</h3>
      <p>Standard action · {maxRange} feet · Will DC {dc} negates</p>
      <label>Nightmares target<input value={target} maxLength={54} onChange={(event) => {
        setTarget(event.target.value);
        setImmune(false);
        setResult("");
      }} /></label>
      <label>Distance in feet<input type="number" min="0" max={maxRange} value={distance} onChange={(event) => setDistance(event.target.value)} /></label>
      <label>Target Will save modifier<input type="number" min="-99" max="99" value={will} onChange={(event) => setWill(event.target.value)} /></label>
      <label><input type="checkbox" checked={immune} onChange={(event) => setImmune(event.target.checked)} />
        Target cannot sleep or dream, or is immune to mind-affecting effects</label>
      <button type="button" disabled={!canHex} title={restriction} onClick={apply}>Use Nightmares</button>
      {hasHex && <p>This creature’s recurring Nightmares are already tracked.</p>}
      {selected && <fieldset>
        <legend>Nightly rest</legend>
        <label>Affected creature<select value={selected.id} onChange={(event) => {
          setSelectedId(event.target.value);
          setFamiliarity("0");
          setLink("0");
          setResult("");
        }}>{active.map((entry) => <option value={entry.id} key={entry.id}>{targetName(entry)}</option>)}</select></label>
        <p>Nightly Will save DC {restDc}</p>
        <label>Nightly Will save modifier<input type="number" min="-99" max="99" value={restWill} onChange={(event) => setRestWill(event.target.value)} /></label>
        <label>Knowledge of the subject<select value={familiarity} onChange={(event) => setFamiliarity(event.target.value)}>
          {knowledge.map(([name, value]) => <option key={value} value={value}>{name} ({value > 0 ? "+" : ""}{value})</option>)}
        </select></label>
        <label>Connection to the subject<select value={link} onChange={(event) => setLink(event.target.value)}>
          {connections.map(([name, value]) => <option key={value} value={value}>{name} ({value})</option>)}
        </select></label>
        {familiarity === "10" && link === "0" && <p>A connection is required when the witch has no knowledge of the subject.</p>}
        <button type="button" disabled={!canRest} onClick={() => rest(selected)}>Resolve nightly rest</button>
        {resolvedRest && <output aria-label="Nightmares rest status">{resolvedRest.description}</output>}
        <button type="button" onClick={() => {
          onEffectsChange((current) => current.filter(({ id: effectId }) => effectId !== selected.id));
          setResult(`Stopped tracking Nightmares for ${targetName(selected)}.`);
        }}>End tracked Nightmares</button>
      </fieldset>}
      {result && <output aria-label="Nightmares result">{result}</output>}
    </article>
  </section>;
}
