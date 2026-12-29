import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import {
  herbalistSkill, remedyConditions, remedyInventory, remedyRecipientKey, remedyRecipientPrefix, resolveRemedy, storeRemedyInventory,
} from "../../../packages/engine/src/witch-herb-lore.js";
import { roundsPerMinute } from "../../../packages/engine/src/resist-energy.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";
import { isWrangledCondition } from "./animist-controls";
import { empathicConditionName } from "./witch-empathic-healing";
import { ritualHexFatiguePrefix } from "./ritual-hex";

const suppressionPrefix = "witch-herb-suppressed-";
export const isHerbalSuppression = ({ id }: ActiveEffect) => id.startsWith(suppressionPrefix);
const trimmedName = (name: string) => name.trim().replace(/\s+/g, " ");
const integerInput = (input: string, minimum: number, maximum: number) =>
  Boolean(input.trim()) && Number.isInteger(Number(input)) && Number(input) >= minimum && Number(input) <= maximum;

function conditionSources(effects: ActiveEffect[], condition: string) {
  const sources = effects.filter((effect) => effect.target === "self" &&
    ((isWrangledCondition(effect) && effect.name === condition) || empathicConditionName(effect) === condition))
    .map(({ id, name }) => ({ id, label: isWrangledCondition({ id }) ? "Wrangle Condition" : name, ids: [id] }));
  const fatigue = effects.filter(({ id }) => id.startsWith(ritualHexFatiguePrefix));
  if (condition === "Fatigued" && fatigue.length > 0) {
    sources.push({ id: ritualHexFatiguePrefix, label: "Ritual backlash", ids: fatigue.map(({ id }) => id) });
  }
  return sources;
}

