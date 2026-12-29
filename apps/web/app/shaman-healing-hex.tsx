import { useState } from "react";
import { rollDice } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

export function HealingHex({ caster, classLevel, casterLevel, effects, major = false, restriction, onAddEffect, onHealSelf }: {
  caster: "Shaman" | "Witch";
  major?: boolean;
  restriction?: string;
  classLevel: number;
  casterLevel: number;
  effects: ActiveEffect[];
  onAddEffect: (effect: ActiveEffect) => void;
  onHealSelf: (amount: number) => void;
}) {
  const [self, setSelf] = useState(false);
  const [recipient, setRecipient] = useState("");
  const [result, setResult] = useState("");
  const name = self ? "You" : recipient.trim().replace(/\s+/g, " ");
  const key = self ? "self" : `other-${name.toLowerCase()}`;
  const label = major ? "Major Healing hex" : "Healing hex";
  const cooldownId = `${caster.toLowerCase()}-${major ? "major-" : ""}healing-hex-day-${key}`;
  const locked = effects.some(({ id }) => id === cooldownId);
  const dice = major ? (classLevel >= 15 ? 4 : 3) : (classLevel >= 5 ? 2 : 1);
  const bonus = Math.max(0, Math.min(casterLevel, dice * 5));

  const useHealing = () => {
    if (!name || locked || restriction) return;
    const { total } = rollDice(dice, 8, bonus);
    if (self) onHealSelf(total);
    onAddEffect({
      id: cooldownId, name: `${label} cooldown (${name})`, target: self ? "self" : "allies", bonus: 0,
      roundsRemaining: 1, daysRemaining: 1, description: `This recipient can benefit from ${label} again after 24 hours.`,
    });
    setResult(`${name} · ${total} HP rolled.`);
  };

  return (
    <section className="class-options" aria-label={`${caster} ${label}`}>
      <article>
        <h3>{label}</h3>
        <p>Standard action · touch · {dice}d8 + {bonus} HP</p>
        <label><input type="checkbox" checked={self} onChange={(event) => setSelf(event.target.checked)} /> Heal yourself</label>
        {!self && <label>Willing living creature<input value={recipient} maxLength={50} onChange={(event) => setRecipient(event.target.value)} /></label>}
        <button type="button" disabled={!name || locked || Boolean(restriction)} title={restriction} onClick={useHealing}>Use {label}</button>
        {locked && <p>This recipient can benefit again after 24 hours.</p>}
        {result && <p role="status" aria-label={`${label} result`}>{result}</p>}
      </article>
    </section>
  );
}
