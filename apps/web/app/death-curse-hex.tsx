import { useHexSaveDc } from "./hex-save-dc";
import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check, rollDice } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";
import { witchHexRange } from "./witch-scar-range";

const cursePrefix = "witch-death-curse-active-";
const lockPrefix = "witch-death-curse-cooldown-";
const conditionPrefix = "witch-death-curse-condition-";
const targetName = (effect: ActiveEffect) => effect.name.split(" · ").slice(1).join(" · ");

export function advanceDeathCurse(effect: ActiveEffect): ActiveEffect {
  if (!effect.deathCurse || effect.deathCurse.stage === 3) return effect;
  return { ...effect, deathCurse: { ...effect.deathCurse, stage: effect.deathCurse.stage === 1 ? 2 : 3 } };
}

function lingeringCondition(effect: ActiveEffect, exhausted: boolean): ActiveEffect {
  return {
    id: effect.id.replace(cursePrefix, conditionPrefix), target: "enemy", bonus: exhausted ? -6 : -2,
    name: `Death Curse · ${targetName(effect)}`, roundsRemaining: 1, untilEnded: true,
    description: exhausted ? "Exhausted: half speed and −6 Strength and Dexterity."
      : "Fatigued: cannot run or charge and −2 Strength and Dexterity.",
  };
}

