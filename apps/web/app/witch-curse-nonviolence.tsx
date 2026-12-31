import { useHexSaveDc } from "./hex-save-dc";
import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

const activePrefix = "witch-nonviolence-active-";
const dailyPrefix = "witch-nonviolence-limit-";
const curseLabel = "Curse of Nonviolence · ";
const normalizeName = (text: string) => text.trim().replace(/\s+/g, " ");
const valid = (input: string, minimum: number, maximum: number) =>
  Boolean(input.trim()) && Number.isInteger(Number(input)) && Number(input) >= minimum && Number(input) <= maximum;

export function CurseNonviolenceHex({ level, intelligenceModifier, effects, restriction, onEffectsChange }: {
  level: number;
  intelligenceModifier: number;
  effects: ActiveEffect[];
  restriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [target, setTarget] = useState("");
  const [will, setWill] = useState("0");
  const [pick, setPick] = useState("");
  const [other, setOther] = useState("");
  const [subjectDice, setSubjectDice] = useState("10");
  const [otherDice, setOtherDice] = useState("1");
  const [removal, setRemoval] = useState("");
  const [result, setResult] = useState("");
  const [comparison, setComparison] = useState("");
  const name = normalizeName(target);
  const key = name.toLowerCase();
  const id = activePrefix + key;
  const lockId = dailyPrefix + key;
  const dc = useHexSaveDc("Witch", level, intelligenceModifier);
  const active = effects.filter(({ id }) => id.startsWith(activePrefix));
  const selected = active.find(({ id }) => id === pick) ?? active[0];
  const exceptions = selected?.nonviolenceExceptions ?? [];
  const otherName = normalizeName(other);
  const otherKey = otherName.toLowerCase();
  const exception = exceptions.some((entry) => entry.toLowerCase() === otherKey);
  const locked = effects.some(({ id }) => id === lockId);
  const existing = active.some((entry) => entry.id === id);
  const canApply = !restriction && name && !locked && !existing && valid(will, -99, 99);
  const canCheck = otherName && valid(subjectDice, 1, 999) && valid(otherDice, 1, 999);
  const apply = () => {
    if (!canApply) return;
    const save = rollD20Check(Number(will));
    const negated = save.natural === 20 || (save.natural !== 1 && save.total >= dc);
    const lock: ActiveEffect = {
      id: lockId, name: `Nonviolence limit · ${name}`, target: "enemy", bonus: 0, roundsRemaining: 1, daysRemaining: 1,
      description: "Cannot be targeted again for one day.",
    };
    const effect: ActiveEffect = {
      id, name: curseLabel + name, target: "enemy", bonus: 0, roundsRemaining: 1, untilEnded: true,
      description: "Cannot take violent or destructive action against creatures with fewer Hit Dice, except their own aggressors.",
      nonviolenceExceptions: [],
    };
    onEffectsChange((current) => current.some(({ id: entryId }) => entryId === lockId || entryId === id)
      ? current : [...current, lock, ...(negated ? [] : [effect])].slice(-20));
    if (!negated) setPick(id);
    setResult(`${name} · Will ${save.total} (rolled ${save.natural}) vs. DC ${dc}. ${negated ? "Negates the curse." : "Curse takes hold."}`);
  };

  return <section className="class-options" aria-label="Witch Curse of Nonviolence">
    <article>
      <h3>Curse of Nonviolence</h3>
      <p>Standard action · abjuration curse · permanent · Will DC {dc} negates</p>
      <label>Curse target<input value={target} maxLength={54} onChange={(event) => {
        setTarget(event.target.value);
        setResult("");
      }} /></label>
      <label>Target Will save modifier<input type="number" min="-99" max="99" value={will} onChange={(event) => setWill(event.target.value)} /></label>
      <button type="button" disabled={!canApply} title={restriction} onClick={apply}>Use Curse of Nonviolence</button>
      {existing ? <p>This creature is already cursed.</p> : locked && <p>This creature cannot be targeted again today.</p>}
      {result && <output aria-label="Nonviolence result">{result}</output>}
      {selected && <fieldset>
        <legend>Active Curse of Nonviolence</legend>
        <label>Cursed creature<select value={selected.id} onChange={(event) => {
          setPick(event.target.value);
          setComparison("");
          setOther("");
          setRemoval("");
        }}>{active.map((entry) => <option value={entry.id} key={entry.id}>{entry.name.slice(curseLabel.length)}</option>)}</select></label>
        <label>Cursed creature Hit Dice<input type="number" min="1" max="999" value={subjectDice} onChange={(event) => setSubjectDice(event.target.value)} /></label>
        <label>Other creature<input value={other} maxLength={54} onChange={(event) => {
          setOther(event.target.value);
          setComparison("");
        }} /></label>
        <label>Other creature Hit Dice<input type="number" min="1" max="999" value={otherDice} onChange={(event) => setOtherDice(event.target.value)} /></label>
        <button type="button" disabled={!canCheck} onClick={() => {
          const protectedCreature = Number(otherDice) < Number(subjectDice) && !exception;
          setComparison(`${otherName} · ${protectedCreature ? "The curse prevents violent and destructive actions against this creature."
            : "The curse allows actions against this creature."}`);
        }}>Check action against other creature</button>
        <button type="button" disabled={!otherName || exception || exceptions.length >= 50} onClick={() => {
          setComparison(`${otherName} took hostile action and is now exempt for this cursed creature.`);
          onEffectsChange((current) => current.map((entry) => entry.id === selected.id
            ? { ...entry, nonviolenceExceptions: [...exceptions, otherName] } : entry));
        }}>Record hostile action against the cursed creature</button>
        {comparison && <output aria-label="Nonviolence comparison">{comparison}</output>}
        {exceptions.length > 0 && <p aria-label="Nonviolence exceptions">{exceptions.join(", ")}</p>}
        <label>Qualifying removal<select value={removal} onChange={(event) => setRemoval(event.target.value)}>
          <option value="">Choose the removal used</option>
          <option>Break enchantment</option><option>Miracle</option><option>Wish</option>
        </select></label>
        <button type="button" disabled={!removal} onClick={() => {
          onEffectsChange((current) => current.filter(({ id }) => id !== selected.id));
          setRemoval("");
          setComparison("");
          setResult(`Curse removed by ${removal}.`);
        }}>Record successful removal</button>
      </fieldset>}
    </article>
  </section>;
}
