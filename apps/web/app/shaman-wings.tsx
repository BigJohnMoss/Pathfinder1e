import { useState } from "react";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

export const shamanWingsEffectId = "shaman-wings-grown";
export const shamanWingsFeatherFallId = "shaman-wings-feather-fall";
export const shamanWingsMinutesId = "shaman-wings-minutes-used";
export const shamanWingsPositionId = "shaman-wings-position";

export function ShamanWings({ level, improved, used, effect, featherFall, speed, position, restriction, onGrow, onEnd, onFeatherFall, onPosition }: {
  level: number;
  improved: boolean;
  used: number;
  effect: ActiveEffect | undefined;
  featherFall: ActiveEffect | undefined;
  speed: number | undefined;
  position: string;
  restriction?: string;
  onGrow: (minutes: number) => void;
  onEnd: () => void;
  onFeatherFall: () => void;
  onPosition: (position: string) => void;
}) {
  const [minutes, setMinutes] = useState("1");
  const maximum = level * (improved ? 2 : 1);
  const remaining = Math.max(0, maximum - used);
  const duration = Number(minutes);
  const canGrow = !restriction && !effect && Number.isInteger(duration) && duration > 0 && duration <= remaining;
  const airborne = position === "airborne";
  const falling = position === "falling";
  return <section className="class-options" aria-label="Shaman Wings">
    <article>
      <h3>Wings</h3>
      <p aria-label="Wings minutes remaining">{remaining}/{maximum} minutes remaining today</p>
      <label>Wings duration in minutes<input type="number" min="1" max={Math.max(1, remaining)}
        value={minutes} onChange={(event) => setMinutes(event.target.value)} /></label>
      <button type="button" disabled={!canGrow} title={restriction} onClick={() => onGrow(duration)}>Grow wings</button>
      {effect && <p aria-label="Active wings">{effect.roundsRemaining} rounds remaining · secondary wing attack</p>}
      {effect && <button type="button" disabled={Boolean(restriction)} title={restriction} onClick={onEnd}>Retract wings</button>}
      {effect && level >= 7 && <>
        <p>{speed ?? 0} feet fly speed · {improved ? "average maneuverability" : "poor maneuverability. Land by the end of each turn to avoid falling."}</p>
        <button type="button" disabled={!speed || airborne || Boolean(restriction)} title={restriction} onClick={() => onPosition("airborne")}>Take flight</button>
      </>}
      {airborne && <output aria-label="Wings position">Airborne.</output>}
      {falling && <output aria-label="Wings position">{featherFall ? "Descending with Feather Fall." : "Falling. Resolve the descent and record your landing."}</output>}
      {(airborne || falling) && <button type="button" onClick={() => onPosition("")}>Record wing landing</button>}
      {effect && level >= 3 && <button type="button" disabled={Boolean(restriction)} title={restriction} onClick={onFeatherFall}>Use Wings Feather Fall</button>}
      {featherFall && <p>{featherFall.roundsRemaining} rounds of Wings Feather Fall remaining.</p>}
    </article>
  </section>;
}
