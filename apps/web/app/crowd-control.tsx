import { useState } from "react";

export const crowdControlOptionId = "urban-barbarian-crowd-control-adjacency";

export function CrowdControl({ landSpeed, adjacent, onAdjacentChange }: {
  landSpeed: number;
  adjacent: boolean;
  onAdjacentChange: (adjacent: boolean) => void;
}) {
  const [distance, setDistance] = useState("20");
  const feet = Number(distance);
  const valid = Number.isSafeInteger(feet) && feet > 0 && feet <= 9999;
  return <fieldset>
    <legend>Crowd Control</legend>
    <label><input type="checkbox" checked={adjacent} onChange={(event) => onAdjacentChange(event.currentTarget.checked)} />
      Adjacent to two or more enemies
    </label>
    <p>Gain +1 on attack rolls and a +1 dodge bonus to AC while adjacent to at least two enemies.</p>
    <label>Crowd distance in feet<input type="number" min="1" max="9999" value={distance}
      onChange={(event) => setDistance(event.currentTarget.value)} /></label>
    {valid && <output aria-label="Crowd Control movement check">{landSpeed > 0
      ? `${feet} ft. ${feet <= landSpeed ? "within" : "exceeds"} one move (${landSpeed} ft. available)`
      : "You cannot move through the crowd now."}</output>}
  </fieldset>;
}
