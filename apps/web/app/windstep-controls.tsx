import { useState } from "react";
import { creatureSizes, type CreatureSize } from "../../../packages/engine/src/index.js";

export const windStepAirborneId = "wind-step-airborne";
export const windStepSustainId = "wind-step-sustained";
export const windStepDistanceId = "wind-step-distance";

export function HurricanePunchControls({ target, hits, largestTarget, modifier, swiftUsed, blocked, avoidsOpportunityAttack, onTargetChange, onPunch }: {
  target: string;
  hits: number;
  largestTarget: CreatureSize;
  modifier: number;
  swiftUsed: boolean;
  blocked: boolean;
  avoidsOpportunityAttack: boolean;
  onTargetChange: (value: string) => void;
  onPunch: (modifier: number, cmd: number) => void;
}) {
  const [size, setSize] = useState<CreatureSize>("medium");
  const [cmd, setCmd] = useState(10);
  const [situational, setSituational] = useState(0);
  const allowed = creatureSizes.indexOf(size) <= creatureSizes.indexOf(largestTarget);
  return <fieldset className="precision-damage-controls">
    <legend>Hurricane Punch</legend>
    <label>Hurricane Punch target name<input maxLength={60} value={target} onChange={(event) => onTargetChange(event.target.value)} /></label>
    <p>{Math.min(2, hits)} / 2 unarmed hits on this target this round</p>
    {target.trim() && <>
      <label>Hurricane Punch target size<select value={size} onChange={(event) => setSize(event.target.value as CreatureSize)}>
        {creatureSizes.map((entry) => <option value={entry} key={entry}>{entry}</option>)}
      </select></label>
      <label>Hurricane Punch target CMD<input type="number" min="1" max="999" value={cmd}
        onChange={(event) => setCmd(Math.max(1, Math.min(999, Math.trunc(Number(event.target.value)) || 1)))} /></label>
      <label>Hurricane Punch situational CMB<input type="number" min="-99" max="99" value={situational}
        onChange={(event) => setSituational(Math.max(-99, Math.min(99, Math.trunc(Number(event.target.value)) || 0)))} /></label>
      {!allowed && <p>Target is too large. Largest valid size is {largestTarget}.</p>}
      {hits >= 2 && allowed && avoidsOpportunityAttack && <p>You avoid the usual attack of opportunity from the bull rush.</p>}
    </>}
    <button type="button" disabled={hits < 2 || !allowed || swiftUsed || blocked}
      onClick={() => onPunch(modifier + situational, cmd)}>Roll Hurricane Punch (swift)</button>
  </fieldset>;
}

export function WindStepControls({ distance, airborne, sustainedRounds, kiRemaining, swiftUsed, blocked, windSpeed,
  onWindChange, onMove, onLand, onSpendKi }: {
  distance: number;
  airborne: boolean;
  sustainedRounds: number;
  kiRemaining: number;
  swiftUsed: boolean;
  blocked: boolean;
  windSpeed: number;
  onWindChange: (mph: number) => void;
  onMove: (feet: number, supported: boolean) => void;
  onLand: () => void;
  onSpendKi: (effect: "sustain" | "distance") => void;
}) {
  const [slope, setSlope] = useState(false);
  const [feet, setFeet] = useState<number>();
  const [supported, setSupported] = useState(false);
  const maximum = slope ? Math.floor(distance / 2) : distance;
  const moveFeet = Math.min(maximum, feet ?? maximum);
  const kiUnavailable = kiRemaining < 1 || swiftUsed;
  return <fieldset className="precision-damage-controls">
    <legend>Wind Step</legend>
    <p>{distance} ft. air movement per move action{sustainedRounds > 0 ? ` · Sustained for ${sustainedRounds} more ${sustainedRounds === 1 ? "round" : "rounds"}` : ""}.</p>
    <label className="attack-damage-toggle"><input type="checkbox" checked={slope} onChange={(event) => setSlope(event.target.checked)} />
      Ascend or descend at up to 45 degrees (half distance)
    </label>
    <label>Wind Step movement distance<input aria-label="Wind Step movement distance" type="number" min="0" max={maximum} value={moveFeet}
      onChange={(event) => setFeet(Math.max(0, Math.min(maximum, Math.trunc(Number(event.target.value)) || 0)))} /> ft.</label>
    <label className="attack-damage-toggle"><input type="checkbox" checked={supported} onChange={(event) => setSupported(event.target.checked)} />
      Reach a solid, level surface with this move
    </label>
    <label>Wind speed (mph)<input type="number" min="0" max="300" value={windSpeed}
      onChange={(event) => onWindChange(Math.max(0, Math.min(300, Math.trunc(Number(event.target.value)) || 0)))} /></label>
    <button type="button" disabled={blocked || moveFeet < 1}
      onClick={() => onMove(moveFeet, supported)}>Use Wind Step (move action)</button>
    {airborne && <button type="button" className="secondary-button" onClick={onLand}>Record landing on a solid, level surface</button>}
    <button type="button" disabled={kiUnavailable} onClick={() => onSpendKi("sustain")}>Spend 1 ki to sustain Wind Step (swift)</button>
    <button type="button" disabled={kiUnavailable} onClick={() => onSpendKi("distance")}>Spend 1 ki for 20 ft. more Wind Step (swift)</button>
  </fieldset>;
}
