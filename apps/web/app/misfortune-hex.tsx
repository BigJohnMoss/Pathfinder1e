import { useHexSaveDc } from "./hex-save-dc";
import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";
import { witchHexRange } from "./witch-scar-range";

type Caster = "Shaman" | "Witch";
export const misfortuneEffectPrefix = (caster: Caster) => `misfortune-${caster.toLowerCase()}-`;
const cooldownPrefix = "misfortune-hex-cooldown-";

export function MisfortuneHex({ caster, level, abilityModifier, effects, restriction, onEffectsChange }: {
  caster: Caster;
  level: number;
  abilityModifier: number;
  effects: ActiveEffect[];
  restriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [target, setTarget] = useState("");
  const [distance, setDistance] = useState("30");
  const [will, setWill] = useState("0");
  const [checkModifier, setCheckModifier] = useState("0");
  const [result, setResult] = useState("");
  const name = target.trim().replace(/\s+/g, " ");
  const maxRange = caster === "Witch" ? witchHexRange(effects, name, 30) : 30;
  const key = name.toLowerCase();
  const id = misfortuneEffectPrefix(caster) + key;
  const cooldown = cooldownPrefix + key;
  const locked = effects.some((effect) => effect.id === cooldown);
  const active = effects.find((effect) => effect.id === id);
  const dc = useHexSaveDc(caster, level, abilityModifier);
  const rounds = level >= 16 ? 3 : level >= 8 ? 2 : 1;
  const validNumber = (input: string) => Boolean(input.trim()) && Number.isInteger(Number(input)) && Math.abs(Number(input)) <= 99;
  const canUse = !restriction && !locked && Boolean(name && distance.trim()) && Number(distance) >= 0
    && Number(distance) <= maxRange && validNumber(will);
  const apply = () => {
    if (!canUse) return;
    const save = rollD20Check(Number(will));
    const succeeded = save.natural === 20 || (save.natural !== 1 && save.total >= dc);
    onEffectsChange((current) => {
      if (current.some((effect) => effect.id === cooldown)) return current;
      const dailyLock: ActiveEffect = {
        id: cooldown, name: `Misfortune cooldown · ${name}`, target: "enemy", bonus: 0,
        roundsRemaining: 1, daysRemaining: 1, description: "This creature cannot be targeted by Misfortune for 24 hours.",
      };
      const penalty: ActiveEffect = {
        id, name: `Misfortune · Roll twice · ${name}`, target: "enemy", bonus: 0, roundsRemaining: rounds,
        description: "Roll twice and use the worse result for attacks, saves, skill checks, and ability checks.",
      };
      return [...current, dailyLock, ...(succeeded ? [] : [penalty])].slice(-20);
    });
    setResult(`${name} · Will ${save.total} (rolled ${save.natural}) vs. DC ${dc}. ${succeeded
      ? "Misfortune negated." : `Misfortune lasts ${rounds} round${rounds === 1 ? "" : "s"}.`}`);
  };
  const roll = () => {
    if (!active || !validNumber(checkModifier)) return;
    const modifier = Number(checkModifier);
    const first = rollD20Check(modifier);
    const second = rollD20Check(modifier);
    const worse = first.natural <= second.natural ? first : second;
    setResult(`${name} rolled ${first.natural} and ${second.natural}. Use the ${worse.natural} for a total of ${worse.total}.`);
  };
  return <section className="class-options" aria-label={`${caster} Misfortune`}>
    <article>
      <h3>Misfortune</h3>
      <p>Standard action · one creature within {maxRange} feet · Will DC {dc} negates</p>
      <label>Misfortune target<input maxLength={54} value={target} onChange={(event) => {
        setTarget(event.target.value);
        setResult("");
      }} /></label>
      <label>Target distance in feet<input type="number" min="0" max={maxRange} value={distance} onChange={(event) => setDistance(event.target.value)} /></label>
      <label>Target Will save modifier<input type="number" min="-99" max="99" value={will} onChange={(event) => setWill(event.target.value)} /></label>
      <button type="button" disabled={!canUse} title={restriction} onClick={apply}>Use Misfortune</button>
      {locked && <p>This creature cannot be targeted again until 24 hours have elapsed.</p>}
      {active && <>
        <p>{active.roundsRemaining} round{active.roundsRemaining === 1 ? "" : "s"} of Misfortune remaining.</p>
        <label>Afflicted roll modifier<input type="number" min="-99" max="99" value={checkModifier} onChange={(event) => setCheckModifier(event.target.value)} /></label>
        <button type="button" disabled={!validNumber(checkModifier)} onClick={roll}>Roll twice for the target</button>
      </>}
      {result && <output aria-label="Misfortune hex result">{result}</output>}
    </article>
  </section>;
}
