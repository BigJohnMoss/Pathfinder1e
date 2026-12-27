import { useState } from "react";
import { creatureSizes, rollDice } from "../../../packages/engine/src/index.js";
import type { ActiveEffect, ActiveEffectTarget } from "../../../packages/types/src/index.js";
import { refreshHasteAttackEffect } from "./haste-effect";

export const primalBlessingFeatureId = "shaman-primal-warden-hexes-4";
export const primalBlessingEffectPrefix = "primal-blessing-effect-";
export const primalBlessingSpeedId = `${primalBlessingEffectPrefix}self-speed`;
const primalBlessingLockPrefix = "primal-blessing-day-";

export function primalBlessingSizeChange(effects: ActiveEffect[]) {
  if (effects.some(({ id }) => id === primalBlessingEffectPrefix + "self-enlarged")) return 1;
  return effects.some(({ id }) => id === primalBlessingEffectPrefix + "self-reduced") ? -1 : 0;
}

export function primalBlessingSize(size: string, shift: number) {
  const index = creatureSizes.findIndex((entry) => entry === size);
  if (!shift || index < 0) return size;
  return creatureSizes[Math.max(0, Math.min(creatureSizes.length - 1, index + shift))];
}

const normalizedTarget = (name: string) => name.trim().replace(/\s+/g, " ").toLocaleLowerCase().slice(0, 40);
const targetKey = (name: string, self: boolean) => self ? "self" : `other-${normalizedTarget(name)}`;

function resultEffect(roll: number, level: number): {
  result: string;
  modifiers?: ReadonlyArray<readonly [ActiveEffectTarget, number]>;
  size?: "enlarged" | "reduced";
  haste?: boolean;
} {
  switch (roll) {
    case 1:
      return { result: "–2 on attack rolls, saving throws, and skill checks.", modifiers: [["attackRolls", -2], ["fortitude", -2], ["reflex", -2], ["will", -2], ["skillChecks", -2]] as const };
    case 2: {
      const enlarged = rollDice(1, 2).total === 1;
      return { result: enlarged ? "Enlarged one size category." : "Reduced one size category.", size: enlarged ? "enlarged" : "reduced" };
    }
    case 3:
      return { result: "+20 ft. enhancement bonus to base speed.", modifiers: [["landSpeed", 20]] as const };
    case 4:
      return { result: "Attacks against this target have a 20% miss chance.", modifiers: [["concealment", 20]] as const };
    case 5:
      return { result: "+2 luck bonus on attacks, saves, and Armor Class.", modifiers: [["attackRolls", 2], ["fortitude", 2], ["reflex", 2], ["will", 2], ["armorClass", 2]] as const };
    default:
      return { result: `Haste for ${level} rounds.`, haste: true };
  }
}

export function PrimalBlessing({ level, effects, onEffectsChange }: {
  level: number;
  effects: ActiveEffect[];
  onEffectsChange: (update: (current: ActiveEffect[]) => ActiveEffect[]) => void;
}) {
  const [self, setSelf] = useState(false);
  const [target, setTarget] = useState("");
  const [distance, setDistance] = useState("");
  const [result, setResult] = useState("");
  const name = self ? "You" : target.trim();
  const key = targetKey(target, self);
  const lockId = primalBlessingLockPrefix + key;
  const locked = effects.some(({ id }) => id === lockId);
  const inRange = self || Boolean(distance.trim() && Number(distance) >= 0 && Number(distance) <= 30);
  const die = level >= 12 ? 6 : 4;
  const apply = () => {
    if (!name || !inRange || locked) return;
    const outcome = resultEffect(rollDice(1, die).total, level);
    onEffectsChange((current) => {
      if (current.some(({ id }) => id === lockId)) return current;
      const base = `${primalBlessingEffectPrefix}${key}-`;
      const makeEffect = (id: string, target: ActiveEffectTarget, bonus: number): ActiveEffect => ({
        id: base + id,
        name: `Primal Blessing · ${name}`,
        description: outcome.result,
        target,
        bonus,
        roundsRemaining: outcome.haste ? level : 10,
      });
      const remaining = current.filter(({ id }) => !id.startsWith(base));
      const applied = self && outcome.haste ? refreshHasteAttackEffect(remaining, level) : remaining;
      const modifiers = self && outcome.modifiers
        ? outcome.modifiers.map(([effect, bonus]) => makeEffect(effect === "landSpeed" ? "speed" : effect, effect, bonus))
        : outcome.size && self ? [makeEffect(outcome.size, "self", 0)] : [makeEffect("result", self ? "self" : "allies", 0)];
      const marker: ActiveEffect = {
        id: lockId,
        name: `Primal Blessing daily limit · ${name}`,
        description: "This recipient cannot receive another Primal Blessing for one day.",
        target: "self",
        bonus: 0,
        roundsRemaining: 1,
        daysRemaining: 1,
      };
      return [...applied, ...modifiers, marker].slice(-20);
    });
    setResult(`${name}: ${outcome.result}`);
  };
  return <section className="class-options" aria-label="Primal Blessing">
    <article>
      <h3>{level >= 12 ? "Greater Primal Blessing" : "Primal Blessing"}</h3>
      <label><input type="checkbox" checked={self} onChange={(event) => setSelf(event.target.checked)} /> Bless yourself</label>
      {!self && <>
        <label>Blessing recipient<input value={target} maxLength={40} onChange={(event) => setTarget(event.target.value)} /></label>
        <label>Recipient distance in feet<input type="number" min="0" max="30" value={distance}
          onChange={(event) => setDistance(event.target.value)} /></label>
      </>}
      <button type="button" disabled={!name || !inRange || locked} onClick={apply}>Use Primal Blessing (1d{die})</button>
      {locked && <p>This recipient has a one-day lockout.</p>}
      {result && <output aria-label="Primal Blessing result" aria-live="polite">{result}</output>}
    </article>
  </section>;
}
