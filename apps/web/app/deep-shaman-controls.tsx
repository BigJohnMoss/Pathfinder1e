import { useState, type Dispatch, type SetStateAction } from "react";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

const buoyancyStates = ["Swiftly sinking", "Sinking", "Neutral", "Rising", "Swiftly rising"];
const buoyancyEffectPrefix = "deep-buoyancy-effect-";
const buoyancyCooldownPrefix = "deep-buoyancy-cooldown-";

export function BuoyancyControl({ neutral, onNeutralChange, effects, onEffectsChange }: {
  neutral: boolean;
  onNeutralChange: (neutral: boolean) => void;
  effects: ActiveEffect[];
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [nameInput, setNameInput] = useState("");
  const [buoyancy, setBuoyancy] = useState("Neutral");
  const name = nameInput.trim();
  const key = name.toLowerCase();
  const effectId = buoyancyEffectPrefix + key;
  const cooldownId = buoyancyCooldownPrefix + key;
  const immune = effects.some(({ id }) => id === cooldownId);
  const apply = () => {
    if (!name || immune) return;
    onEffectsChange((current) => current.some(({ id }) => id === cooldownId) ? current : [
      ...current.filter(({ id }) => id !== effectId),
      { id: effectId, name: `Buoyancy Control (${name})`, target: "allies", bonus: 0,
        roundsRemaining: 10, description: `${buoyancy} buoyancy for one minute.` },
      { id: cooldownId, name: `Buoyancy Control cooldown (${name})`, target: "allies", bonus: 0,
        roundsRemaining: 1, daysRemaining: 1, description: "This creature is immune to another use for 24 hours." },
    ]);
  };
  return <section className="class-options" aria-label="Buoyancy Control">
    <article>
      <h3>Buoyancy Control</h3>
      <label><input type="checkbox" checked={neutral} onChange={(event) => onNeutralChange(event.target.checked)} />
        Maintain your neutral buoyancy (standard action to toggle)</label>
      <label>Willing creature<input value={nameInput} maxLength={80 - buoyancyCooldownPrefix.length}
        onChange={(event) => setNameInput(event.target.value)} /></label>
      <label>Creature buoyancy<select value={buoyancy} onChange={(event) => setBuoyancy(event.target.value)}>
        {buoyancyStates.map((state) => <option key={state}>{state}</option>)}
      </select></label>
      <button type="button" disabled={!name || immune} onClick={apply}>Set creature buoyancy</button>
      {immune && <p>This creature can receive Buoyancy Control again after 24 hours.</p>}
    </article>
  </section>;
}