export function HerbLore({ level, capacity, characterName, options, practice, effects, restriction, onOptions, onEffects }: {
  level: number; capacity: number; characterName: string; options: Record<string, string>;
  practice?: { total: number; effectiveRanks: number }; effects: ActiveEffect[]; restriction?: string;
  onOptions: Dispatch<SetStateAction<Record<string, string>>>; onEffects: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [patient, setPatient] = useState("");
  const [self, setSelf] = useState(false);
  const [withinReach, setWithinReach] = useState(false);
  const [ailment, setAilment] = useState("");
  const [condition, setCondition] = useState("Blinded");
  const [sourceId, setSourceId] = useState("");
  const [kind, setKind] = useState<"poison" | "disease" | "condition">("poison");
  const [allowsSave, setAllowsSave] = useState(true);
  const [permanent, setPermanent] = useState(false);
  const [dc, setDc] = useState("15");
  const [circumstance, setCircumstance] = useState("0");
  const [craftDc, setCraftDc] = useState("15");
  const [craftCircumstance, setCraftCircumstance] = useState("0");
  const [result, setResult] = useState("");
  const [craftResult, setCraftResult] = useState("");

  const stock = remedyInventory(options, capacity);
  const name = trimmedName(patient);
  const treatingSelf = self || Boolean(name && name.toLowerCase() === trimmedName(characterName).toLowerCase());
  const recipient = treatingSelf ? "Self" : name;
  const recipientKey = remedyRecipientKey(name, treatingSelf);
  const treated = Boolean(recipient && options[recipientKey]);
  const needsCheck = allowsSave || kind === "condition";
  const training = Boolean(practice?.effectiveRanks);
  const alchemyOrRemedyCheckEffects = effects.filter((effect) => effect.target === "skillChecks"
    && (!effect.skillIds?.length || effect.skillIds.includes(herbalistSkill)));
  const skillModifier = (practice?.total ?? 0) + alchemyOrRemedyCheckEffects.reduce((total, effect) => total + effect.bonus, 0);
  const targetDc = kind === "condition" && !allowsSave ? 25 : Number(dc);
  const conditionName = kind === "condition" ? condition : trimmedName(ailment);
  const sources = treatingSelf && kind === "condition" ? conditionSources(effects, condition) : [];
  const selectedSource = sources.find(({ id }) => id === sourceId);
  const suppressionId = suppressionPrefix + recipientKey.slice(remedyRecipientPrefix.length);
  const suppression = effects.find(({ id }) => id === suppressionId);
  const canTreat = stock.held > 0 && recipient && (treatingSelf || withinReach) && conditionName && !treated && !restriction
    && (!needsCheck || (training && integerInput(circumstance, -99, 99) && ((!allowsSave && kind === "condition") || integerInput(dc, 1, 999))));

  const storeCounts = (heldChange: number, awayChange: number) => {
    onOptions((current) => {
      const inventory = remedyInventory(current, capacity);
      if (inventory.held + heldChange < 0 || inventory.away + awayChange < 0) return current;
      return storeRemedyInventory(current, { held: inventory.held + heldChange, away: inventory.away + awayChange });
    });
  };
  const consumeSkillEffects = (current: ActiveEffect[]) => current.filter((entry) =>
    !entry.consumeOnUse || !alchemyOrRemedyCheckEffects.some(({ id }) => id === entry.id));
  const administer = () => {
    if (!canTreat) return;
    const roll = needsCheck ? rollD20Check(skillModifier + Number(circumstance)) : undefined;
    const outcome = resolveRemedy({ witchLevel: level, kind, allowsSave, permanent, total: roll?.total ?? 0, dc: targetDc });
    const description = {
      ineffective: "The affliction allows no save. The remedy is ineffective.",
      failed: "The check failed. The remedy is spent.",
      permanent: "The condition is permanent and remains.",
      removed: kind === "condition" ? "The condition is removed." : "The affliction ends.",
      suppressed: "The affliction is suppressed for 1 minute.",
    }[outcome];
    onOptions((current) => {
      const inventory = remedyInventory(current, capacity);
      if (!inventory.held || current[recipientKey]) return current;
      return storeRemedyInventory({ ...current, [recipientKey]: recipient }, { held: inventory.held - 1, away: inventory.away });
    });
    onEffects((current) => {
      const afterRoll = roll ? consumeSkillEffects(current) : current;
      if (outcome === "removed" && selectedSource) return afterRoll.filter(({ id }) => !selectedSource.ids.includes(id));
      if (outcome !== "suppressed") return afterRoll;
      const effect: ActiveEffect = {
        id: suppressionId, name: `Remedy · ${recipient}`, target: treatingSelf ? "self" : "allies", bonus: 0,
        roundsRemaining: roundsPerMinute, description: `${conditionName} is suppressed.`,
      };
      return [...afterRoll.filter(({ id }) => id !== suppressionId), effect].slice(-20);
    });
    setResult(`${recipient} · ${conditionName}. ${roll ? `Profession check ${roll.total} (rolled ${roll.natural}) vs. DC ${targetDc}. ` : ""}${description}`);
  };
  const rollAlchemy = () => {
    if (!training || !integerInput(craftCircumstance, -99, 99) || !integerInput(craftDc, 1, 999)) return;
    const roll = rollD20Check(skillModifier + Number(craftCircumstance));
    onEffects(consumeSkillEffects);
    setCraftResult(`Profession check ${roll.total} (rolled ${roll.natural}) vs. DC ${craftDc}. ${roll.total >= Number(craftDc) ? "Success." : "Failure."}`);
  };

  return <section className="class-options" aria-label="Herb Witch Herb Lore">
    <article>
      <h3>Herb Lore</h3>
      <output aria-label="Herbal remedy supply">{stock.held} ready · {stock.away} set aside · {capacity} maximum</output>
      <p>Refresh Witch spells while communing with your familiar to prepare remedies. Remedies away from you are inert.</p>
      <button type="button" disabled={!stock.held} onClick={() => storeCounts(-1, 1)}>Set one remedy aside</button>
      <button type="button" disabled={!stock.away} onClick={() => storeCounts(1, -1)}>Return one remedy</button>
      <button type="button" disabled={!stock.away} onClick={() => storeCounts(0, -1)}>Discard one set-aside remedy</button>
      {!training && <p>Put at least one rank in Profession (herbalist) to make treatment and alchemy checks.</p>}
      <fieldset>
        <legend>Administer a remedy</legend>
        <label><input type="checkbox" checked={self} onChange={(event) => {
          setSelf(event.target.checked);
          setSourceId("");
          setResult("");
        }} />Treat yourself</label>
        {!self && <>
          <label>Remedy recipient<input value={patient} maxLength={45} onChange={(event) => {
            setPatient(event.target.value);
            setWithinReach(false);
            setSourceId("");
            setResult("");
          }} /></label>
          {!treatingSelf && <label><input type="checkbox" checked={withinReach} onChange={(event) => setWithinReach(event.target.checked)} />
            Recipient is within reach</label>}
        </>}
        <label>Remedy target ailment<select value={kind} onChange={(event) => {
          const value = event.target.value;
          if (value === "poison" || value === "disease" || value === "condition") setKind(value);
          setAllowsSave(true);
          setSourceId("");
          setPermanent(false);
        }}>
          <option value="poison">Poison</option><option value="disease">Disease</option><option value="condition">Condition</option>
        </select></label>
        {kind === "condition" ? <>
          <label>Condition to treat<select value={condition} onChange={(event) => {
            setCondition(event.target.value);
            setSourceId("");
          }}>{remedyConditions.map((label) => <option key={label}>{label}</option>)}</select></label>
          {sources.length > 0 && <label>Condition source<select value={sourceId} onChange={(event) => setSourceId(event.target.value)}>
            <option value="">Record for another source</option>
            {sources.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
          </select></label>}
          <label><input type="checkbox" checked={permanent} onChange={(event) => setPermanent(event.target.checked)} />
            The condition is permanent</label>
        </> : <label>Poison or disease name<input value={ailment} maxLength={95} onChange={(event) => setAilment(event.target.value)} /></label>}
        <label><input type="checkbox" checked={allowsSave} onChange={(event) => setAllowsSave(event.target.checked)} />
          The source allows a saving throw</label>
        {allowsSave && <label>Remedy save DC<input type="number" min="1" max="999" value={dc} onChange={(event) => setDc(event.target.value)} /></label>}
        {!allowsSave && kind === "condition" && <p>Use DC 25 for a condition from a source without a save.</p>}
        {needsCheck && <label>Remedy circumstance modifier<input type="number" min="-99" max="99" value={circumstance}
          onChange={(event) => setCircumstance(event.target.value)} /></label>}
        {treated && <p>This recipient has already received a remedy today.</p>}
        {suppression && <output aria-label="Remedy suppression">{suppression.description} {suppression.roundsRemaining} rounds remaining.</output>}
        <button type="button" disabled={!canTreat} title={restriction} onClick={administer}>Administer remedy (standard action)</button>
        {result && <output aria-label="Herbal remedy result">{result}</output>}
      </fieldset>
      <details>
        <summary>Use herbalism for alchemy</summary>
        <p>Roll your Profession (herbalist) modifier in place of Craft (alchemy) against the task’s DC.</p>
        <label>Alchemy task DC<input type="number" min="1" max="999" value={craftDc} onChange={(event) => setCraftDc(event.target.value)} /></label>
        <label>Alchemy circumstance modifier<input type="number" min="-99" max="99" value={craftCircumstance}
          onChange={(event) => setCraftCircumstance(event.target.value)} /></label>
        <button type="button" disabled={!training || Boolean(restriction) || !integerInput(craftCircumstance, -99, 99) || !integerInput(craftDc, 1, 999)}
          title={restriction} onClick={rollAlchemy}>Roll herbalist alchemy check</button>
        {craftResult && <output aria-label="Herbalist alchemy result">{craftResult}</output>}
      </details>
    </article>
  </section>;
}
