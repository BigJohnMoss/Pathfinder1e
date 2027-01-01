import { useState } from "react";
import { roundsPerMinute } from "../../../packages/engine/src/resist-energy.js";

export type DrunkenRageControls = {
  points: number;
  maximum: number;
  reserve: number;
  raging: boolean;
  canUseSpeed: boolean;
};

export function DrunkenRage({ points, maximum, reserve, raging, canUseSpeed, canAct, canDrink, onDrink, onSpend, onTimePass }: DrunkenRageControls & {
  canAct: boolean;
  canDrink: boolean;
  onDrink: () => void;
  onSpend: (benefit: "speed" | "rage") => void;
  onTimePass: (rounds: number) => void;
}) {
  const [hasDrink, setHasDrink] = useState(false);
  const [minutes, setMinutes] = useState("");
  const elapsed = Number(minutes);
  const canSpend = raging && canAct && points > 0;
  return <fieldset>
    <legend>Drunken Rage</legend>
    <p>Points <output aria-label="Drunken Rage points">{points}</output> / {maximum}</p>
    <p>Extra Rage rounds <output aria-label="Extra Drunken Rage rounds">{reserve}</output></p>
    {raging && <>
      <label><input type="checkbox" checked={hasDrink} onChange={(event) => setHasDrink(event.currentTarget.checked)} />
        I have a serving of ale or strong alcohol available
      </label>
      <button type="button" disabled={!hasDrink || !canDrink || points >= maximum} onClick={() => {
        onDrink();
        setHasDrink(false);
      }}>Drink for Drunken Rage</button>
      <button type="button" disabled={!canSpend || !canUseSpeed} onClick={() => onSpend("speed")}>
        Spend 1 point for +20 ft. land speed
      </button>
      <button type="button" disabled={!canSpend} onClick={() => onSpend("rage")}>Spend 1 point for an extra Rage round</button>
    </>}
    {points + reserve > 0 && <div className="effect-form">
      <label>Minutes elapsed for Drunken Rage<input type="number" min="1" max="60" step="1" value={minutes}
        onChange={(event) => setMinutes(event.currentTarget.value)} /></label>
      <button type="button" disabled={!Number.isInteger(elapsed) || elapsed < 1 || elapsed > 60} onClick={() => {
        onTimePass(elapsed * roundsPerMinute);
        setMinutes("");
      }}>Deduct from Drunken Rage</button>
    </div>}
  </fieldset>;
}
