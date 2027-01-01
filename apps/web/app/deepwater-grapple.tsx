import { useState } from "react";

export const deepwaterHoldId = "deepwater-rager-grapple";
export const deepwaterReleasePrefix = "deepwater-rager-release-";

export function DisorientingGrappleCheck({ dc, onResolve }: {
  dc: number;
  onResolve: (modifier: number) => void;
}) {
  const [modifier, setModifier] = useState(0);
  return <div className="effect-form">
    <label>Released opponent Acrobatics modifier
      <input type="number" min="-99" max="99" step="1" value={modifier}
        onChange={(event) => setModifier(Math.max(-99, Math.min(99, Math.trunc(Number(event.currentTarget.value)) || 0)))} />
    </label>
    <button type="button" onClick={() => onResolve(modifier)}>Roll Disorienting Grapple Acrobatics (DC {dc})</button>
  </div>;
}
