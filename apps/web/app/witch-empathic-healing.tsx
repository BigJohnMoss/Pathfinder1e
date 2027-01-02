import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

const prefix = "witch-hedge-empathic-";
const consequencePrefix = "witch-hedge-consequence-";
export const isEmpathicTreatment = ({ id }: ActiveEffect) => id.startsWith(prefix);
export const empathicConditionName = ({ id, name }: ActiveEffect) => id.startsWith(consequencePrefix) ? name.split(" · ")[0] : undefined;
export const empathicConditions = (effects: ActiveEffect[]) => effects.flatMap((effect) => empathicConditionName(effect) ?? []);

export function advanceEmpathicTreatment(effect: ActiveEffect, rounds: number): ActiveEffect {
  const treatment = effect.empathicTreatment;
  if (!treatment?.careRemaining) return effect;
  const careRemaining = Math.max(0, treatment.careRemaining - rounds);
  return { ...effect, empathicTreatment: { ...treatment, careRemaining },
    description: careRemaining ? `Tending to ${treatment.affliction} · ${careRemaining} rounds to go.`
      : `Tended ${treatment.affliction}. The ally’s next saving throw is ready.` };
}

const conditions = ["Blinded", "Dazed", "Deafened", "Exhausted", "Fatigued", "Frightened", "Nauseated", "Paralyzed",
  "Shaken", "Sickened", "Staggered", "Stunned"];
const isInteger = (input: string, minimum: number, maximum: number) =>
  Boolean(input.trim()) && Number.isInteger(Number(input)) && Number(input) >= minimum && Number(input) <= maximum;

