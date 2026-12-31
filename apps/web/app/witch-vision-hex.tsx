import { useHexSaveDc } from "./hex-save-dc";
import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

const visionPrefix = "witch-vision-pending-";
const visionNamePrefix = "Vision · ";
const normalizeName = (value: string) => value.trim().replace(/\s+/g, " ");

export function WitchVisionHex({ level, intelligenceModifier, characterName, effects, restriction, onEffectsChange }: {
  level: number;
  intelligenceModifier: number;
  characterName: string;
  effects: ActiveEffect[];
  restriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [target, setTarget] = useState("");
  const [vision, setVision] = useState("");
  const [contact, setContact] = useState(false);
  const [willing, setWilling] = useState(true);
  const [willInput, setWillInput] = useState("0");
  const [result, setResult] = useState("");
  const name = normalizeName(target);
  const key = name.toLowerCase();
  const id = visionPrefix + key;
  const dc = useHexSaveDc("Witch", level, intelligenceModifier);
  const active = effects.filter((entry) => entry.id.startsWith(visionPrefix));
  const pending = active.some((entry) => entry.id === id);
  const self = key === "self" || key === "your character" || key === normalizeName(characterName).toLowerCase();
  const modifier = Number(willInput);
  const validSave = Boolean(willInput.trim()) && Number.isInteger(modifier) && Math.abs(modifier) <= 99;
  const canUse = !restriction && Boolean(name) && !self && !pending && contact && (willing || validSave);
  const use = () => {
    if (!canUse) return;
    const save = willing ? undefined : rollD20Check(modifier);
    const saveText = save ? `Will ${save.total} (rolled ${save.natural}) vs. DC ${dc}. ` : "";
    if (save && (save.natural === 20 || (save.natural !== 1 && save.total >= dc))) {
      setResult(`${name} · ${saveText}Vision negated.`);
      setContact(false);
      return;
    }
    const effect: ActiveEffect = {
      id, name: visionNamePrefix + name, target: "allies", bonus: 0, roundsRemaining: 1, untilEnded: true,
      description: vision.trim() || "A possible future remains unresolved.",
    };
    onEffectsChange((current) => current.some((entry) => entry.id === id) ? current : [...current, effect].slice(-20));
    setResult(`${saveText}${name} receives a glimpse of a possible future.`);
    setContact(false);
    setVision("");
  };
  const settle = (effect: ActiveEffect, outcome: string) => {
    onEffectsChange((current) => current.filter((entry) => entry.id !== effect.id));
    setResult(`${effect.name.slice(visionNamePrefix.length)} · Vision ${outcome}.`);
  };

  return <section className="class-options" aria-label="Witch Vision">
    <article>
      <h3>Vision</h3>
      <p>One minute of continuous contact · Will DC {dc} negates for an unwilling creature</p>
      <p>The GM determines a possible event, usually within a year. That creature can receive another vision once it occurs or is prevented.</p>
      <label>Vision recipient<input maxLength={54} value={target} onChange={(event) => {
        setTarget(event.target.value);
        setContact(false);
        setVision("");
        setResult("");
      }} /></label>
      <label>Vision details<textarea value={vision} maxLength={240} onChange={(event) => setVision(event.target.value)} /></label>
      <label><input type="checkbox" checked={contact} onChange={(event) => setContact(event.target.checked)} />
        I remained in contact with this creature for one minute</label>
      <label><input type="checkbox" checked={willing} onChange={(event) => setWilling(event.target.checked)} /> Willing recipient</label>
      {!willing && <label>Target Will save modifier<input type="number" min="-99" max="99" value={willInput}
        onChange={(event) => setWillInput(event.target.value)} /></label>}
      <button type="button" disabled={!canUse} title={restriction} onClick={use}>Grant Vision</button>
      {name && self && <p>Choose another creature.</p>}
      {pending && <p>This creature already has an unresolved vision.</p>}
      {result && <output aria-label="Vision result">{result}</output>}
      {active.length > 0 && <ul aria-label="Unresolved visions">{active.map((effect) => {
        const recipient = effect.name.slice(visionNamePrefix.length);
        return <li key={effect.id}>
          <strong>{recipient}</strong> · {effect.description}
          <button type="button" onClick={() => settle(effect, "came to pass")}>Record vision came to pass for {recipient}</button>
          <button type="button" onClick={() => settle(effect, "was prevented")}>Record vision prevented for {recipient}</button>
        </li>;
      })}</ul>}
    </article>
  </section>;
}