export function DeathCurseHex({ level, intelligenceModifier, effects, restriction, onEffectsChange }: {
  level: number;
  intelligenceModifier: number;
  effects: ActiveEffect[];
  restriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [target, setTarget] = useState("");
  const [distance, setDistance] = useState("30");
  const [willInput, setWillInput] = useState("0");
  const [fortitudeInput, setFortitudeInput] = useState("0");
  const [selectedId, setSelectedId] = useState("");
  const [result, setResult] = useState("");
  const name = target.trim().replace(/\s+/g, " ");
  const maxRange = witchHexRange(effects, name, 30);
  const key = name.toLowerCase();
  const id = cursePrefix + key;
  const lockId = lockPrefix + key;
  const dc = useHexSaveDc("Witch", level, intelligenceModifier);
  const active = effects.filter((effect) => effect.id.startsWith(cursePrefix) && effect.deathCurse);
  const lingering = effects.filter((effect) => effect.id.startsWith(conditionPrefix));
  const selected = active.find((effect) => effect.id === selectedId) ?? active[0];
  const curse = selected?.deathCurse;
  const locked = effects.some((entry) => entry.id === lockId || entry.id === id);
  const range = Number(distance);
  const validModifier = (value: string) => Boolean(value.trim()) && Number.isInteger(Number(value)) && Math.abs(Number(value)) <= 99;
  const canUse = !restriction && Boolean(name && distance.trim()) && range >= 0 && range <= maxRange && validModifier(willInput) && !locked;
  const saveAgainst = (modifier: number, saveDc: number) => {
    const roll = rollD20Check(modifier);
    return { success: roll.natural === 20 || (roll.natural !== 1 && roll.total >= saveDc),
      label: `${roll.total} (rolled ${roll.natural}) vs. DC ${saveDc}.` };
  };

  const use = () => {
    if (!canUse) return;
    const save = saveAgainst(Number(willInput), dc);
    const lock: ActiveEffect = {
      id: lockId, name: `Death Curse cooldown · ${name}`, target: "enemy", bonus: 0,
      roundsRemaining: 1, daysRemaining: 1, description: "Death Curse can target this creature again after 24 hours.",
    };
    const effect: ActiveEffect = {
      id, name: `Death Curse · ${name}`, target: "enemy", bonus: 0, roundsRemaining: 1, untilEnded: true,
      deathCurse: { dc, level, stage: 1 },
      description: "Fatigued on round 1, exhausted on round 2, and Fortitude save on round 3.",
    };
    onEffectsChange((current) => current.some((entry) => entry.id === lockId || entry.id === id) ? current
      : [...current, lock, ...(save.success ? [] : [effect])].slice(-20));
    if (!save.success) setSelectedId(id);
    setResult(`${name} · Will ${save.label} ${save.success ? "Death Curse negated." : "Fatigued."}`);
  };

  const resolve = () => {
    if (!selected || curse?.stage !== 3 || !validModifier(fortitudeInput)) return;
    const save = saveAgainst(Number(fortitudeInput), curse.dc);
    let aftermath = "The creature dies.";
    if (save.success) {
      const damage = rollDice(4, 6, curse.level);
      aftermath = `${damage.total} damage (4d6 + ${curse.level}). The creature remains exhausted.`;
    }
    const condition = lingeringCondition(selected, true);
    onEffectsChange((current) => current.flatMap((entry) => {
      if (entry.id === condition.id) return [];
      if (entry.id !== selected.id) return [entry];
      return save.success ? [condition] : [];
    }));
    setResult(`${targetName(selected)} · Fortitude ${save.label} ${aftermath}`);
  };

  const endOnCasterDeath = () => {
    onEffectsChange((current) => {
      const ending = current.filter((entry) => entry.deathCurse).map((entry) => lingeringCondition(entry, entry.deathCurse?.stage !== 1));
      const replacements = new Map(ending.map((condition) => {
        const existing = current.find((entry) => entry.id === condition.id);
        return [condition.id, existing && existing.bonus < condition.bonus ? existing : condition];
      }));
      return [...current.filter((entry) => !entry.deathCurse && !replacements.has(entry.id)), ...replacements.values()];
    });
    setResult("The active curses end. Any fatigue or exhaustion remains.");
  };

  return <section className="class-options" aria-label="Witch Death Curse">
    <article>
      <h3>Death Curse</h3>
      <p>Standard action · one creature within {maxRange} feet · Will DC {dc} negates</p>
      <label>Death Curse target<input maxLength={54} value={target} onChange={(event) => {
        setTarget(event.target.value);
        setResult("");
      }} /></label>
      <label>Target distance in feet<input type="number" min="0" max={maxRange} value={distance}
        onChange={(event) => setDistance(event.target.value)} /></label>
      <label>Target Will save modifier<input type="number" min="-99" max="99" value={willInput}
        onChange={(event) => setWillInput(event.target.value)} /></label>
      <button type="button" disabled={!canUse} title={restriction} onClick={use}>Use Death Curse</button>
      {locked && <p>This creature can be targeted again after the curse ends and 24 hours have elapsed.</p>}
      {selected && curse && <fieldset>
        <legend>Active Death Curse</legend>
        <label>Cursed creature<select value={selected.id} onChange={(event) => {
          setSelectedId(event.target.value);
          setResult("");
        }}>{active.map((entry) => <option key={entry.id} value={entry.id}>{targetName(entry)}</option>)}</select></label>
        <output aria-label="Death Curse stage">Round {curse.stage} · {curse.stage === 1 ? "fatigued" : "exhausted"}{
          curse.stage === 3 ? ` · Fortitude DC ${curse.dc} save due` : ""
        }</output>
        <label>Target Fortitude save modifier<input type="number" min="-99" max="99" value={fortitudeInput}
          onChange={(event) => setFortitudeInput(event.target.value)} /></label>
        <button type="button" disabled={curse.stage !== 3 || !validModifier(fortitudeInput)}
          onClick={resolve}>Roll final Fortitude save</button>
        <button type="button" onClick={endOnCasterDeath}>Record the witch’s death</button>
      </fieldset>}
      {lingering.length > 0 && <ul aria-label="Death Curse lingering conditions">{lingering.map((effect) => <li key={effect.id}>
        <strong>{targetName(effect)}</strong> · {effect.description}
        {effect.bonus === -6 && <button type="button" onClick={() => onEffectsChange((current) => current.map((entry) =>
          entry.id === effect.id ? lingeringCondition(entry, false) : entry))}>Record one hour of complete rest for {targetName(effect)}</button>}
        <button type="button" onClick={() => onEffectsChange((current) => current.filter((entry) => entry.id !== effect.id))}>
          Record recovery for {targetName(effect)}
        </button>
      </li>)}</ul>}
      {result && <output aria-label="Death Curse result">{result}</output>}
    </article>
  </section>;
}
