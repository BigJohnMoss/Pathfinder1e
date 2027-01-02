import { useState } from "react";

export function TerrifyingVisage() {
  const [base, setBase] = useState("");
  const dc = Number(base);
  const valid = Number.isSafeInteger(dc) && dc > 0 && dc <= 999;
  return <fieldset>
    <legend>Terrifying Visage</legend>
    <p>Fear effects you create gain +1 to their save DC. Fear spell DCs already include this bonus.</p>
    <label>Other fear effect base DC<input type="number" min="1" max="999" value={base}
      onChange={(event) => setBase(event.currentTarget.value)} /></label>
    {valid && <p>Adjusted save DC <output aria-label="Terrifying Visage fear DC">{dc + 1}</output></p>}
  </fieldset>;
}
