import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

const conditionRules = [
  { names: ["Fatigued", "Shaken", "Sickened"], dc: 15, automaticAt: 5 },
  { names: ["Dazed", "Staggered"], dc: 20, automaticAt: 9 },
  { names: ["Exhausted", "Frightened", "Nauseated"], dc: 25, automaticAt: 13 },
  { names: ["Blinded", "Deafened", "Paralyzed", "Stunned"], dc: 30, automaticAt: 17 },
].flatMap(({ names, ...rule }) => names.map((name) => ({ name, ...rule })));
const offerPrefix = "animist-wrangle-offer-";
const conditionPrefix = "animist-wrangle-condition-";

export function WrangleCondition({ level, diplomacy, resource, effects, onEffectsChange }: {
  level: number;
  diplomacy: number;
  resource: { used: number; maximum: number | null; onUsedChange: (used: number) => void };
  effects: ActiveEffect[];
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [conditionName, setConditionName] = useState("Fatigued");
  const [durationInput, setDurationInput] = useState("1");
  const [aidInput, setAidInput] = useState("0");
  const [result, setResult] = useState("");
  const condition = conditionRules.find(({ name }) => name === conditionName) ?? conditionRules[0];
  const offer = effects.find(({ id }) => id.startsWith(offerPrefix));
  const remaining = Math.max(0, (resource.maximum ?? 0) - resource.used);
  const duration = Number(durationInput);
  const aid = Number(aidInput);
  const automatic = level >= condition.automaticAt;
  const validCheck = Number.isInteger(duration) && duration > 0 && duration <= 99999
    && Number.isSafeInteger(aid) && aid >= 0;
  const canUse = remaining > 0 && !offer && (automatic || validCheck);

  const wrangle = () => {
    if (!canUse) return;
    resource.onUsedChange(resource.used + 1);
    if (automatic) {
      setResult(`${condition.name} ends on the target automatically.`);
      return;
    }
    const roll = rollD20Check(diplomacy + 2 * aid);
    const margin = roll.total - condition.dc;
    const answer = `Diplomacy ${roll.total} vs. DC ${condition.dc}.`;
    if (margin >= 0) {
      setResult(`${answer} ${condition.name} ends on the target.`);
      return;
    }
    const involuntary = margin <= -10;
    const offered = margin >= -5;
    if (involuntary || offered) onEffectsChange((current) => [...current, {
      id: (involuntary ? conditionPrefix : offerPrefix) + Date.now(),
      name: condition.name,
      target: "self",
      roundsRemaining: duration,
      bonus: 0,
      description: involuntary ? "You gain this condition from Wrangle Condition. The target still has it."
        : "You can choose to take this condition from the target.",
    }]);
    setResult(`${answer} ${involuntary ? "You and the target both have the condition."
      : offered ? "The condition offers to transfer to you." : "The condition stays on the target."}`);
  };
  const resolveOffer = (accept: boolean) => {
    if (!offer) return;
    onEffectsChange((current) => current.flatMap((effect) => {
      if (effect.id !== offer.id) return [effect];
      return accept ? [{ ...effect, id: conditionPrefix + effect.id.slice(offerPrefix.length),
        description: "You accepted this condition. The original target is free of it." }] : [];
    }));
    setResult(accept ? `${offer.name} ends on the target and transfers to you.` : "The condition stays on the target.");
  };

  return <section className="class-options" aria-label="Wrangle Condition">
    <article>
      <h3>Wrangle Condition</h3>
      <p>Standard action · one other creature within 30 feet · {remaining} of {resource.maximum} uses remaining</p>
      <label>Target condition<select value={conditionName} onChange={(event) => setConditionName(event.target.value)}>
        {conditionRules.map(({ name }) => <option key={name}>{name}</option>)}
      </select></label>
      {automatic ? <p>This condition ends automatically at Shaman level {level}.</p> : <>
        <p>Diplomacy DC {condition.dc}</p>
        <label>Successful Aid Another checks from other shamans
          <input type="number" min={0} value={aidInput} onChange={(event) => setAidInput(event.target.value)} />
        </label>
        <label>Condition rounds remaining<input type="number" min={1} max={99999} value={durationInput}
          onChange={(event) => setDurationInput(event.target.value)} /></label>
      </>}
      <button type="button" disabled={!canUse} onClick={wrangle}>{automatic ? "Remove condition" : "Roll Wrangle Condition"}</button>
      {offer && <div>
        <p>{offer.name} can transfer to you for {offer.roundsRemaining} remaining rounds.</p>
        <button type="button" onClick={() => resolveOffer(true)}>Accept condition transfer</button>
        <button type="button" className="secondary-button" onClick={() => resolveOffer(false)}>Decline condition transfer</button>
      </div>}
      {result && <output aria-label="Wrangle Condition result">{result}</output>}
    </article>
  </section>;
}
