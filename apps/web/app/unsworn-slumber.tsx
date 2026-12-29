import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";
import { scarredHexRange } from "./witch-scar-range";

export function SlumberHex({ caster, level, dc, effects, restriction, onEffectsChange }: {
  caster: "Shaman" | "Witch";
  restriction?: string;
  level: number;
  dc: number;
  effects: ActiveEffect[];
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [target, setTarget] = useState("");
  const [distance, setDistance] = useState("30");
  const [will, setWill] = useState("0");
  const [immune, setImmune] = useState(false);
  const [result, setResult] = useState("");
  const name = target.trim().replace(/\s+/g, " ");
  const maxRange = caster === "Witch" ? scarredHexRange(effects, name, 30) : 30;
  const key = name.toLowerCase();
  const prefix = caster === "Shaman" ? "unsworn-slumber-" : "witch-slumber-";
  const dailyId = `${prefix}day-${key}`;
  const sleepId = `${prefix}sleep-${key}`;
  const locked = effects.some(({ id }) => id === dailyId);
  const asleep = effects.find(({ id }) => id === sleepId);
  const range = Number(distance);
  const validRange = Boolean(distance.trim()) && range >= 0 && range <= maxRange;
  const modifier = Number(will);
  const validSave = Boolean(will.trim()) && Number.isInteger(modifier) && Math.abs(modifier) <= 99;
  const canUse = !restriction && Boolean(name) && validRange && (immune || validSave) && !locked;

  const apply = () => {
    if (!canUse) return;
    const save = immune ? undefined : rollD20Check(modifier);
    const resisted = save && (save.natural === 20 || (save.natural !== 1 && save.total >= dc));
    const status = immune ? "Immune to magical sleep." : resisted ? "Resists Slumber." : `Asleep for ${level} round${level === 1 ? "" : "s"}.`;
    onEffectsChange((current) => {
      if (current.some(({ id }) => id === dailyId)) return current;
      const ward: ActiveEffect = {
        id: dailyId, name: `Slumber cooldown (${name})`, target: "enemy", bonus: 0,
        roundsRemaining: 1, daysRemaining: 1, description: "This creature cannot be targeted by Slumber for 24 hours.",
      };
      if (immune || resisted) return [...current, ward];
      return [...current, ward, {
        id: sleepId, name: `Slumber (${name})`, target: "enemy", bonus: 0,
        roundsRemaining: level, description: "Asleep and helpless. Damage or a standard action from another creature wakes the target.",
      }];
    });
    setResult(`${name} · ${save ? `Will ${save.total} (rolled ${save.natural}) vs. DC ${dc}. ` : ""}${status}`);
  };

  return (
    <section className="class-options" aria-label={caster === "Witch" ? "Witch Slumber hex" : "Slumber hex"}>
      <article>
        <h3>Slumber</h3>
        <p>Standard action · one creature within {maxRange} feet · Will DC {dc}</p>
        <label>Slumber target<input value={target} maxLength={54} onChange={(event) => setTarget(event.target.value)} /></label>
        <label>Target distance in feet<input type="number" min="0" max={maxRange} value={distance} onChange={(event) => setDistance(event.target.value)} /></label>
        <label>Target Will save modifier<input type="number" min="-99" max="99" value={will} onChange={(event) => setWill(event.target.value)} /></label>
        <label><input type="checkbox" checked={immune} onChange={(event) => setImmune(event.target.checked)} /> Immune to magical sleep</label>
        <button type="button" disabled={!canUse} title={restriction} onClick={apply}>Use Slumber</button>
        {asleep && <p>{asleep.roundsRemaining} rounds of sleep remaining.</p>}
        {asleep && <button type="button" onClick={() => {
          onEffectsChange((current) => current.filter(({ id }) => id !== sleepId));
          setResult(`${name} wakes. Slumber’s daily limit still applies.`);
        }}>Wake target</button>}
        {locked && <p>This creature can be targeted again after 24 hours.</p>}
        {result && <p role="status" aria-label="Slumber result">{result}</p>}
      </article>
    </section>
  );
}
