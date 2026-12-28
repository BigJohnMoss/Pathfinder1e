import { useState } from "react";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

export const unswornTonguesUsedId = "unsworn-tongues-minutes-used";
export const unswornTonguesEffectId = "unsworn-tongues-effect";

export const witchTonguesUsedId = "witch-tongues-minutes-used";
export const witchTonguesEffectId = "witch-tongues-effect";

export function TonguesHex({ caster, level, used, effect, restriction, onUse, onEnd }: {
  caster: "Shaman" | "Witch";
  restriction?: string;
  level: number;
  used: number;
  effect: ActiveEffect | undefined;
  onUse: (used: number, effect: ActiveEffect) => void;
  onEnd: () => void;
}) {
  const [minutes, setMinutes] = useState("1");
  const available = Math.max(0, level - used);
  const duration = Number(minutes);
  const canUse = !restriction && !effect && Number.isInteger(duration) && duration > 0 && duration <= available;
  const description = level >= 5 ? "Speak and understand spoken languages." : "Understand spoken languages.";

  return (
    <section className="class-options" aria-label={caster === "Witch" ? "Witch Tongues" : "Tongues hex"}>
      <article>
        <h3>Tongues</h3>
        <p>{description}</p>
        <p aria-label="Tongues minutes remaining">{available}/{level} minutes remaining today</p>
        <label>Tongues duration in minutes<input type="number" min="1" max={Math.max(1, available)}
          value={minutes} onChange={(event) => setMinutes(event.target.value)} /></label>
        <button type="button" disabled={!canUse} title={restriction} onClick={() => {
          if (!canUse) return;
          onUse(used + duration, {
            id: caster === "Shaman" ? unswornTonguesEffectId : witchTonguesEffectId, name: "Tongues hex", description, target: "self", bonus: 0, roundsRemaining: duration * 10,
          });
        }}>Use Tongues</button>
        {effect && <p>{effect.roundsRemaining} rounds remaining.</p>}
        {effect && <button type="button" onClick={onEnd}>End Tongues</button>}
      </article>
    </section>
  );
}
