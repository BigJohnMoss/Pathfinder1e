import { useState } from "react";
import type { ActiveEffect } from "../../../packages/types/src/index.js";
import { roundsPerMinute } from "../../../packages/engine/src/resist-energy.js";
import type { DailyResource } from "./class-features";

const timeSightPrefix = "speaker-time-sight-";
export const timeSightTrueSeeingId = timeSightPrefix + "true-seeing";
export const timeSightForesightId = timeSightPrefix + "foresight";
export const timeSightPresciencePrefix = timeSightPrefix + "prescience-";
const prescienceReadyId = timeSightPresciencePrefix + "ready";

export function SpeakerTimeSight({ level, resource, effects, onEffectsChange, armorClass, armorInsight }: {
  level: number;
  resource: DailyResource;
  effects: ActiveEffect[];
  onEffectsChange: (update: (effects: ActiveEffect[]) => ActiveEffect[]) => void;
  armorClass: { normal: number; touch: number; flatFooted: number };
  armorInsight: number;
}) {
  const [minutes, setMinutes] = useState("1");
  const [armorResult, setArmorResult] = useState("");
  const maximum = resource.maximum ?? 0;
  const remaining = Math.max(0, maximum - resource.used);
  const duration = Number(minutes);
  const active = effects.find(({ id }) => id.startsWith(timeSightPrefix));
  const effectId = level >= 18 ? timeSightForesightId : level >= 15 ? prescienceReadyId : timeSightTrueSeeingId;
  const tier = level >= 18 ? "Foresight" : level >= 15 ? "Moment of Prescience" : "True Seeing";
  const canActivate = !active && Number.isInteger(duration) && duration > 0 && duration <= remaining;
  const activate = () => {
    if (!canActivate) return;
    resource.onUsedChange(resource.used + duration);
    setArmorResult("");
    const description = effectId === prescienceReadyId ? "Choose one roll or one incoming attack before it is resolved."
      : effectId === timeSightForesightId ? "You cannot be surprised or flat-footed. Gain +2 insight to AC and Reflex while you retain Dexterity to AC."
      : "See through darkness and visual magic within 120 feet.";
    const effect: ActiveEffect = {
      id: effectId, name: `Time Sight · ${tier}`, target: "self",
      bonus: effectId === prescienceReadyId ? Math.min(20, level) : 0, roundsRemaining: duration * roundsPerMinute, description,
    };
    onEffectsChange((current) => [...current.filter(({ id }) => !id.startsWith(timeSightPrefix)), effect].slice(-20));
  };
  const armPrescience = (kind: "attack" | "save" | "opposed") => onEffectsChange((current) => current.map((effect) =>
    effect.id === prescienceReadyId ? { ...effect, id: timeSightPresciencePrefix + kind } : effect));
  const useAgainstAttack = () => {
    if (active?.id !== prescienceReadyId) return;
    const extra = Math.max(0, active.bonus - armorInsight);
    setArmorResult(`Against that attack: AC ${armorClass.normal + extra}, touch ${armorClass.touch + extra}, flat-footed ${armorClass.flatFooted + extra}.`);
    onEffectsChange((current) => current.filter(({ id }) => id !== prescienceReadyId));
  };

  return <section className="class-options" aria-label="Time Sight">
    <article>
      <h3>Time Sight</h3>
      <p>{remaining} of {maximum} minutes remaining · Standard action · {tier}</p>
      <label>Time Sight minutes<input type="number" min={1} max={Math.max(1, remaining)} value={minutes}
        onChange={(event) => setMinutes(event.target.value)} disabled={Boolean(active)} /></label>
      <button type="button" disabled={!canActivate} onClick={activate}>Activate Time Sight</button>
      {active && <>
        <output aria-label="Time Sight duration">{active.name} · {active.roundsRemaining} rounds remaining</output>
        <p>{active.description}</p>
      </>}
      {active?.id === prescienceReadyId && <fieldset>
        <legend>Apply Moment of Prescience (+{active.bonus} insight)</legend>
        <button type="button" onClick={() => armPrescience("attack")}>Next attack or maneuver</button>
        <button type="button" onClick={() => armPrescience("save")}>Next saving throw</button>
        <button type="button" onClick={() => armPrescience("opposed")}>Next opposed skill or ability check</button>
        <button type="button" onClick={useAgainstAttack}>Armor Class against one attack</button>
      </fieldset>}
      {active?.id.startsWith(timeSightPresciencePrefix) && active.id !== prescienceReadyId
        && <p>Moment of Prescience is assigned to the next matching roll.</p>}
      {armorResult && <output aria-label="Moment of Prescience armor result">{armorResult}</output>}
    </article>
  </section>;
}
