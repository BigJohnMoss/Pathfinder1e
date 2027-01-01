import { useState } from "react";

export type SeaReaverControls = {
  landSpeed: number;
  eyesOfTheStorm: boolean;
  sureFooted: boolean;
};

export function SeaReaverTerrain({ landSpeed, sureFooted }: Omit<SeaReaverControls, "eyesOfTheStorm">) {
  const [terrain, setTerrain] = useState("shallow");
  const [distance, setDistance] = useState("15");
  const slick = sureFooted && terrain === "slick";
  const feet = Number(distance);
  const valid = Number.isSafeInteger(feet) && feet > 0 && feet <= 9999;
  return <fieldset>
    <legend>Sea Reaver movement</legend>
    {sureFooted && <label>Terrain<select value={terrain} onChange={(event) => setTerrain(event.currentTarget.value)}>
      <option value="shallow">One-foot standing water or bog</option>
      <option value="slick">Slick surface</option>
    </select></label>}
    {!sureFooted && <p>One-foot standing water or bog</p>}
    <label>Distance to cross in feet<input type="number" min="1" max="9999" step="1" value={distance}
      onChange={(event) => setDistance(event.currentTarget.value)} /></label>
    <p>{slick ? "Sure-Footed keeps your normal speed and Dexterity bonus and prevents falls from slick terrain."
      : "Marine Terror lets you cross this terrain at your normal speed."}</p>
    {valid && <output aria-label="Sea Reaver movement check">{feet <= landSpeed
      ? `${feet} ft. within one move (${landSpeed} ft. available)`
      : `${feet} ft. exceeds one move (${landSpeed} ft. available)`}</output>}
  </fieldset>;
}
