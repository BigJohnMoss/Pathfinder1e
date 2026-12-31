import { useHexSaveDc } from "./hex-save-dc";
import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check, rollDice } from "../../../packages/engine/src/index.js";
import { rollReincarnationForm } from "../../../packages/engine/src/reincarnation.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";
import { witchHexRange } from "./witch-scar-range";

const dailyPrefix = "witch-reincarnation-limit-";
const recordPrefix = "witch-reincarnation-result-";
type ReincarnationSubject = NonNullable<ActiveEffect["reincarnationPending"]>;
const signed = (amount: number) => amount >= 0 ? `+${amount}` : `${amount}`;
const isInteger = (input: string, minimum: number, maximum: number) =>
  Boolean(input.trim()) && Number.isInteger(Number(input)) && Number(input) >= minimum && Number(input) <= maximum;

export function ForcedReincarnationHex({ level, intelligenceModifier, effects, restriction, onEffectsChange }: {
  level: number;
  intelligenceModifier: number;
  effects: ActiveEffect[];
  restriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [target, setTarget] = useState("");
  const [distance, setDistance] = useState("30");
  const [will, setWill] = useState("0");
  const [type, setType] = useState("humanoid");
  const [table, setTable] = useState("core");
  const [hitDice, setHitDice] = useState("5");
  const [constitution, setConstitution] = useState("10");
  const [spells, setSpells] = useState("0");
  const [result, setResult] = useState("");
  const [manualForm, setManualForm] = useState("");
  const [manualStats, setManualStats] = useState({ strength: "0", dexterity: "0", constitution: "0" });
  const name = target.trim().replace(/\s+/g, " ");
  const maxRange = witchHexRange(effects, name, 30);
  const key = name.toLowerCase();
  const limitId = dailyPrefix + key;
  const recordId = recordPrefix + key;
  const dc = useHexSaveDc("Witch", level, intelligenceModifier);
  const limit = effects.find(({ id }) => id === limitId);
  const record = effects.find(({ id }) => id === recordId);
  const pending = record?.reincarnationPending;
  const canUse = !restriction && name && !limit && !pending && type !== "ineligible"
    && isInteger(distance, 0, maxRange) && isInteger(will, -99, 99) && isInteger(hitDice, 1, 999)
    && isInteger(constitution, 1, 999) && isInteger(spells, 0, 30);
  const canResolve = manualForm.trim() && Object.values(manualStats).every((score) => isInteger(score, -99, 99));
  const rollText = (rolls: number[]) => rolls.length ? `d100 ${rolls.join(" → ")}. ` : "";
  const returnNote = (form: { strength: number; dexterity: number; constitution: number }, subject: ReincarnationSubject) => {
    const usesDrain = subject.hitDice <= 2;
    const validNewCon = subject.constitution + form.constitution - (usesDrain ? 2 : 0) > 0;
    const adjust = `${rollText(subject.rolls)}Str ${signed(form.strength)}, Dex ${signed(form.dexterity)}, Con ${signed(form.constitution)}.`;
    if (!validNewCon) return `${adjust} New Constitution is 0 or less. Reincarnation fails.`;
    const points = usesDrain ? "2 Constitution drain." : "2 permanent negative levels.";
    const losses = Array.from({ length: subject.spells }, (_, index) => index + 1).filter(() => rollDice(1, 2, 0).total === 1);
    return `${adjust} ${points}${subject.spells ? ` Spells or slots lost by position: ${losses.join(", ") || "none"}.` : ""}`;
  };

  const makeRecord = (title: string, description: string): ActiveEffect => ({
    id: recordId, name: title, target: "enemy", bonus: 0, roundsRemaining: 1, untilEnded: true, description,
  });
  const use = () => {
    if (!canUse) return;
    const save = rollD20Check(Number(will));
    const negated = save.natural === 20 || (save.natural !== 1 && save.total >= dc);
    const status = `Will ${save.total} (rolled ${save.natural}) vs. DC ${dc}.`;
    const daily: ActiveEffect = {
      id: limitId, name: `Reincarnation limit · ${name}`, target: "enemy", bonus: 0, roundsRemaining: 1,
      daysRemaining: 1, description: "Cannot be targeted by Forced Reincarnation again for one day.",
    };
    const newForm = !negated && type === "humanoid" ? rollReincarnationForm(table) : undefined;
    const subject = { hitDice: Number(hitDice), constitution: Number(constitution), spells: Number(spells), rolls: newForm?.rolls ?? [] };
    const followup = negated ? undefined : newForm?.name !== undefined
      ? makeRecord(`${name} · ${newForm.name}`, returnNote(newForm, subject))
      : { ...makeRecord(name, `${rollText(subject.rolls)}Determine the new body at the table.`), reincarnationPending: subject };
    onEffectsChange((current) => current.some(({ id }) => id === limitId) ? current
      : [...current.filter(({ id }) => !followup || id !== recordId), daily, ...(followup ? [followup] : [])].slice(-20));
    setResult(`${name} · ${status} ${negated ? "Negates Forced Reincarnation." : "The creature is slain. Resolve the new body immediately."}`);
  };

  return <section className="class-options" aria-label="Witch Forced Reincarnation">
    <article>
      <h3>Forced Reincarnation</h3>
      <p>Standard action · {maxRange} feet · Will DC {dc} negates · each creature can be targeted once per day</p>
      <label>Reincarnation target<input value={target} maxLength={42} onChange={(event) => {
        setTarget(event.target.value);
        setManualForm("");
        setResult("");
      }} /></label>
      <label>Target distance in feet<input type="number" min="0" max={maxRange} value={distance} onChange={(event) => setDistance(event.target.value)} /></label>
      <label>Target Will save modifier<input type="number" min="-99" max="99" value={will} onChange={(event) => setWill(event.target.value)} /></label>
      <label>Target creature type<select value={type} onChange={(event) => setType(event.target.value)}>
        <option value="humanoid">Living humanoid</option>
        <option value="other">Other eligible living type</option>
        <option value="ineligible">Construct, elemental, outsider, or undead</option>
      </select></label>
      {type === "humanoid" && <label>Reincarnation table<select value={table} onChange={(event) => setTable(event.target.value)}>
        <option value="core">Core Rulebook</option><option value="inner-sea">Inner Sea Races</option>
      </select></label>}
      <label>Target Hit Dice<input type="number" min="1" max="999" value={hitDice} onChange={(event) => setHitDice(event.target.value)} /></label>
      <label>Constitution before racial adjustments<input type="number" min="1" max="999" value={constitution}
        onChange={(event) => setConstitution(event.target.value)} /></label>
      <label>Prepared spells and unused spontaneous slots to check<input type="number" min="0" max="30" value={spells}
        onChange={(event) => setSpells(event.target.value)} /></label>
      <button type="button" disabled={!canUse} title={restriction} onClick={use}>Use Forced Reincarnation</button>
      {limit && <p>This creature cannot be targeted again today.</p>}
      {result && <output aria-label="Forced Reincarnation result">{result}</output>}
      {record && <fieldset>
        <legend>Reincarnation outcome</legend>
        <output aria-label="Reincarnation body">{record.name} · {record.description}</output>
        {pending && <>
          <label>New body from the table<input maxLength={30} value={manualForm} onChange={(event) => setManualForm(event.target.value)} /></label>
          {(["strength", "dexterity", "constitution"] as const).map((ability) => <label key={ability}>{ability} adjustment
            <input type="number" min="-99" max="99" value={manualStats[ability]}
              onChange={(event) => setManualStats({ ...manualStats, [ability]: event.target.value })} /></label>)}
          <button type="button" disabled={!canResolve} onClick={() => {
            const resolved = makeRecord(`${name} · ${manualForm.trim()}`, returnNote({
              strength: Number(manualStats.strength), dexterity: Number(manualStats.dexterity), constitution: Number(manualStats.constitution),
            }, pending));
            onEffectsChange((current) => current.map((entry) => entry.id === record.id ? resolved : entry));
          }}>Record reincarnated form</button>
        </>}
        <button type="button" onClick={() => onEffectsChange((current) => current.filter(({ id }) => id !== record.id))}>
          Clear recorded outcome
        </button>
      </fieldset>}
      <p>Replace the former racial adjustments with the new body’s. The creature keeps its class abilities, feats, skill ranks, and hit points and gains the physical traits of its new body.</p>
    </article>
  </section>;
}
