import { useState, type Dispatch, type SetStateAction } from "react";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

const prefix = "witch-summon-spirit-";
const serviceTerms = {
  minutes: { label: "Minutes", rounds: 10, gpPerHitDie: 100 },
  hours: { label: "Hours", rounds: 600, gpPerHitDie: 500 },
  days: { label: "Days", rounds: 14400, gpPerHitDie: 1000 },
};
type Term = keyof typeof serviceTerms;
const valid = (input: string, minimum: number, maximum: number) =>
  Boolean(input.trim()) && Number.isInteger(Number(input)) && Number(input) >= minimum && Number(input) <= maximum;

export const isSpiritPact = (effect: ActiveEffect): effect is ActiveEffect & { spiritPact: NonNullable<ActiveEffect["spiritPact"]> } =>
  effect.id.startsWith(prefix) && Boolean(effect.spiritPact);
export const spiritPactNegativeLevels = (effects: readonly ActiveEffect[]) => effects.filter(isSpiritPact).length;
export function advanceSpiritPact(effect: ActiveEffect, rounds: number): ActiveEffect[] {
  const pact = effect.spiritPact;
  if (!pact || pact.remainingRounds <= rounds) return [];
  return [{ ...effect, spiritPact: { ...pact, remainingRounds: pact.remainingRounds - rounds } }];
}

export function SummonSpiritHex({ casterLevel, characterLevel, effects, restriction, longActionRestriction, onEffectsChange }: {
  casterLevel: number;
  characterLevel: number;
  effects: ActiveEffect[];
  restriction?: string;
  longActionRestriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [spirit, setSpirit] = useState("");
  const [hitDice, setHitDice] = useState("18");
  const [distance, setDistance] = useState("30");
  const [humanoid, setHumanoid] = useState(false);
  const [term, setTerm] = useState<Term>("minutes");
  const [length, setLength] = useState("1");
  const [hazard, setHazard] = useState("ordinary");
  const [task, setTask] = useState("");
  const [payment, setPayment] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [elapsed, setElapsed] = useState("1");
  const [result, setResult] = useState("");
  const name = spirit.trim().replace(/\s+/g, " ");
  const id = prefix + name.toLowerCase();
  const duration = serviceTerms[term];
  const pacts = effects.filter(isSpiritPact);
  const maxRange = 25 + Math.floor(casterLevel / 2) * 5;
  const price = Number(hitDice) * duration.gpPerHitDie * (hazard === "none" ? 0.5 : 1);
  const canPact = !restriction && !longActionRestriction && name && humanoid && accepted && task.trim() && payment.trim()
    && valid(hitDice, 1, 18) && valid(distance, 0, maxRange) && valid(length, 1, casterLevel) && !pacts.some((entry) => entry.id === id);
  const seal = () => {
    if (!canPact) return;
    const effect: ActiveEffect = {
      id, name, target: "self", bonus: 0, roundsRemaining: 1, untilEnded: true,
      description: "Summon Spirit agreement. One temporary negative level persists while the ghost serves.",
      spiritPact: { remainingRounds: Number(length) * duration.rounds, task: task.trim(), payment: payment.trim() },
    };
    onEffectsChange((current) => current.some((entry) => entry.id === id) ? current : [...current, effect].slice(-20));
    setResult(`Agreement sealed with ${name}.`);
    setAccepted(false);
  };

  const end = (entry: ActiveEffect) => {
    onEffectsChange((current) => current.filter(({ id }) => id !== entry.id));
    setResult(`${entry.name} departs. One temporary negative level ends.`);
  };

  return <section className="class-options" aria-label="Witch Summon Spirit">
    <article>
      <h3>Summon Spirit</h3>
      <p>Call one humanoid ghost of up to 18 Hit Dice within {maxRange} feet. Calling takes 10 minutes and bargaining takes at least one round.</p>
      <label>Ghost’s name<input value={spirit} maxLength={54} onChange={(event) => {
        setSpirit(event.target.value);
        setAccepted(false);
        setHumanoid(false);
      }} /></label>
      <label><input type="checkbox" checked={humanoid} onChange={(event) => setHumanoid(event.target.checked)} />
        This ghost was a humanoid</label>
      <label>Ghost Hit Dice<input type="number" min="1" max="18" value={hitDice} onChange={(event) => setHitDice(event.target.value)} /></label>
      <label>Distance to calling point in feet<input type="number" min="0" max={maxRange} value={distance}
        onChange={(event) => setDistance(event.target.value)} /></label>
      <label>Service duration units<select value={term} onChange={(event) => setTerm(event.target.value as Term)}>
        {Object.entries(serviceTerms).map(([id, value]) => <option value={id} key={id}>{value.label}</option>)}
      </select></label>
      <label>Service duration<input type="number" min="1" max={casterLevel} value={length} onChange={(event) => setLength(event.target.value)} /></label>
      <label>Hazard of the task<select value={hazard} onChange={(event) => setHazard(event.target.value)}>
        <option value="ordinary">Ordinary</option><option value="none">Nonhazardous</option>
        <option value="high">Especially hazardous</option>
      </select></label>
      {valid(hitDice, 1, 18) && <p aria-label="Suggested spirit payment">Typical payment {price} gp{hazard === "high" ? " or more" : ""}. Agree on the final price with the ghost.</p>}
      <label>Agreed task<input value={task} maxLength={150} onChange={(event) => {
        setTask(event.target.value);
        setAccepted(false);
      }} /></label>
      <label>Payment given<input value={payment} maxLength={120} onChange={(event) => {
        setPayment(event.target.value);
        setAccepted(false);
      }} /></label>
      <label><input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} />
        Bargaining is complete and the ghost accepted payment</label>
      <button type="button" disabled={!canPact} title={restriction ?? longActionRestriction} onClick={seal}>Seal spirit agreement</button>
      {pacts.length > 0 && <>
        <p aria-label="Summon Spirit penalties">{pacts.length} temporary negative {pacts.length === 1 ? "level" : "levels"} while the agreements last.
          {pacts.length >= characterLevel && " The total equals or exceeds your Hit Dice and is fatal."}</p>
        <ul aria-label="Summoned spirit agreements">{pacts.map((entry) => {
          const pact = entry.spiritPact;
          return <li key={entry.id}>
            <strong>{entry.name} · {pact.remainingRounds} rounds remaining</strong>
            <p>{pact.task} · Payment: {pact.payment}</p>
            <button type="button" disabled={Boolean(restriction)} title={restriction} onClick={() => end(entry)}>End {entry.name} agreement (standard action)</button>
            <button type="button" onClick={() => end(entry)}>Record {entry.name}’s departure</button>
          </li>;
        })}</ul>
        <label>Minutes of service elapsed<input type="number" min="1" max="1440" value={elapsed} onChange={(event) => setElapsed(event.target.value)} /></label>
        <button type="button" disabled={!valid(elapsed, 1, 1440)} onClick={() => onEffectsChange((current) =>
          current.flatMap((entry) => isSpiritPact(entry) ? advanceSpiritPact(entry, Number(elapsed) * 10) : [entry]))}>
          Advance spirit service time</button>
      </>}
      {result && <output aria-label="Summon Spirit result">{result}</output>}
    </article>
  </section>;
}
