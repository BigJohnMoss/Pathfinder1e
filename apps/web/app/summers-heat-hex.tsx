import { useHexSaveDc } from "./hex-save-dc";
import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

type Caster = "Shaman" | "Witch";
const lockPrefix = "summers-heat-cooldown-";
const conditionPrefix = "summers-heat-fatigue-";
const rollEffectName = "Summer’s Heat";

export function SummersHeatHex({ caster, level, abilityModifier, effects, restriction, onEffectsChange }: {
  caster: Caster;
  level: number;
  abilityModifier: number;
  effects: ActiveEffect[];
  restriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [target, setTarget] = useState("");
  const [fortitudeInput, setFortitudeInput] = useState("0");
  const [nonlethalImmune, setNonlethalImmune] = useState(false);
  const [fatigueImmune, setFatigueImmune] = useState(false);
  const [result, setResult] = useState("");
  const name = target.trim().replace(/\s+/g, " ");
  const key = name.toLowerCase();
  const lockId = lockPrefix + key;
  const fatigueId = conditionPrefix + key;
  const dc = useHexSaveDc(caster, level, abilityModifier);
  const fortitude = Number(fortitudeInput);
  const locked = effects.some((entry) => entry.id === lockId);
  const fatigue = effects.filter((entry) => entry.id.startsWith(conditionPrefix)
    && entry.description?.startsWith(caster));
  const canUse = !restriction && Boolean(name && fortitudeInput.trim()) && !locked
    && Number.isInteger(fortitude) && Math.abs(fortitude) <= 99;
  const apply = () => {
    if (!canUse) return;
    const save = rollD20Check(fortitude);
    const passed = save.natural === 20 || (save.natural !== 1 && save.total >= dc);
    const damage = nonlethalImmune ? 0 : passed ? Math.floor(level / 2) : level;
    const fatigued = !passed && !fatigueImmune;
    const lock: ActiveEffect = {
      id: lockId, name: `${rollEffectName} cooldown · ${name}`, target: "enemy", bonus: 0,
      roundsRemaining: 1, daysRemaining: 1, description: "This creature can be affected by the hex again after 24 hours.",
    };
    const effect: ActiveEffect = {
      id: fatigueId, name: `${rollEffectName} · ${name}`, target: "enemy", bonus: -2, roundsRemaining: 1, untilEnded: true,
      description: `${caster} hex fatigue: −2 Strength and Dexterity. The creature cannot run or charge.`,
    };
    onEffectsChange((current) => {
      if (current.some((entry) => entry.id === lockId)) return current;
      const addFatigue = fatigued && current.every((entry) => entry.id !== fatigueId);
      return [...current, lock, ...(addFatigue ? [effect] : [])].slice(-20);
    });
    const details = passed ? "Fatigue negated." : fatigueImmune ? "Immune to fatigue." : "Fatigued.";
    setResult(`${name} · Fortitude ${save.total} (rolled ${save.natural}) vs. DC ${dc}. ${damage} nonlethal damage. ${details}`);
  };

  return <section className="class-options" aria-label={`${caster} Summer’s Heat`}>
    <article>
      <h3>Summer’s Heat</h3>
      <p>Standard action · {level} nonlethal damage and fatigue · Fortitude DC {dc} halves damage and prevents fatigue</p>
      <label>Summer’s Heat target<input value={target} maxLength={54} onChange={(event) => {
        setTarget(event.target.value);
        setResult("");
      }} /></label>
      <label>Target Fortitude save modifier<input type="number" min="-99" max="99" value={fortitudeInput}
        onChange={(event) => setFortitudeInput(event.target.value)} /></label>
      <label><input type="checkbox" checked={nonlethalImmune} onChange={(event) => setNonlethalImmune(event.target.checked)} />
        Target is immune to nonlethal damage</label>
      <label><input type="checkbox" checked={fatigueImmune} onChange={(event) => setFatigueImmune(event.target.checked)} />
        Target is immune to fatigue</label>
      <button type="button" disabled={!canUse} title={restriction} onClick={apply}>Use Summer’s Heat</button>
      {locked && <p>This creature can be targeted again after 24 hours.</p>}
      {result && <output aria-label="Summer’s Heat result">{result}</output>}
      {fatigue.length > 0 && <ul aria-label="Summer’s Heat fatigue">{fatigue.map((effect) => {
        const recipient = effect.name.slice(rollEffectName.length + 3);
        return <li key={effect.id}>
          <strong>{recipient}</strong> · {effect.description}
          <button type="button" onClick={() => onEffectsChange((current) => current.filter((entry) => entry.id !== effect.id))}>
            Record fatigue ended for {recipient}
          </button>
        </li>;
      })}</ul>}
    </article>
  </section>;
}
