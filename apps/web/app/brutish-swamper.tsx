import { useState } from "react";

type SwampTerrain = "outside" | "swamp" | "bog" | "magic-swamp";
type Opposition = {
  skill: "Diplomacy" | "Intimidate";
  modifier: number;
  dc: number;
  changesAttitude: boolean;
};

export const swamperTerrainOptionId = "barbarian-brutish-swamper-terrain";
export const stubbornAttitudeId = "barbarian-brutish-swamper-attitude";

export type BrutishSwamperControls = {
  terrain: SwampTerrain;
  landSpeed: number;
  stubbornPenalty: number;
  onTerrain: (terrain: SwampTerrain) => void;
};

export function BrutishSwamper({ terrain, landSpeed, stubbornPenalty, onTerrain, attitudeChanged, onCheck }: BrutishSwamperControls & {
  attitudeChanged: boolean;
  onCheck: (input: Opposition) => void;
}) {
  const [distance, setDistance] = useState("15");
  const [skill, setSkill] = useState<Opposition["skill"]>("Diplomacy");
  const [modifier, setModifier] = useState("0");
  const [dc, setDc] = useState("15");
  const [changesAttitude, setChangesAttitude] = useState(true);
  const feet = Number(distance);
  const validCheck = Number.isSafeInteger(Number(modifier)) && Math.abs(Number(modifier)) <= 99
    && Number.isSafeInteger(Number(dc)) && Number(dc) >= 1 && Number(dc) <= 999;
  return <fieldset>
    <legend>Brutish Swamper</legend>
    <label>Swamp terrain<select value={terrain} onChange={(event) => onTerrain(event.currentTarget.value as SwampTerrain)}>
      <option value="outside">Outside a swamp</option>
      <option value="swamp">Natural swamp</option>
      <option value="bog">Natural bog outside a swamp</option>
      <option value="magic-swamp">Swamp with magically impeded terrain</option>
    </select></label>
    {(terrain === "swamp" || terrain === "bog") && <>
      <label>Swamp distance in feet<input type="number" step="1" min="1" max="9999" value={distance}
        onChange={(event) => setDistance(event.currentTarget.value)} /></label>
      {Number.isInteger(feet) && feet > 0 && feet <= 9999 && <output aria-label="Marsh March movement">{feet <= landSpeed
        ? `${feet} ft. within one move (${landSpeed} ft. available)`
        : `${feet} ft. exceeds one move (${landSpeed} ft. available)`}</output>}
    </>}
    {terrain === "magic-swamp" && <p>Use the magic effect’s movement costs and hazards.</p>}
    {stubbornPenalty > 0 && <fieldset>
      <legend>Stubborn</legend>
      <p>Opposing checks take a −{stubbornPenalty} penalty.</p>
      <label>Opposing skill<select value={skill} onChange={(event) => setSkill(event.currentTarget.value as Opposition["skill"])}>
        <option>Diplomacy</option><option>Intimidate</option>
      </select></label>
      <label>Opposing skill modifier<input type="number" min="-99" max="99" step="1" value={modifier}
        onChange={(event) => setModifier(event.currentTarget.value)} /></label>
      <label>Opposing check DC<input type="number" min="1" max="999" step="1" value={dc}
        onChange={(event) => setDc(event.currentTarget.value)} /></label>
      <label><input type="checkbox" checked={changesAttitude} onChange={(event) => setChangesAttitude(event.currentTarget.checked)} />
        This check attempts to change your attitude
      </label>
      <button type="button" disabled={!validCheck} onClick={() => onCheck({ skill, modifier: Number(modifier), dc: Number(dc), changesAttitude })}>
        Roll opposing {skill}
      </button>
      {attitudeChanged && <p role="status">Attitude changed one step. The allowance returns after 24 hours.</p>}
    </fieldset>}
  </fieldset>;
}
