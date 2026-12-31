import { useHexSaveDc } from "./hex-save-dc";
import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";
import { witchHexRange } from "./witch-scar-range";

const prefix = "witch-retribution-active-";
const label = "Retribution · ";
const integerIn = (input: string, minimum: number, maximum: number) => {
  const value = Number(input);
  return Boolean(input.trim()) && Number.isInteger(value) && value >= minimum && value <= maximum;
};

export function RetributionHex({ level, intelligenceModifier, effects, restriction, onEffectsChange }: {
  level: number;
  intelligenceModifier: number;
  effects: ActiveEffect[];
  restriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [target, setTarget] = useState("");
  const [distance, setDistance] = useState("60");
  const [will, setWill] = useState("0");
  const [attackerId, setAttackerId] = useState("");
  const [damage, setDamage] = useState("");
  const [saveResult, setSaveResult] = useState("");
  const [damageResult, setDamageResult] = useState("");
  const name = target.trim().replace(/\s+/g, " ");
  const maxRange = witchHexRange(effects, name, 60);
  const id = prefix + name.toLowerCase();
  const dc = useHexSaveDc("Witch", level, intelligenceModifier);
  const duration = Math.max(0, intelligenceModifier);
  const active = effects.filter((effect) => effect.id.startsWith(prefix));
  const attacker = active.find((effect) => effect.id === attackerId) ?? active[0];
  const canUse = !restriction && duration > 0 && Boolean(name) && integerIn(distance, 0, maxRange) && integerIn(will, -99, 99);
  const canReflect = Boolean(attacker) && integerIn(damage, 1, 9999);

  const apply = () => {
    if (!canUse) return;
    const save = rollD20Check(Number(will));
    const negated = save.natural === 20 || (save.natural !== 1 && save.total >= dc);
    if (!negated) {
      const effect: ActiveEffect = {
        id, name: label + name, target: "enemy", bonus: 0, roundsRemaining: duration,
        description: "After dealing melee damage to another creature, take half that damage, rounded down, ignoring resistance, immunity, and damage reduction.",
      };
      onEffectsChange((current) => [...current.filter((entry) => entry.id !== id), {
        ...effect, roundsRemaining: Math.max(duration, current.find((entry) => entry.id === id)?.roundsRemaining ?? 0),
      }].slice(-20));
      setAttackerId(id);
    }
    setSaveResult(`${name} · Will ${save.total} (rolled ${save.natural}) vs. DC ${dc}. ${negated
      ? "Retribution negated." : "Retribution applied."}`);
  };

  return <section className="class-options" aria-label="Witch Retribution">
    <article>
      <h3>Retribution</h3>
      <p>Standard action · one creature within {maxRange} feet · Will DC {dc} negates · {duration} rounds</p>
      <label>Retribution target<input maxLength={54} value={target} onChange={(event) => {
        setTarget(event.target.value);
        setSaveResult("");
      }} /></label>
      <label>Target distance in feet<input type="number" min="0" max={maxRange} value={distance}
        onChange={(event) => setDistance(event.target.value)} /></label>
      <label>Target Will save modifier<input type="number" min="-99" max="99" value={will}
        onChange={(event) => setWill(event.target.value)} /></label>
      <button type="button" disabled={!canUse} title={restriction} onClick={apply}>Use Retribution</button>
      {saveResult && <output aria-label="Retribution save result">{saveResult}</output>}
      {attacker && <fieldset>
        <legend>Record damage dealt by an affected creature</legend>
        <label>Affected attacker<select value={attacker.id} onChange={(event) => {
          setAttackerId(event.target.value);
          setDamageResult("");
        }}>{active.map((entry) => <option key={entry.id} value={entry.id}>
          {entry.name.slice(label.length)} ({entry.roundsRemaining} round{entry.roundsRemaining === 1 ? "" : "s"} left)
        </option>)}</select></label>
        <label>Melee damage dealt to another creature<input type="number" min="1" max="9999" value={damage}
          onChange={(event) => setDamage(event.target.value)} /></label>
        <button type="button" disabled={!canReflect} onClick={() => {
          if (!canReflect) return;
          setDamageResult(`${attacker.name.slice(label.length)} takes ${Math.floor(Number(damage) / 2)} damage.`);
          setDamage("");
        }}>Reflect melee damage</button>
        <p>Reflected damage ignores resistance, immunity, and damage reduction.</p>
        {damageResult && <output aria-label="Reflected damage result">{damageResult}</output>}
      </fieldset>}
    </article>
  </section>;
}
