import { useState, type Dispatch, type SetStateAction } from "react";
import { resolveAttackRoll, rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

const conditionRules = [
  { names: ["Fatigued", "Shaken", "Sickened"], dc: 15, automaticAt: 5 },
  { names: ["Dazed", "Staggered"], dc: 20, automaticAt: 9 },
  { names: ["Exhausted", "Frightened", "Nauseated"], dc: 25, automaticAt: 13 },
  { names: ["Blinded", "Deafened", "Paralyzed", "Stunned"], dc: 30, automaticAt: 17 },
].flatMap(({ names, ...rule }) => names.map((name) => ({ name, ...rule })));
const offerPrefix = "animist-wrangle-offer-";
const conditionPrefix = "animist-wrangle-condition-";
const immunityPrefix = "animist-exorcism-immunity-";
const wardPrefix = "animist-exorcism-ward-";
export const isWrangledCondition = ({ id }: Pick<ActiveEffect, "id">) => id.startsWith(conditionPrefix);

export function transferredConditionPenalties(effects: ActiveEffect[], options: { blinded?: boolean; otherConditions?: string[]; ignoreFatigue?: boolean; immuneConditions?: string[] } = {}) {
  const active = new Set([
    ...effects.filter((effect) => isWrangledCondition(effect) && effect.roundsRemaining > 0).map(({ name }) => name),
    ...(options.otherConditions ?? []),
  ]);
  for (const condition of options.immuneConditions ?? []) active.delete(condition);
  const sickened = active.has("Sickened");
  const afraid = active.has("Shaken") || active.has("Frightened");
  const exhausted = active.has("Exhausted");
  const fatigued = active.has("Fatigued") && !options.ignoreFatigue;
  const blinded = active.has("Blinded") || options.blinded === true;
  const deafened = active.has("Deafened");
  const stunned = active.has("Stunned");
  const dazed = active.has("Dazed");
  const paralyzed = active.has("Paralyzed");
  const nauseated = active.has("Nauseated");
  const staggered = active.has("Staggered");
  const castingRestriction = stunned ? "You are stunned and cannot take actions."
    : dazed ? "You are dazed and cannot take actions."
    : nauseated ? "While nauseated, you can take only one move action each turn." : undefined;
  const actionRestriction = castingRestriction ?? (paralyzed ? "While paralyzed, you can take only purely mental actions." : undefined);
  const checkPenalty = -2 * (Number(sickened) + Number(afraid));
  return {
    abilityPenalty: exhausted ? -6 : fatigued ? -2 : 0,
    actionRestriction,
    armorPenalty: -2 * (Number(blinded) + Number(stunned)),
    blinded,
    castingRestriction,
    checkPenalty,
    deafened,
    deniesDexterity: blinded || stunned || paralyzed,
    fullRoundRestriction: actionRestriction ?? (staggered ? "While staggered, you cannot take a full-round action." : undefined),
    initiativePenalty: checkPenalty - (deafened ? 4 : 0),
    exhausted,
    fatigued,
    frightened: active.has("Frightened"),
    movementBlocked: stunned || dazed || paralyzed,
    paralyzed,
    staggered,
    weaponDamagePenalty: sickened ? -2 : 0,
  };
}

export function WrangleCondition({ level, diplomacy, resource, effects, restriction, adjustSelfDuration, immuneConditions = [], onEffectsChange }: {
  level: number;
  diplomacy: number;
  resource: { used: number; maximum: number | null; onUsedChange: (used: number) => void };
  effects: ActiveEffect[];
  restriction?: string;
  adjustSelfDuration?: (condition: string, rounds: number) => number;
  immuneConditions?: string[];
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
  const canUse = !restriction && remaining > 0 && !offer && (automatic || validCheck);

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
    const blocksTransfer = involuntary && immuneConditions.includes(condition.name);
    if ((involuntary && !blocksTransfer) || offered) onEffectsChange((current) => [...current, {
      id: (involuntary ? conditionPrefix : offerPrefix) + Date.now(),
      name: condition.name,
      target: "self",
      roundsRemaining: involuntary ? adjustSelfDuration?.(condition.name, duration) ?? duration : duration,
      bonus: 0,
      description: involuntary ? "You gain this condition from Wrangle Condition. The target still has it."
        : "You can choose to take this condition from the target.",
    }]);
    setResult(`${answer} ${blocksTransfer ? `You are immune to ${condition.name.toLowerCase()}. The condition stays on the target.`
      : involuntary ? "You and the target both have the condition."
      : offered ? "The condition offers to transfer to you." : "The condition stays on the target."}`);
  };
  const resolveOffer = (accept: boolean) => {
    if (!offer) return;
    const blocksTransfer = accept && immuneConditions.includes(offer.name);
    onEffectsChange((current) => current.flatMap((effect) => {
      if (effect.id !== offer.id) return [effect];
      return accept && !blocksTransfer ? [{ ...effect, id: conditionPrefix + effect.id.slice(offerPrefix.length),
        roundsRemaining: adjustSelfDuration?.(effect.name, effect.roundsRemaining) ?? effect.roundsRemaining,
        description: "You accepted this condition. The original target is free of it." }] : [];
    }));
    setResult(blocksTransfer ? `${offer.name} ends on the target. You are immune to the condition.`
      : accept ? `${offer.name} ends on the target and transfers to you.` : "The condition stays on the target.");
  };

  return <section className="class-options" aria-label="Wrangle Condition">
    <article>
      <h3>Wrangle Condition</h3>
      <p>Standard action · one other creature within 30 feet · {remaining} of {resource.maximum} uses remaining</p>
      {restriction && <p role="status">{restriction}</p>}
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

export function AnimistExorcism({ level, wisdomModifier, effects, restriction, onEffectsChange }: {
  level: number;
  wisdomModifier: number;
  effects: ActiveEffect[];
  restriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [entityInput, setEntityInput] = useState("");
  const [targetInput, setTargetInput] = useState("");
  const [saveInput, setSaveInput] = useState("0");
  const [result, setResult] = useState("");
  const entity = entityInput.trim().replace(/\s+/g, " ");
  const target = targetInput.trim().replace(/\s+/g, " ");
  const save = Number(saveInput);
  const dc = 10 + Math.floor(level / 2) + wisdomModifier;
  const immunityId = immunityPrefix + entity.toLowerCase();
  const wardId = wardPrefix + entity.toLowerCase() + " → " + target.toLowerCase();
  const immune = effects.some(({ id }) => id === immunityId);
  const warded = effects.some(({ id }) => id === wardId);
  const canExorcise = !restriction && Boolean(entity && target && saveInput.trim()) && !immune && !warded
    && Number.isInteger(save) && Math.abs(save) <= 999;
  const attempt = () => {
    if (!canExorcise) return;
    const roll = rollD20Check(save);
    const saved = resolveAttackRoll(roll, dc).hit;
    onEffectsChange((current) => [...current, {
      id: saved ? immunityId : wardId,
      name: saved ? `Exorcism immunity: ${entity}` : `Exorcism ward: ${target}`,
      target: "enemy",
      bonus: 0,
      roundsRemaining: 1,
      daysRemaining: 1,
      description: saved ? `${entity} is immune to this animist’s Exorcism for 24 hours.`
        : `${entity} cannot dominate or possess ${target} for 24 hours.`,
    }]);
    setResult(`Will ${roll.total} vs. DC ${dc}. ${saved ? `${entity} resists Exorcism.`
      : `${entity} is expelled or loses control of ${target}.`}`);
  };
  return <section className="class-options" aria-label="Animist Exorcism">
    <article>
      <h3>Exorcism</h3>
      <p>Full-round action · touch the creature or object · possessing entity’s Will DC {dc}</p>
      {restriction && <p role="status">{restriction}</p>}
      <label>Possessing entity<input maxLength={24} value={entityInput} onChange={(event) => setEntityInput(event.target.value)} /></label>
      <label>Possessed creature or object<input maxLength={24} value={targetInput} onChange={(event) => setTargetInput(event.target.value)} /></label>
      <label>Entity Will modifier<input type="number" min={-999} max={999} value={saveInput} onChange={(event) => setSaveInput(event.target.value)} /></label>
      {immune && <p>This entity is immune to your Exorcism for 24 hours.</p>}
      {warded && <p>This entity cannot control this target for 24 hours.</p>}
      <button type="button" disabled={!canExorcise} onClick={attempt}>Roll Exorcism</button>
      {result && <output aria-label="Exorcism result">{result}</output>}
    </article>
  </section>;
}
