import { useState } from "react";
import { roundsPerMinute } from "../../../packages/engine/src/resist-energy.js";

export type DrunkenRageControls = {
  points: number;
  maximum: number;
  reserve: number;
  raging: boolean;
  canUseSpeed: boolean;
  swingLimit: number;
};

export function DrunkenRage({ points, maximum, reserve, raging, canUseSpeed, swingLimit, canAct, canDrink, swingPrepared, swingDoubled, canSwing,
  onDrink, onSpend, onSwing, onTimePass }: DrunkenRageControls & {
  canAct: boolean;
  canDrink: boolean;
  swingPrepared: number;
  swingDoubled: boolean;
  canSwing: boolean;
  onDrink: () => void;
  onSpend: (benefit: "speed" | "rage") => void;
  onSwing: (cost: number, doubled: boolean) => void;
  onTimePass: (rounds: number) => void;
}) {
  const [hasDrink, setHasDrink] = useState(false);
  const [minutes, setMinutes] = useState("");
  const [swingCost, setSwingCost] = useState(1);
  const [doubledThreat, setDoubledThreat] = useState(false);
  const swingMaximum = Math.max(1, swingPrepared, Math.min(swingLimit, points));
  const cost = swingPrepared || Math.min(swingCost, swingMaximum);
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
      {swingLimit > 0 && <div className="effect-form">
        <label>Drunken Swing points<select value={cost} disabled={swingPrepared > 0} onChange={(event) => setSwingCost(Number(event.currentTarget.value))}>
          {Array.from({ length: swingMaximum }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}</option>)}
        </select></label>
        <label><input type="checkbox" checked={swingPrepared ? swingDoubled : doubledThreat} disabled={swingPrepared > 0}
          onChange={(event) => setDoubledThreat(event.currentTarget.checked)} />
          Keen or Improved Critical applies to the next melee attack
        </label>
        <button type="button" disabled={!canSpend || !canSwing} onClick={() => onSwing(cost, doubledThreat)}>
          Prepare Drunken Swing
        </button>
        {swingPrepared > 0 && <p>Drunken Swing is ready for the next melee attack this round.</p>}
      </div>}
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
