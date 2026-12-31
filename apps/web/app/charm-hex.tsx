import { useHexSaveDc } from "./hex-save-dc";
import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";
import { witchHexRange } from "./witch-scar-range";

type Caster = "Shaman" | "Witch";
const attitudes = ["Hostile", "Unfriendly", "Indifferent", "Friendly", "Helpful"];
export const charmEffectPrefix = (caster: Caster) => `charm-hex-${caster.toLowerCase()}-`;

export function CharmHex({ caster, level, abilityModifier, effects, restriction, onEffectsChange, minimumRounds = 0 }: {
  caster: Caster;
  level: number;
  abilityModifier: number;
  effects: ActiveEffect[];
  restriction?: string;
  minimumRounds?: number;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [target, setTarget] = useState("");
  const [creatureType, setCreatureType] = useState("humanoid");
  const [distance, setDistance] = useState("30");
  const [will, setWill] = useState("0");
  const [attitude, setAttitude] = useState(2);
  const [immune, setImmune] = useState(false);
  const [result, setResult] = useState("");
  const name = target.trim().replace(/\s+/g, " ");
  const maxRange = caster === "Witch" ? witchHexRange(effects, name, 30) : 30;
  const key = name.toLowerCase();
  const id = charmEffectPrefix(caster) + key;
  const cooldown = `charm-cooldown-${caster.toLowerCase()}-${key}`;
  const duration = Math.max(minimumRounds, abilityModifier);
  const dc = useHexSaveDc(caster, level, abilityModifier);
  const steps = level >= 8 ? 2 : 1;
  const active = effects.find((effect) => effect.id === id);
  const locked = effects.some((effect) => effect.id === cooldown);
  const inRange = Boolean(distance.trim()) && Number(distance) >= 0 && Number(distance) <= maxRange;
  const modifier = Number(will);
  const canUse = !restriction && !locked && Boolean(name) && creatureType !== "other" && inRange
    && (immune || Boolean(will.trim()) && Number.isInteger(modifier) && Math.abs(modifier) <= 99);
  const use = () => {
    if (!canUse) return;
    const lock: ActiveEffect = {
      id: cooldown, name: `Charm cooldown · ${name}`, target: "enemy", bonus: 0, roundsRemaining: 1,
      daysRemaining: 1, description: "Charm can target this creature again after 24 hours.",
    };
    const save = immune ? undefined : rollD20Check(modifier);
    const succeeds = save && (save.natural === 20 || (save.natural !== 1 && save.total >= dc));
    const improved = Math.min(attitude + steps, attitudes.length - 1);
    const change = improved === attitude ? `${attitudes[attitude]} (unchanged)` : `${attitudes[attitude]} → ${attitudes[improved]}`;
    const effect: ActiveEffect = {
      id, name: `Charm · Attitude · ${name}`, target: "enemy", bonus: 0, roundsRemaining: duration,
      description: change,
    };
    onEffectsChange((current) => current.some((entry) => entry.id === cooldown) ? current
      : [...current.filter((entry) => entry.id !== id), lock, ...(save && !succeeds && duration > 0 ? [effect] : [])].slice(-20));
    if (!save) {
      setResult(`${name} is immune to mind-affecting charm effects.`);
      return;
    }
    const outcome = succeeds ? "Charm negated." : duration ? `${change} for ${duration} round${duration === 1 ? "" : "s"}.`
      : "Charm ends immediately.";
    setResult(`${name} · Will ${save.total} (rolled ${save.natural}) vs. DC ${dc}. ${outcome}`);
  };

  return <section className="class-options" aria-label={`${caster} Charm`}>
    <article>
      <h3>Charm</h3>
      <p>Standard action · speak to an animal or humanoid within {maxRange} feet · Will DC {dc} negates</p>
      <p>Improve the target’s attitude by {steps} step{steps === 1 ? "" : "s"} for {duration} round{duration === 1 ? "" : "s"}.</p>
      <label>Charm target<input maxLength={46} value={target} onChange={(event) => {
        setTarget(event.target.value);
        setResult("");
      }} /></label>
      <label>Target creature type<select value={creatureType} onChange={(event) => setCreatureType(event.target.value)}>
        <option value="animal">Animal</option><option value="humanoid">Humanoid</option><option value="other">Other creature</option>
      </select></label>
      <label>Target distance in feet<input type="number" min="0" max={maxRange} value={distance} onChange={(event) => setDistance(event.target.value)} /></label>
      <label>Target Will save modifier<input type="number" min="-99" max="99" value={will} disabled={immune} onChange={(event) => setWill(event.target.value)} /></label>
      <label>Starting attitude<select value={attitude} onChange={(event) => setAttitude(Number(event.target.value))}>
        {attitudes.map((entry, index) => <option value={index} key={entry}>{entry}</option>)}
      </select></label>
      <label><input type="checkbox" checked={immune} onChange={(event) => setImmune(event.target.checked)} /> Target is immune to mind-affecting charm effects</label>
      <button type="button" disabled={!canUse} title={restriction} onClick={use}>Use Charm</button>
      {result && <output aria-label="Charm result">{result}</output>}
      {active && <output aria-label="Active Charm">{active.description} · {active.roundsRemaining} round{active.roundsRemaining === 1 ? "" : "s"} remaining</output>}
      {locked && <p>This creature can be targeted again after 24 hours.</p>}
    </article>
  </section>;
}
