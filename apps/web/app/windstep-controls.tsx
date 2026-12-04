import { useState } from "react";
import { creatureSizes, type CreatureSize } from "../../../packages/engine/src/index.js";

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
