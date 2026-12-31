import { useHexSaveDc } from "./hex-save-dc";
import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

const prefix = "witch-hoarfrost-afflicted-";
const immunityPrefix = "witch-hoarfrost-immunity-";
const roundsPerMinute = 10;

export function advanceHoarfrost(effect: ActiveEffect, rounds: number): ActiveEffect {
  if (!effect.hoarfrost) return effect;
  return { ...effect, hoarfrost: { ...effect.hoarfrost,
    elapsedRounds: Math.min(99999, effect.hoarfrost.elapsedRounds + rounds) } };
}

export function HoarfrostHex({ level, intelligenceModifier, effects, restriction, onEffectsChange }: {
  level: number;
  intelligenceModifier: number;
  effects: ActiveEffect[];
  restriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [target, setTarget] = useState("");
  const [constitutionInput, setConstitutionInput] = useState("10");
  const [fortitude, setFortitude] = useState("0");
  const [immune, setImmune] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const [result, setResult] = useState("");
  const name = target.trim().replace(/\s+/g, " ");
  const key = name.toLowerCase();
  const id = prefix + key;
  const dc = useHexSaveDc("Witch", level, intelligenceModifier);
  const constitution = Number(constitutionInput);
  const modifier = Number(fortitude);
  const validSave = Boolean(fortitude.trim()) && Number.isInteger(modifier) && Math.abs(modifier) <= 99;
  const afflicted = effects.filter((effect) => effect.id.startsWith(prefix) && effect.hoarfrost);
  const selected = afflicted.find((effect) => effect.id === selectedId) ?? afflicted[0];
  const state = selected?.hoarfrost;
  const remaining = Math.max(0, roundsPerMinute - (state?.elapsedRounds ?? 0));
  const locked = effects.some((effect) => effect.id === immunityPrefix + key);
  const alreadyAffected = afflicted.some((effect) => effect.id === id);
  const canUse = !restriction && Boolean(name) && !locked && !alreadyAffected
    && (immune || validSave && Number.isInteger(constitution) && constitution >= 1 && constitution <= 999);
  const immunity = (targetName: string): ActiveEffect => ({
    id: immunityPrefix + targetName.toLowerCase(), name: `Hoarfrost immunity · ${targetName}`,
    target: "enemy", bonus: 0, roundsRemaining: 1, daysRemaining: 1,
    description: "A successful Fortitude save protects this target from Hoarfrost for 24 hours.",
  });
  const saveAgainst = (saveDc: number) => {
    const roll = rollD20Check(modifier);
    return {
      success: roll.natural === 20 || (roll.natural !== 1 && roll.total >= saveDc),
      label: `Fortitude ${roll.total} (rolled ${roll.natural}) vs. DC ${saveDc}.`,
    };
  };

  const use = () => {
    if (!canUse) return;
    if (immune) {
      setResult(`${name} is immune to this cold effect.`);
      return;
    }
    const save = saveAgainst(dc);
    const effect: ActiveEffect = save.success ? immunity(name) : {
      id, name: `Hoarfrost · ${name}`, target: "enemy", bonus: 0, roundsRemaining: 1, untilEnded: true,
      hoarfrost: { dc, constitution, constitutionDamage: 0, elapsedRounds: 0 },
      description: "Cold. Attempt a Fortitude save each minute. A failed save deals 1 Constitution damage.",
    };
    onEffectsChange((current) => current.some((entry) => entry.id === id || entry.id === immunityPrefix + key)
      ? current : [...current, effect].slice(-20));
    if (!save.success) setSelectedId(id);
    setResult(`${name} · ${save.label} ${save.success ? "Hoarfrost negated." : "First recovery save in 1 minute."}`);
  };

  const resolveMinute = () => {
    if (!selected || !state || remaining || !validSave) return;
    const targetName = selected.name.slice("Hoarfrost · ".length);
    const save = saveAgainst(state.dc);
    const damage = state.constitutionDamage + Number(!save.success);
    const dead = damage >= state.constitution;
    onEffectsChange((current) => {
      if (!current.some((entry) => entry.id === selected.id && entry.hoarfrost === state)) return current;
      if (save.success) return current.map((entry) => entry.id === selected.id ? immunity(targetName) : entry);
      if (dead) return current.filter((entry) => entry.id !== selected.id);
      return current.map((entry) => entry.id === selected.id ? { ...entry,
        hoarfrost: { ...state, constitutionDamage: damage, elapsedRounds: state.elapsedRounds - roundsPerMinute } } : entry);
    });
    const outcome = save.success ? `Hoarfrost ends. ${damage} Constitution damage dealt before recovery.`
      : dead ? `1 Constitution damage. ${targetName} reaches 0 Constitution and dies.`
      : `1 Constitution damage. ${damage} Constitution damage dealt by Hoarfrost.`;
    setResult(`${targetName} · ${save.label} ${outcome}`);
  };

  return <section className="class-options" aria-label="Witch Hoarfrost">
    <article>
      <h3>Hoarfrost</h3>
      <p>Standard action · cold effect · Fortitude DC {dc} negates</p>
      <label>Hoarfrost target<input value={target} maxLength={54} onChange={(event) => {
        setTarget(event.target.value);
        setResult("");
      }} /></label>
      <label>Target available Constitution<input type="number" min="1" max="999" value={constitutionInput}
        onChange={(event) => setConstitutionInput(event.target.value)} /></label>
      <label>Target Fortitude save modifier<input type="number" min="-99" max="99" value={fortitude}
        onChange={(event) => setFortitude(event.target.value)} /></label>
      <label><input type="checkbox" checked={immune} onChange={(event) => setImmune(event.target.checked)} />
        Target is immune to this cold effect</label>
      <button type="button" disabled={!canUse} title={restriction} onClick={use}>Use Hoarfrost</button>
      {locked && <p>This creature is immune to Hoarfrost for 24 hours.</p>}
      {alreadyAffected && <p>This creature is already affected by Hoarfrost.</p>}
      {selected && state && <fieldset>
        <legend>Active Hoarfrost</legend>
        <label>Afflicted creature<select value={selected.id} onChange={(event) => {
          setSelectedId(event.target.value);
          setResult("");
        }}>{afflicted.map((effect) => <option key={effect.id} value={effect.id}>{effect.name.slice("Hoarfrost · ".length)}</option>)}</select></label>
        <output aria-label="Hoarfrost status">{state.constitutionDamage} Constitution damage dealt · Fortitude DC {state.dc} · {
          remaining ? `next save in ${remaining} round${remaining === 1 ? "" : "s"}`
            : `${Math.floor(state.elapsedRounds / roundsPerMinute)} minute save${state.elapsedRounds >= 20 ? "s" : ""} due`
        }</output>
        <button type="button" disabled={remaining === 0} onClick={() => onEffectsChange((current) => current.map((effect) =>
          effect.id === selected.id ? advanceHoarfrost(effect, remaining) : effect))}>Advance to this creature’s next minute</button>
        <button type="button" disabled={remaining > 0 || !validSave} onClick={resolveMinute}>Roll minute Fortitude save</button>
        <button type="button" onClick={() => {
          onEffectsChange((current) => current.filter((effect) => effect.id !== selected.id));
          setResult(`Hoarfrost ends. ${state.constitutionDamage} Constitution damage dealt before it was removed.`);
        }}>Record Hoarfrost removed</button>
        <p>Dispel Magic, Break Enchantment, Remove Curse, and comparable effects can end Hoarfrost.</p>
      </fieldset>}
      {result && <output aria-label="Hoarfrost result">{result}</output>}
    </article>
  </section>;
}
