import { useState, type Dispatch, type SetStateAction } from "react";
import { rollDice } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

const siphonPrefix = "witch-flood-siphon-";
export const siphonTemporaryHpId = siphonPrefix + "hp";
export const breathSiphonFeatureId = "witch-flood-walker-breath-siphon-su-10";
export const isBreathSiphonEffect = ({ id }: ActiveEffect) => id.startsWith(siphonPrefix);
export function breathSiphonStrength(effects: ActiveEffect[]) {
  return Math.max(0, ...effects.filter((effect) => isBreathSiphonEffect(effect) && effect.id !== siphonTemporaryHpId).map(({ bonus }) => bonus));
}

export function BreathSiphon({ effects, onEffects }: {
  effects: ActiveEffect[];
  onEffects: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [confirmed, setConfirmed] = useState(false);
  const [direct, setDirect] = useState(false);
  const [intelligence, setIntelligence] = useState("3");
  const [feet, setFeet] = useState("30");
  const [result, setResult] = useState("");
  const [minutes, setMinutes] = useState("10");
  const distance = Number(feet);
  const intellect = Number(intelligence);
  const allowed = confirmed && feet.trim() && Number.isFinite(distance) && distance >= 0 && distance <= 30
    && Number.isInteger(intellect) && intellect >= 3;
  const running = effects.filter(isBreathSiphonEffect);
  const validMinutes = Number.isInteger(Number(minutes)) && Number(minutes) > 0;
  const activate = () => {
    if (!allowed) return;
    const strength = direct ? 6 : 2;
    const duration = direct ? 120 : 60;
    const dice = direct ? 4 : 1;
    const hp = rollDice(dice, 8, 0).total;
    const id = siphonPrefix + (direct ? "enhanced" : "standard");
    const bonusEffect: ActiveEffect = {
      id, name: direct ? "Breath Siphon, enhanced" : "Breath Siphon",
      target: "self", bonus: strength, roundsRemaining: duration * 10,
      description: `+${strength} enhancement to Strength and +1 effective caster level.`,
    };
    onEffects((current) => {
      const existing = current.find((effect) => effect.id === siphonTemporaryHpId);
      const replaceHp = !existing || hp >= existing.bonus;
      const updated = current.filter((effect) => effect.id !== id && (!replaceHp || effect.id !== siphonTemporaryHpId));
      const pool: ActiveEffect = {
        id: siphonTemporaryHpId, name: "Breath Siphon temporary HP", target: "self",
        bonus: hp, roundsRemaining: duration * 10, description: "Temporary HP from Breath Siphon.",
      };
      return [...updated, bonusEffect, ...(replaceHp ? [pool] : [])].slice(-20);
    });
    setConfirmed(false);
    setResult(`Rolled ${hp} temporary HP (${dice}d8). +${strength} Strength and +1 caster level for ${duration} minutes.`);
  };
  return <section className="class-options" aria-label="Breath Siphon">
    <article>
      <h3>Breath Siphon</h3>
      <label><input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} /> A creature died from suffocation or drowning</label>
      <label>Breath Siphon creature Intelligence <input type="number" min={0} step={1} value={intelligence} onChange={(event) => setIntelligence(event.target.value)} /></label>
      <label>Breath Siphon distance (feet) <input type="number" min={0} value={feet} onChange={(event) => setFeet(event.target.value)} /></label>
      <label><input type="checkbox" checked={direct} onChange={(event) => setDirect(event.target.checked)} /> The Flood Walker caused that death</label>
      <button type="button" disabled={!allowed} onClick={activate}>Record Breath Siphon trigger</button>
      {running.length > 0 && <>
        <label>Minutes elapsed for Breath Siphon <input type="number" min={1} step={1} value={minutes} onChange={(event) => setMinutes(event.target.value)} /></label>
        <button type="button" disabled={!validMinutes} onClick={() => onEffects((current) => current.flatMap((effect) => {
          if (!isBreathSiphonEffect(effect)) return [effect];
          const roundsRemaining = effect.roundsRemaining - Number(minutes) * 10;
          return roundsRemaining > 0 ? [{ ...effect, roundsRemaining }] : [];
        }))}>Advance Breath Siphon time</button>
      </>}
      {result && <output aria-label="Breath Siphon result" aria-live="polite">{result}</output>}
    </article>
  </section>;
}
