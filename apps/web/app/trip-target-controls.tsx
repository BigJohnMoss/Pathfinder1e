import { useState } from "react";
import { creatureSizes, type combatManeuverSize, type CreatureSize } from "../../../packages/engine/src/index.js";

export type TripSize = ReturnType<typeof combatManeuverSize>;

export function useTripTarget(largestTarget: CreatureSize = "colossal") {
  const [size, setSize] = useState<CreatureSize>("medium");
  const [legs, setLegs] = useState(2);
  const [immune, setImmune] = useState(false);
  const sizeAllowed = creatureSizes.indexOf(size) <= creatureSizes.indexOf(largestTarget);
  return { size, setSize, legs, setLegs, immune, setImmune, sizeAllowed, legal: sizeAllowed && !immune, legAdjustment: Math.max(0, legs - 2) * 2 };
}

export function TripTargetControls({ prefix, trip, target }: {
  prefix: string;
  trip: TripSize;
  target: ReturnType<typeof useTripTarget>;
}) {
  return <>
    <label>{prefix} target size<select value={target.size} onChange={(event) => target.setSize(event.target.value as CreatureSize)}>
      {creatureSizes.map((size) => <option value={size} key={size}>{size}</option>)}
    </select></label>
    <label>{prefix} target legs<input type="number" min="2" max="99" value={target.legs}
      onChange={(event) => target.setLegs(Math.max(2, Math.min(99, Math.trunc(Number(event.target.value)) || 2)))} /></label>
    <label className="attack-damage-toggle">
      <input type="checkbox" checked={target.immune} onChange={(event) => target.setImmune(event.target.checked)} />
      {prefix} target cannot be tripped
    </label>
    <p>{trip.sizeBonus > 0 && `Count as ${trip.effectiveSize} for trip. `}
      {target.sizeAllowed ? `Largest trippable size is ${trip.largestTarget}.` : `Target is too large to trip. Largest trippable size is ${trip.largestTarget}.`}
      {target.legAdjustment > 0 && ` Additional legs add ${target.legAdjustment} CMD.`}
    </p>
  </>;
}
