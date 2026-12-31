import { useState } from "react";
import { rollDice } from "../../../packages/engine/src/index.js";
import { roundsPerMinute } from "../../../packages/engine/src/resist-energy.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";
import type { DailyResource } from "./class-features";

export const soulWalkerEffectId = "witch-soul-walker";
export const soulWalkerResourceId = "soulWalkerMinutes";
export const soulWalkerFeatureId = "witch-medium-soul-walker-ex-20";

export function SoulWalker({ resource, effect, onEffect, onEnd, restriction }: {
  resource: DailyResource;
  effect?: ActiveEffect;
  onEffect: (effect: ActiveEffect) => void;
  onEnd: () => void;
  restriction?: string;
}) {
  const maximum = resource.maximum ?? 0;
  const remaining = Math.max(0, maximum - resource.used);
  const [minutes, setMinutes] = useState("1");
  const [damage, setDamage] = useState("");
  const [corporeal, setCorporeal] = useState(true);
  const [effectResult, setEffectResult] = useState("");
  const duration = Number(minutes);
  const allowed = Number.isSafeInteger(duration) && duration > 0 && duration <= remaining && !effect && !restriction;
  const start = () => {
    if (!allowed) return;
    resource.onUsedChange(resource.used + duration);
    onEffect({
      id: soulWalkerEffectId, name: "Soul Walker", target: "self",
      bonus: 0, roundsRemaining: duration * roundsPerMinute,
      description: "Incorporeal. Your spells deal half damage to corporeal targets.",
    });
    setEffectResult("");
  };
  const damageAmount = Number(damage);
  const validDamage = Boolean(damage.trim()) && Number.isSafeInteger(damageAmount) && damageAmount >= 0;
  return <section className="class-options" aria-label="Soul Walker">
    <article>
      <h3>Soul Walker</h3>
      <output aria-label="Soul Walker minutes">{remaining} of {maximum} minutes remaining</output>
      {!effect ? <>
        <label>Soul Walker duration (minutes) <input type="number" step={1} min={1} max={remaining} value={minutes} onChange={(event) => setMinutes(event.target.value)} /></label>
        <button type="button" disabled={!allowed} title={restriction} onClick={start}>Enter Soul Walker</button>
      </> : <>
        <output aria-label="Soul Walker duration">Incorporeal for {effect.roundsRemaining} rounds</output>
        <p>Pass through most solid objects while adjacent to their exterior. Force effects block this movement. You can’t manipulate corporeal objects or grapple, and weight-based effects don’t apply.</p>
        <label>Damage from your spell <input type="number" step={1} min={0} value={damage} onChange={(event) => setDamage(event.target.value)} /></label>
        <label><input type="checkbox" checked={corporeal} onChange={(event) => setCorporeal(event.target.checked)} /> Spell target is corporeal</label>
        {validDamage && <output aria-label="Soul Walker spell damage">{corporeal ? Math.floor(damageAmount / 2) : damageAmount} damage</output>}
        <button type="button" onClick={() => {
          const roll = rollDice(1, 100).total;
          setEffectResult(`Rolled ${roll}. The corporeal non-damaging, non-force effect ${roll <= 50 ? "applies" : "fails"}.`);
        }}>Check a corporeal non-damaging effect</button>
        {effectResult && <output aria-label="Soul Walker non-damaging effect result">{effectResult}</output>}
        <button type="button" onClick={onEnd}>End Soul Walker</button>
      </>}
    </article>
  </section>;
}
