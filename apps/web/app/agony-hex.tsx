import { useHexSaveDc } from "./hex-save-dc";
import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";
import { witchHexRange } from "./witch-scar-range";

export const agonyEffectPrefix = "witch-agony-afflicted-";

export function AgonyHex({ level, intelligenceModifier, effects, restriction, onEffectsChange }: {
  level: number;
  intelligenceModifier: number;
  effects: ActiveEffect[];
  restriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [target, setTarget] = useState("");
  const [distance, setDistance] = useState("60");
  const [fortitude, setFortitude] = useState("0");
  const [immune, setImmune] = useState(false);
  const [result, setResult] = useState("");
  const name = target.trim().replace(/\s+/g, " ");
  const maxRange = witchHexRange(effects, name, 60);
  const key = name.toLowerCase();
  const id = agonyEffectPrefix + key;
  const dailyId = "witch-agony-cooldown-" + key;
  const recoveryId = "witch-agony-recovery-spent-" + key;
  const active = effects.find((effect) => effect.id === id);
  const locked = effects.some((effect) => effect.id === dailyId);
  const recoverySpent = effects.some((effect) => effect.id === recoveryId);
  const dc = useHexSaveDc("Witch", level, intelligenceModifier);
  const range = Number(distance);
  const modifier = Number(fortitude);
  const validSave = Boolean(fortitude.trim()) && Number.isInteger(modifier) && Math.abs(modifier) <= 99;
  const canUse = !restriction && !locked && Boolean(name && distance.trim()) && range >= 0 && range <= maxRange && (immune || validSave);
  const cooldown = (effectId: string, label: string, description: string, daysRemaining?: number): ActiveEffect => ({
    id: effectId, name: `${label} · ${name}`, target: "enemy", bonus: 0, roundsRemaining: 1, description, daysRemaining,
  });
  const recoveryMarker = () => cooldown(recoveryId, "Agony recovery spent", "This target can retry its save on a later round.");
  const resolveSave = (recovery: boolean) => {
    if (recovery ? !active || recoverySpent || !validSave : !canUse) return;
    const save = !recovery && immune ? undefined : rollD20Check(modifier);
    const saveDc = recovery ? active?.agonyDc ?? dc : dc;
    const succeeds = save && (save.natural === 20 || (save.natural !== 1 && save.total >= saveDc));
    onEffectsChange((current) => {
      if (recovery) {
        if (current.some((effect) => effect.id === recoveryId) || !current.some((effect) => effect.id === id)) return current;
        return succeeds ? current.filter((effect) => effect.id !== id) : [...current, recoveryMarker()];
      }
      if (current.some((effect) => effect.id === dailyId)) return current;
      const lock = cooldown(dailyId, "Agony cooldown", "Agony can target this creature again after 24 hours.", 1);
      if (!save || succeeds) return [...current, lock];
      return [...current, lock, recoveryMarker(), {
        id, name: `Agony · Nauseated · ${name}`, target: "enemy", bonus: 0, roundsRemaining: level, agonyDc: dc,
        description: "Nauseated. The creature is limited to one move action each turn.",
      }];
    });
    if (!save) {
      setResult(`${name} is immune to nausea.`);
      return;
    }
    const outcome = recovery ? (succeeds ? "Agony ends." : "Agony continues.")
      : (succeeds ? "Agony negated." : `Nauseated for ${level} rounds.`);
    setResult(`${name} · Fortitude ${save.total} (rolled ${save.natural}) vs. DC ${saveDc}. ${outcome}`);
  };

  return <section className="class-options" aria-label="Witch Agony">
    <article>
      <h3>Agony</h3>
      <p>Standard action · one creature within {maxRange} feet · Fortitude DC {dc} negates</p>
      <label>Agony target<input maxLength={46} value={target} onChange={(event) => {
        setTarget(event.target.value);
        setResult("");
      }} /></label>
      <label>Target distance in feet<input type="number" min="0" max={maxRange} value={distance} onChange={(event) => setDistance(event.target.value)} /></label>
      <label>Target Fortitude save modifier<input type="number" min="-99" max="99" value={fortitude}
        onChange={(event) => setFortitude(event.target.value)} /></label>
      <label><input type="checkbox" checked={immune} onChange={(event) => setImmune(event.target.checked)} /> Target is immune to nausea</label>
      <button type="button" disabled={!canUse} title={restriction} onClick={() => resolveSave(false)}>Use Agony</button>
      {active && <>
        <output aria-label="Active Agony">{name} · nauseated · {active.roundsRemaining} round{active.roundsRemaining === 1 ? "" : "s"} remaining</output>
        <button type="button" disabled={recoverySpent || !validSave} onClick={() => resolveSave(true)}>Roll recovery save</button>
      </>}
      {locked && <p>This creature can be targeted again after 24 hours.</p>}
      {result && <output aria-label="Agony result">{result}</output>}
    </article>
  </section>;
}
