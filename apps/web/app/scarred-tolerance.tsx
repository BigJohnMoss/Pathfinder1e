import { useState } from "react";
import type { ActiveEffect, ScarredToleranceSave } from "../../../packages/types/src/index.js";
import { scarredToleranceConditions } from "../../../packages/engine/src/scarred-tolerance.js";

export function ScarredTolerance({ level, effects, onRecord, onRetry, onRemove, rollBlocked, immuneConditions = [] }: {
  level: number;
  effects: ActiveEffect[];
  onRecord: (name: string, rounds: number, save?: ScarredToleranceSave) => void;
  onRetry: (effect: ActiveEffect) => void;
  onRemove: (id: string) => void;
  rollBlocked: boolean;
  immuneConditions?: string[];
}) {
  const [pickedCondition, setCondition] = useState("Nauseated");
  const [roundsInput, setRounds] = useState("4");
  const [kind, setKind] = useState<"none" | ScarredToleranceSave["kind"]>("none");
  const [dcInput, setDc] = useState("15");
  const [modifierInput, setModifier] = useState("0");
  const conditions = scarredToleranceConditions(level);
  const condition = conditions.includes(pickedCondition) ? pickedCondition : conditions[0];
  const immune = immuneConditions.includes(condition);
  const rounds = Number(roundsInput);
  const dc = Number(dcInput);
  const modifier = Number(modifierInput);
  const valid = condition && Number.isInteger(rounds) && rounds >= 1 && rounds <= 99999
    && (kind === "none" || (Number.isInteger(dc) && dc >= 1 && dc <= 999
      && Number.isInteger(modifier) && Math.abs(modifier) <= 99));
  return <fieldset>
    <legend>{level >= 5 ? "Improved Tolerance" : "Tolerance"}</legend>
    <label>Incoming condition<select value={condition} onChange={(event) => setCondition(event.currentTarget.value)}>
      {conditions.map((name) => <option key={name}>{name}</option>)}
    </select></label>
    <label>Original condition duration in rounds<input type="number" min="1" max="99999" value={roundsInput}
      onChange={(event) => setRounds(event.currentTarget.value)} /></label>
    <label>Original saving throw<select value={kind} onChange={(event) => setKind(event.currentTarget.value as typeof kind)}>
      <option value="none">No saving throw</option>
      <option value="fortitude">Failed Fortitude save</option>
      <option value="reflex">Failed Reflex save</option>
      <option value="will">Failed Will save</option>
    </select></label>
    {kind !== "none" && <>
      <label>Tolerance save DC<input type="number" min="1" max="999" value={dcInput}
        onChange={(event) => setDc(event.currentTarget.value)} /></label>
      <label>Situational Tolerance save modifier<input type="number" min="-99" max="99" value={modifierInput}
        onChange={(event) => setModifier(event.currentTarget.value)} /></label>
    </>}
    {immune && <p>You are immune to {condition.toLowerCase()}.</p>}
    <button type="button" disabled={!valid || immune} onClick={() => onRecord(condition, rounds, kind === "none" ? undefined : { kind, dc, modifier })}>
      Record condition for Tolerance
    </button>
    {effects.length > 0 && <ul>{effects.map((effect) => <li key={effect.id}>
      <strong>{effect.name}</strong> · <output aria-label={`${effect.name} Tolerance rounds remaining`}>{effect.roundsRemaining}</output> rounds
      {effect.scarredToleranceSave && <button type="button" disabled={!effect.scarredToleranceSave.ready || rollBlocked}
        onClick={() => onRetry(effect)}>Retry save against {effect.name}</button>}
      <button type="button" className="secondary-button" onClick={() => onRemove(effect.id)}>Remove tracked {effect.name}</button>
    </li>)}</ul>}
  </fieldset>;
}
