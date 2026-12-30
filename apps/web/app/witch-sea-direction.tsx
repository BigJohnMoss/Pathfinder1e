import { useState } from "react";

export const seaKnowDirectionId = "witch-sea-witch-know-direction-sp-1";

export function SeaKnowDirection({ restriction }: { restriction?: string }) {
  const [nearWater, setNearWater] = useState(false);
  const [hasNorth, setHasNorth] = useState(true);
  const [result, setResult] = useState("");
  return <section className="class-options" aria-label="Sea Witch Know Direction">
    <article>
      <h3>Know Direction</h3>
      <label><input type="checkbox" checked={nearWater} onChange={(event) => {
        setNearWater(event.target.checked);
        setResult("");
      }} /> Near a body of water at least 1 mile across</label>
      <label><input type="checkbox" checked={hasNorth} onChange={(event) => {
        setHasNorth(event.target.checked);
        setResult("");
      }} /> North exists here</label>
      <button type="button" disabled={!nearWater || Boolean(restriction)} onClick={() => {
        setResult(hasNorth ? "You know the direction of north at this position." : "This location has no north for the spell to reveal.");
      }}>Use Know Direction (standard action)</button>
      {restriction && <p role="status">{restriction}</p>}
      {result && <output aria-label="Know Direction result" aria-live="polite">{result}</output>}
    </article>
  </section>;
}
