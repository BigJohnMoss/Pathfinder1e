import { useState, type Dispatch, type SetStateAction } from "react";
import { rollDice } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

const mistPrefix = "waves-mist-shroud-";
const cooldownPrefix = "waves-mist-cooldown-";
export const selfMistShroudId = mistPrefix + "self";
export const mistShroudConcealment = 20;
export const isMistShroud = ({ id }: ActiveEffect) => id.startsWith(mistPrefix);

export function MistShroud({ caster, level, effects, restriction, onEffectsChange }: {
  caster: "Shaman" | "Witch" | "Oracle";
  level: number;
  effects: ActiveEffect[];
  restriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [self, setSelf] = useState(true);
  const [target, setTarget] = useState("");
  const [willing, setWilling] = useState(false);
  const [result, setResult] = useState("");
  const name = self ? "Self" : target.trim().replace(/\s+/g, " ");
  const key = self ? "self" : "ally-" + name.toLowerCase();
  const id = mistPrefix + key;
  const cooldown = cooldownPrefix + key;
  const active = effects.find((effect) => effect.id === id);
  const locked = effects.some((effect) => effect.id === cooldown);
  const charges = 1 + Number(level >= 8) + Number(level >= 16);
  const ready = Boolean((self || (name && willing)) && !locked && !restriction);

  const cast = () => {
    if (!ready) return;
    const mist: ActiveEffect = {
      id, name: `Mist’s Shroud · ${name}`, target: self ? "self" : "allies",
      bonus: charges, roundsRemaining: 10, description: "20% concealment as Blur.",
    };
    const daily: ActiveEffect = {
      id: cooldown, name: `Mist’s Shroud cooldown · ${name}`, target: "allies",
      bonus: 0, roundsRemaining: 1, daysRemaining: 1, description: "This recipient can receive Mist’s Shroud again after 24 hours.",
    };
    onEffectsChange((current) => current.some(({ id }) => id === cooldown) ? current : [...current, daily, mist].slice(-20));
    setResult("");
  };
  const consumeMiss = () => onEffectsChange((current) => current.flatMap((effect) => effect.id !== id ? [effect]
    : effect.bonus > 1 ? [{ ...effect, bonus: effect.bonus - 1 }] : []));
  const checkMiss = () => {
    if (!active) return;
    const roll = rollDice(1, 100).total;
    const misses = roll <= mistShroudConcealment;
    if (misses) consumeMiss();
    setResult(`Rolled ${roll} against 20% concealment. ${misses ? "The attack misses." : "The attack gets through the mist."}`);
  };

  return <section className="class-options" aria-label={`${caster} Mist’s Shroud`}>
    <article>
      <h3>Mist’s Shroud</h3>
      <p>Standard action · touch a willing creature · 20% concealment for one minute or until the mist causes {charges} miss{charges === 1 ? "" : "es"}.</p>
      <label><input type="checkbox" checked={self} onChange={(event) => { setSelf(event.target.checked); setResult(""); }} /> Shroud yourself</label>
      {!self && <>
        <label>Mist recipient<input maxLength={54} value={target} onChange={(event) => { setTarget(event.target.value); setWilling(false); setResult(""); }} /></label>
        <label><input type="checkbox" checked={willing} onChange={(event) => setWilling(event.target.checked)} /> Recipient is willing and within touch range</label>
      </>}
      <button type="button" disabled={!ready} title={restriction} onClick={cast}>Apply Mist’s Shroud</button>
      {locked && <p>{self ? "You can" : `${name} can`} receive Mist’s Shroud again after 24 hours.</p>}
      {active && <>
        <output aria-label="Mist shroud protection">{active.bonus} concealment miss{active.bonus === 1 ? "" : "es"} remaining · {active.roundsRemaining} rounds</output>
        <button type="button" onClick={checkMiss}>Roll mist concealment on an incoming hit</button>
        <button type="button" onClick={consumeMiss}>Record an attack missed due to the mist</button>
      </>}
      {result && <output aria-label="Mist concealment result">{result}</output>}
    </article>
  </section>;
}
