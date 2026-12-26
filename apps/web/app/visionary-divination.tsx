import { useState } from "react";
import { rollDice } from "../../../packages/engine/src/index.js";

export type VisionaryDivinationCast = {
  kind: "augury" | "divination" | "scrying";
  casterLevel: number;
  sequence: number;
};

const sensorSpells = ["Detect Chaos", "Detect Evil", "Detect Good", "Detect Law", "Detect Magic", "Message"];

export function VisionaryDivination({ cast }: { cast: VisionaryDivinationCast }) {
  const [previousRoll, setPreviousRoll] = useState("");
  const [answerRoll, setAnswerRoll] = useState<number>();
  const [sensorSpell, setSensorSpell] = useState("Detect Magic");
  const [sensorEstablished, setSensorEstablished] = useState(false);
  const [sensorRolls, setSensorRolls] = useState<Record<string, number>>({});
  const scrying = cast.kind === "scrying";
  const chance = scrying ? Math.min(100, 10 * cast.casterLevel) : 90;
  const previous = Number(previousRoll);
  const validPrevious = !previousRoll.trim() || (Number.isInteger(previous) && previous >= 1 && previous <= 100);
  const roll = scrying ? sensorRolls[sensorSpell] : answerRoll;
  const spellName = cast.kind[0].toUpperCase() + cast.kind.slice(1);
  return <section className="archetype-spell-controls" aria-label="Improved Divination">
    <div><strong>{spellName}</strong><span>{scrying ? `1-minute casting time · ${chance}% chance per sensor spell` : "90% chance of an accurate answer"}</span></div>
    {scrying ? <>
      <label><input type="checkbox" checked={sensorEstablished} onChange={(event) => setSensorEstablished(event.target.checked)} /> The scrying sensor is established</label>
      <label>Sensor spell<select value={sensorSpell} onChange={(event) => setSensorSpell(event.target.value)}>
        {sensorSpells.map((name) => <option key={name}>{name}</option>)}
      </select></label>
      <button type="button" disabled={!sensorEstablished || roll !== undefined}
        onClick={() => {
          const total = rollDice(1, 100).total;
          setSensorRolls((current) => ({ ...current, [sensorSpell]: total }));
        }}>Roll sensor spell chance</button>
    </> : <>
      <label>Previous d100 result for the same question<input type="number" min={1} max={100}
        value={previousRoll} onChange={(event) => setPreviousRoll(event.target.value)} /></label>
      <button type="button" disabled={roll !== undefined || !validPrevious}
        onClick={() => setAnswerRoll(previousRoll.trim() ? previous : rollDice(1, 100).total)}>GM rolls accuracy</button>
    </>}
    {roll !== undefined && <output aria-label="Improved Divination result">
      {roll} against {chance}%. {scrying
        ? `${sensorSpell} ${roll <= chance ? "works" : "fails"} through the sensor.`
        : roll <= chance ? "The GM provides an accurate answer." : "The accuracy check failed."}
    </output>}
  </section>;
}
