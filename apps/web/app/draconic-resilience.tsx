import { useState, type Dispatch, type SetStateAction } from "react";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

const prefix = "draconic-resilience-";
export const draconicResilienceSelfId = prefix + "self";

export function DraconicResilience({ level, effects, restriction, onEffectsChange }: {
  level: number;
  effects: ActiveEffect[];
  restriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [self, setSelf] = useState(false);
  const [target, setTarget] = useState("");
  const [canTouch, setCanTouch] = useState(true);
  const name = self ? "Your character" : target.trim().replace(/\s+/g, " ");
  const key = self ? "self" : "ally-" + name.toLowerCase();
  const id = prefix + key;
  const cooldown = prefix + "cooldown-" + key;
  const active = effects.find((effect) => effect.id === id);
  const locked = effects.some((effect) => effect.id === cooldown);
  const canGrant = !restriction && !locked && Boolean(name) && (self || canTouch);
  const immunity = level >= 7 ? "magical sleep and paralysis" : "magical sleep";
  const grant = () => {
    if (!canGrant) return;
    const targetKind = self ? "self" : "allies";
    const lock: ActiveEffect = {
      id: cooldown, name: `Resilience cooldown · ${name}`, target: targetKind, bonus: 0,
      roundsRemaining: 1, daysRemaining: 1, description: "Draconic Resilience can benefit this creature again after 24 hours.",
    };
    const effect: ActiveEffect = {
      id, name: `Draconic Resilience · ${name}`, target: targetKind, bonus: 0,
      roundsRemaining: level, description: `Immune to ${immunity}.`,
    };
    onEffectsChange((current) => current.some((effect) => effect.id === cooldown) ? current
      : [...current.filter((effect) => effect.id !== id), lock, effect].slice(-20));
  };
  return <section className="class-options" aria-label="Draconic Resilience">
    <article>
      <h3>Draconic Resilience</h3>
      <p>Standard action · touch · immunity to {immunity} for {level} round{level === 1 ? "" : "s"}</p>
      <label><input type="checkbox" checked={self} onChange={(event) => setSelf(event.target.checked)} /> Grant Resilience to yourself</label>
      {!self && <>
        <label>Resilience recipient<input maxLength={44} value={target} onChange={(event) => setTarget(event.target.value)} /></label>
        <label><input type="checkbox" checked={canTouch} onChange={(event) => setCanTouch(event.target.checked)} /> You can touch the recipient</label>
      </>}
      <button type="button" disabled={!canGrant} title={restriction} onClick={grant}>Grant Resilience</button>
      {active && <output aria-label="Active Draconic Resilience">{name} · {active.description} {active.roundsRemaining} round{active.roundsRemaining === 1 ? "" : "s"} remaining.</output>}
      {locked && <p>This creature can benefit again after 24 hours.</p>}
    </article>
  </section>;
}
