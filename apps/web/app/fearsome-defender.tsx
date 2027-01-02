import { useState } from "react";

export type FearsomeDefenderRules = {
  intractable: number;
  demoralizeDc: number;
  silentThreat: number;
  bloodlust: boolean;
};

export function FearsomeDefender({ intractable, demoralizeDc, silentThreat, bloodlust }: FearsomeDefenderRules) {
  const [coercionDc, setCoercionDc] = useState("");
  const [allyDc, setAllyDc] = useState("");
  const [distance, setDistance] = useState("30");
  const [surprised, setSurprised] = useState(false);
  const baseCoercionDc = Number(coercionDc);
  const baseAllyDc = Number(allyDc);
  const allyDistance = Number(distance);
  const validDc = (dc: number) => Number.isSafeInteger(dc) && dc > 0 && dc <= 999;
  const validDistance = distance.trim() !== "" && Number.isFinite(allyDistance) && allyDistance >= 0 && allyDistance <= 9999;
  return <fieldset className="precision-damage-controls">
    <legend>Fearsome Defender</legend>
    <p>Intractable adds +{intractable} to saves against pain and the DCs to coerce or demoralize you.</p>
    <p>Your demoralize DC <output aria-label="Intractable demoralize DC">{demoralizeDc}</output></p>
    <label>Base coercion DC
      <input type="number" min={1} max={999} step={1} value={coercionDc}
        onChange={(event) => setCoercionDc(event.currentTarget.value)} />
    </label>
    {validDc(baseCoercionDc) && <p>Coercion DC with Intractable <output aria-label="Intractable coercion DC">{baseCoercionDc + intractable}</output></p>}
    {silentThreat > 0 && <fieldset className="precision-damage-controls">
      <legend>Silent Threat</legend>
      <p>You gain +{silentThreat} on Intimidate checks. Allies within 30 feet add +{silentThreat} to their demoralize DCs.</p>
      <label>Ally distance in feet
        <input type="number" min={0} max={9999} value={distance} onChange={(event) => setDistance(event.currentTarget.value)} />
      </label>
      <label>Ally base demoralize DC
        <input type="number" min={1} max={999} step={1} value={allyDc} onChange={(event) => setAllyDc(event.currentTarget.value)} />
      </label>
      {validDc(baseAllyDc) && validDistance && <p>Ally demoralize DC <output aria-label="Silent Threat ally demoralize DC">
        {baseAllyDc + (allyDistance <= 30 ? silentThreat : 0)}
      </output></p>}
    </fieldset>}
    {bloodlust && <fieldset className="precision-damage-controls">
      <legend>Bloodlust</legend>
      <label><input type="checkbox" checked={surprised} onChange={(event) => setSurprised(event.currentTarget.checked)} />
        You were surprised
      </label>
      <p role="status">{surprised ? "Act last in the surprise round. Use your normal initiative order afterward."
        : "Act in initiative order during the surprise round."}</p>
    </fieldset>}
  </fieldset>;
}
