import { useState } from "react";

export const symbiosisJetId = "witch-symbiosis-jet";

export function SymbiosisJet({ used, restriction, onJet }: {
  used: boolean;
  restriction?: string;
  onJet: (distance: number) => void;
}) {
  const [underwater, setUnderwater] = useState(false);
  const [clearRoute, setClearRoute] = useState(false);
  const [distance, setDistance] = useState("200");
  const [result, setResult] = useState("");
  const feet = Number(distance);
  const ready = !used && !restriction && underwater && clearRoute && Number.isInteger(feet) && feet > 0 && feet <= 200;

  return <section className="class-options" aria-label="Symbiosis Jet">
    <article>
      <h3>Symbiosis Jet</h3>
      <label><input type="checkbox" checked={underwater} onChange={(event) => setUnderwater(event.target.checked)} /> You are underwater</label>
      <label><input type="checkbox" checked={clearRoute} onChange={(event) => setClearRoute(event.target.checked)} /> The route straight behind you is clear</label>
      <label>Symbiosis Jet distance (feet) <input type="number" min={1} max={200} value={distance} onChange={(event) => setDistance(event.target.value)} /></label>
      <button type="button" disabled={!ready} onClick={() => {
        if (!ready) return;
        onJet(feet);
        setResult(`Moved ${feet} feet straight backward. This movement provokes zero attacks of opportunity.`);
      }}>Jet backward (full-round action)</button>
      {restriction && <p role="status">{restriction}</p>}
      {used && <p>Jet used this round.</p>}
      {result && <output aria-label="Symbiosis Jet result" aria-live="polite">{result}</output>}
    </article>
  </section>;
}