export function EmpathicHealing({ effects, diseaseImmune, poisonImmune, immuneConditions = [], restriction, longRestriction, onEffectsChange, onDamage }: {
  effects: ActiveEffect[]; diseaseImmune: boolean; poisonImmune: boolean; restriction?: string; longRestriction?: string;
  immuneConditions?: string[];
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>; onDamage: (amount: number) => void;
}) {
  const [patient, setPatient] = useState("");
  const [kind, setKind] = useState<"poison" | "disease">("poison");
  const [affliction, setAffliction] = useState("");
  const [tending, setTending] = useState(false);
  const [tableImmune, setTableImmune] = useState(false);
  const [choice, setChoice] = useState("");
  const [modifier, setModifier] = useState("0");
  const [dc, setDc] = useState("15");
  const [damage, setDamage] = useState("0");
  const [condition, setCondition] = useState("");
  const [conditionRounds, setConditionRounds] = useState("1");
  const [other, setOther] = useState("");
  const [result, setResult] = useState("");
  const name = patient.trim().replace(/\s+/g, " ");
  const afflictionName = affliction.trim().replace(/\s+/g, " ");
  const id = prefix + name.toLowerCase();
  const active = effects.filter(isEmpathicTreatment);
  const selected = active.find(({ id }) => id === choice) ?? active[0];
  const treatment = selected?.empathicTreatment;
  const immune = tableImmune || (kind === "poison" ? poisonImmune : diseaseImmune);
  const startRestriction = restriction ?? (kind === "disease" ? longRestriction : undefined);
  const canStart = name && afflictionName && tending && !immune && !startRestriction && !active.some((entry) => entry.id === id);
  const canResolve = treatment && !treatment.careRemaining && isInteger(modifier, -99, 99) && isInteger(dc, 1, 999)
    && isInteger(damage, 0, 999) && (!condition || isInteger(conditionRounds, 1, 99999));

  const start = () => {
    if (!canStart) return;
    const careRemaining = kind === "disease" ? 600 : 0;
    const effect: ActiveEffect = {
      id, name, target: "allies", bonus: 0, untilEnded: true, roundsRemaining: 1,
      description: careRemaining ? `Tending to ${afflictionName} · ${careRemaining} rounds to go.`
        : `Tended ${afflictionName}. The ally’s next saving throw is ready.`,
      empathicTreatment: { kind, affliction: afflictionName, careRemaining },
    };
    onEffectsChange((current) => current.some((entry) => entry.id === id) ? current : [...current, effect].slice(-20));
    setChoice(id);
    setResult("");
  };

  const resolve = (entry: ActiveEffect) => {
    if (!canResolve) return;
    const save = rollD20Check(Number(modifier));
    const passed = save.natural === 20 || save.natural !== 1 && save.total >= Number(dc);
    const immuneToCondition = Boolean(condition) && immuneConditions.includes(condition);
    const notes = [Number(damage) ? `${damage} HP damage` : "", immuneToCondition ? "" : condition, other.trim()].filter(Boolean);
    const outcome = passed ? "The ally succeeds without transferring any effects."
      : `The witch takes the failed save’s effects${notes.length ? `: ${notes.join(", ")}` : ""}. She does not contract the affliction.`;
    const effectId = consequencePrefix + condition.toLowerCase();
    const consequence: ActiveEffect | undefined = !passed && condition && !immuneToCondition ? {
      id: effectId, name: `${condition} · Empathic Healing`, target: "self", bonus: 0, roundsRemaining: Number(conditionRounds),
      description: "Effect of the patient’s failed save. The witch does not have the poison or disease.",
    } : undefined;
    if (!passed && Number(damage)) onDamage(Number(damage));
    onEffectsChange((current) => {
      const remaining = current.find(({ id }) => id === consequence?.id)?.roundsRemaining ?? 0;
      const settled = current.filter(({ id }) => id !== entry.id && id !== consequence?.id);
      return consequence ? [...settled, { ...consequence, roundsRemaining: Math.max(remaining, consequence.roundsRemaining) }].slice(-20) : settled;
    });
    setResult(`${entry.name} · Save ${save.total} (rolled ${save.natural}) vs. DC ${dc}. ${outcome}${!passed && immuneToCondition ? ` You are immune to ${condition.toLowerCase()}.` : ""}`);
  };

  return <section className="class-options" aria-label="Hedge Witch Empathic Healing">
    <article>
      <h3>Empathic Healing</h3>
      <p>Tend poison as a standard action or disease for one hour. If the ally fails its next save, you take the effects.</p>
      <label>Patient<input value={patient} maxLength={54} onChange={(event) => {
        setPatient(event.target.value);
        setTending(false);
        setResult("");
      }} /></label>
      <label>Affliction type<select value={kind} onChange={(event) => setKind(event.target.value === "disease" ? "disease" : "poison")}>
        <option value="poison">Poison</option><option value="disease">Disease</option>
      </select></label>
      <label>Affliction name<input value={affliction} maxLength={95} onChange={(event) => setAffliction(event.target.value)} /></label>
      <label><input type="checkbox" checked={tending} onChange={(event) => setTending(event.target.checked)} />
        Ally is afflicted and you are tending to them</label>
      <label><input type="checkbox" checked={tableImmune} onChange={(event) => setTableImmune(event.target.checked)} />
        The witch is immune to this affliction</label>
      {immune && <p>Immunity prevents this treatment.</p>}
      <button type="button" disabled={!canStart} title={startRestriction} onClick={start}>Tend the ally</button>
      {selected && treatment && <fieldset>
        <legend>Active treatment</legend>
        <label>Tended ally<select value={selected.id} onChange={(event) => setChoice(event.target.value)}>
          {active.map((entry) => <option value={entry.id} key={entry.id}>{entry.name}</option>)}
        </select></label>
        <output aria-label="Empathic Healing treatment">{selected.description}</output>
        {treatment.careRemaining > 0 ? <button type="button" disabled={Boolean(restriction ?? longRestriction)} title={restriction ?? longRestriction}
          onClick={() => onEffectsChange((current) => current.map((entry) => entry.id === selected.id ? advanceEmpathicTreatment(entry, 600) : entry))}>
          Record completed hour of care</button> : <>
          <label>Ally’s save modifier<input type="number" min="-99" max="99" value={modifier} onChange={(event) => setModifier(event.target.value)} /></label>
          <label>Affliction save DC<input type="number" min="1" max="999" value={dc} onChange={(event) => setDc(event.target.value)} /></label>
          <label>Hit point damage on failure<input type="number" min="0" max="999" value={damage} onChange={(event) => setDamage(event.target.value)} /></label>
          <label>Condition on failure<select value={condition} onChange={(event) => setCondition(event.target.value)}>
            <option value="">None</option>{conditions.map((name) => <option key={name}>{name}</option>)}
          </select></label>
          {condition && <label>Rounds of the condition<input type="number" min="1" max="99999" value={conditionRounds}
            onChange={(event) => setConditionRounds(event.target.value)} /></label>}
          <label>Other effects on failure<input value={other} maxLength={160} onChange={(event) => setOther(event.target.value)} /></label>
          <button type="button" disabled={!canResolve} onClick={() => resolve(selected)}>Resolve ally’s next save</button>
        </>}
        <button type="button" onClick={() => onEffectsChange((current) => current.filter(({ id }) => id !== selected.id))}>Cancel treatment</button>
      </fieldset>}
      {result && <output aria-label="Empathic Healing result">{result}</output>}
    </article>
  </section>;
}
