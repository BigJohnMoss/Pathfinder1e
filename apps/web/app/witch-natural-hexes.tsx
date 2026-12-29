import { useState } from "react";
import { rollDice } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

type Caster = "Shaman" | "Witch";
export const trimmedNailsId = "witch-hex-trimmed-nails";
export const prehensileHairEffectId = (caster: Caster) => `${caster.toLowerCase()}-prehensile-hair`;
export const prehensileHairMinutesId = (caster: Caster) => `${prehensileHairEffectId(caster)}-minutes-used`;

export function NailsHex({ trimmed, restriction, onTrim }: {
  trimmed?: ActiveEffect;
  restriction?: string;
  onTrim: (effect: ActiveEffect) => void;
}) {
  const days = trimmed?.daysRemaining ?? 0;
  return <section className="class-options" aria-label="Nails hex">
    <article>
      <h3>Nails</h3>
      <p>Two secondary claw attacks while your nails are long.</p>
      {days > 0 ? <output aria-label="Nails regrowth">Regrow in {days} day{days === 1 ? "" : "s"}.</output>
        : <button type="button" disabled={Boolean(restriction)} title={restriction} onClick={() => {
          const { total } = rollDice(1, 4, 0);
          onTrim({ id: trimmedNailsId, name: "Trimmed witch nails", target: "self", bonus: 0,
            roundsRemaining: 1, daysRemaining: total, description: "Nails regrow in 1d4 days." });
        }}>Trim nails</button>}
    </article>
  </section>;
}

export function PrehensileHairHex({ caster, level, strength, used, effect, restriction, onUse, onEnd }: {
  caster: Caster;
  level: number;
  strength: number;
  used: number;
  effect?: ActiveEffect;
  restriction?: string;
  onUse: (effect: ActiveEffect, minutes: number) => void;
  onEnd: () => void;
}) {
  const [minutes, setMinutes] = useState("1");
  const remaining = Math.max(0, level - used);
  const duration = Number(minutes);
  const canUse = !restriction && !effect && Number.isInteger(duration) && duration > 0 && duration <= remaining;
  return <section className="class-options" aria-label={`${caster} Prehensile Hair`}>
    <article>
      <h3>Prehensile Hair</h3>
      <p>10-foot reach · Strength {strength} for your hair · secondary natural attack</p>
      <p>Use your hair to manipulate nonweapon objects.</p>
      <p aria-label="Prehensile Hair minutes remaining">{remaining}/{level} minutes remaining today</p>
      <label>Hair duration in minutes<input type="number" min="1" max={Math.max(1, remaining)} value={minutes}
        onChange={(event) => setMinutes(event.target.value)} /></label>
      <button type="button" disabled={!canUse} title={restriction} onClick={() => {
        if (!canUse) return;
        onUse({ id: prehensileHairEffectId(caster), name: "Prehensile Hair", target: "self", bonus: 0,
          roundsRemaining: duration * 10, description: "Your hair can reach 10 feet and make a secondary natural attack." }, duration);
      }}>Extend prehensile hair</button>
      {effect && <>
        <output aria-label="Active Prehensile Hair">{effect.roundsRemaining} rounds remaining</output>
        <button type="button" disabled={Boolean(restriction)} title={restriction} onClick={onEnd}>Retract hair</button>
      </>}
    </article>
  </section>;
}
