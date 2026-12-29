import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";
import { scarredHexRange } from "./witch-scar-range";

type Caster = "Shaman" | "Witch";
export const fortuneEffectPrefix = (caster: Caster) => `fortune-hex-${caster.toLowerCase()}-`;
const cooldownPrefix = "fortune-hex-cooldown-";
export const selfFortune = (effects: ActiveEffect[]) => effects.find(({ id }) =>
  id === fortuneEffectPrefix("Shaman") + "self" || id === fortuneEffectPrefix("Witch") + "self");

export function rollFortune(modifier: number) {
  const first = rollD20Check(modifier);
  const second = rollD20Check(modifier);
  const better = first.natural >= second.natural ? first : second;
  return { ...better, rolls: [first.natural, second.natural] };
}

export const spendFortune = (effects: ActiveEffect[], id: string) =>
  effects.map((effect) => effect.id === id ? { ...effect, fortuneSpent: true as const } : effect);

export function FortuneHex({ caster, level, effects, restriction, onEffectsChange }: {
  caster: Caster;
  level: number;
  effects: ActiveEffect[];
  restriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [self, setSelf] = useState(false);
  const [target, setTarget] = useState("");
  const [distance, setDistance] = useState("30");
  const [modifierInput, setModifierInput] = useState("0");
  const [result, setResult] = useState("");
  const name = self ? "Your character" : target.trim().replace(/\s+/g, " ");
  const maxRange = caster === "Witch" ? scarredHexRange(effects, name, 30) : 30;
  const key = self ? "self" : "ally-" + name.toLowerCase();
  const id = fortuneEffectPrefix(caster) + key;
  const cooldown = cooldownPrefix + key;
  const active = effects.find((effect) => effect.id === id);
  const locked = effects.some((effect) => effect.id === cooldown);
  const rounds = level >= 16 ? 3 : level >= 8 ? 2 : 1;
  const allowedRange = self || Boolean(distance.trim()) && Number(distance) >= 0 && Number(distance) <= maxRange;
  const canGrant = !restriction && !locked && Boolean(name) && allowedRange;
  const modifier = Number(modifierInput);
  const canRoll = Boolean(active && !active.fortuneSpent && modifierInput.trim() && Number.isInteger(modifier) && Math.abs(modifier) <= 99);
  const grant = () => {
    if (!canGrant) return;
    const lock: ActiveEffect = {
      id: cooldown, name: `Fortune cooldown · ${name}`, target: self ? "self" : "allies",
      bonus: 0, roundsRemaining: 1, daysRemaining: 1, description: "Fortune can benefit this creature again after 24 hours.",
    };
    const effect: ActiveEffect = {
      id, name: `Fortune · Roll twice · ${name}`, target: self ? "self" : "allies", bonus: 0, roundsRemaining: rounds,
      description: "Choose before rolling. Once per round, roll twice and use the better result for an attack, save, skill, or ability check.",
    };
    onEffectsChange((current) => current.some(({ id }) => id === cooldown) ? current : [...current.filter((entry) => entry.id !== id), lock, effect].slice(-20));
    setResult(`${name} gains Fortune for ${rounds} round${rounds === 1 ? "" : "s"}.`);
  };
  const roll = () => {
    if (!canRoll) return;
    const better = rollFortune(modifier);
    onEffectsChange((current) => spendFortune(current, id));
    setResult(`${name} rolled ${better.rolls.join(" and ")}. Use the ${better.natural} for a total of ${better.total}.`);
  };
  return <section className="class-options" aria-label={`${caster} Fortune`}>
    <article>
      <h3>Fortune</h3>
      <p>Standard action · one creature within {maxRange} feet · once per round for {rounds} round{rounds === 1 ? "" : "s"}</p>
      <label><input type="checkbox" checked={self} onChange={(event) => {
        setSelf(event.target.checked);
        setResult("");
      }} /> Grant Fortune to yourself</label>
      {!self && <>
        <label>Fortune recipient<input maxLength={49} value={target} onChange={(event) => {
          setTarget(event.target.value);
          setResult("");
        }} /></label>
        <label>Recipient distance in feet<input type="number" min="0" max={maxRange} value={distance} onChange={(event) => setDistance(event.target.value)} /></label>
      </>}
      <button type="button" disabled={!canGrant} title={restriction} onClick={grant}>Grant Fortune</button>
      {locked && <p>This creature can benefit again after 24 hours.</p>}
      {active && <p>{active.roundsRemaining} round{active.roundsRemaining === 1 ? "" : "s"} of Fortune remaining.
        {active.fortuneSpent ? " Used this round." : ""}</p>}
      {active && !self && <>
        <label>Fortunate roll modifier<input type="number" min="-99" max="99" value={modifierInput}
          onChange={(event) => setModifierInput(event.target.value)} /></label>
        <button type="button" disabled={!canRoll} onClick={roll}>Roll twice for the recipient</button>
      </>}
      {result && <output aria-label="Fortune hex result">{result}</output>}
    </article>
  </section>;
}
