import { useState, type Dispatch, type SetStateAction } from "react";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

export const furyEffectPrefix = "fury-hex-shaman-";
const cooldownPrefix = "fury-hex-cooldown-";
export const selfFuryBonus = (effects: ActiveEffect[]) =>
  effects.find(({ id }) => id === furyEffectPrefix + "self")?.bonus ?? 0;

export function FuryHex({ level, wisdomModifier, effects, restriction, onEffectsChange }: {
  level: number;
  wisdomModifier: number;
  effects: ActiveEffect[];
  restriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [self, setSelf] = useState(false);
  const [target, setTarget] = useState("");
  const [distance, setDistance] = useState("30");
  const name = self ? "Your character" : target.trim().replace(/\s+/g, " ");
  const key = self ? "self" : "ally-" + name.toLowerCase();
  const id = furyEffectPrefix + key;
  const cooldown = cooldownPrefix + key;
  const duration = Math.max(0, wisdomModifier);
  const bonus = 2 + Number(level >= 8) + Number(level >= 16);
  const active = effects.find((effect) => effect.id === id);
  const locked = effects.some((effect) => effect.id === cooldown);
  const inRange = self || Boolean(distance.trim()) && Number(distance) >= 0 && Number(distance) <= 30;
  const canGrant = !restriction && !locked && duration > 0 && inRange && Boolean(name);
  const grant = () => {
    if (!canGrant) return;
    const targetKind = self ? "self" : "allies";
    const lock: ActiveEffect = {
      id: cooldown, name: `Fury cooldown · ${name}`, target: targetKind, bonus: 0, roundsRemaining: 1,
      daysRemaining: 1, description: "Fury can benefit this creature again after 24 hours.",
    };
    const effect: ActiveEffect = {
      id, name: `Fury · Attacks and fear saves · ${name}`, target: targetKind, bonus, roundsRemaining: duration,
      description: `+${bonus} morale to attack rolls and +${bonus} resistance to saving throws against fear.`,
    };
    onEffectsChange((current) => current.some((effect) => effect.id === cooldown) ? current
      : [...current.filter((effect) => effect.id !== id), lock, effect].slice(-20));
  };
  return <section className="class-options" aria-label="Shaman Fury">
    <article>
      <h3>Fury</h3>
      <p>Standard action · one creature within 30 feet · {duration} round{duration === 1 ? "" : "s"}</p>
      <p>+{bonus} morale to attacks and +{bonus} resistance to saves against fear.</p>
      <label><input type="checkbox" checked={self} onChange={(event) => setSelf(event.target.checked)} /> Grant Fury to yourself</label>
      {!self && <>
        <label>Fury recipient<input maxLength={46} value={target} onChange={(event) => setTarget(event.target.value)} /></label>
        <label>Recipient distance in feet<input type="number" min="0" max="30" value={distance} onChange={(event) => setDistance(event.target.value)} /></label>
      </>}
      <button type="button" disabled={!canGrant} title={restriction} onClick={grant}>Grant Fury</button>
      {active && <output aria-label="Active Fury">{name} · {active.roundsRemaining} round{active.roundsRemaining === 1 ? "" : "s"} remaining</output>}
      {locked && <p>This creature can benefit again after 24 hours.</p>}
    </article>
  </section>;
}
