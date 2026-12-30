import { useState, type Dispatch, type SetStateAction } from "react";

export const alleyCityFeatureId = "witch-alley-witch-speak-to-the-city-1";
export const alleyCitySkills = ["Knowledge (local)", "Perception", "Stealth", "Sense Motive"];
const bondedId = "witch-alley-bonded-city";
const currentId = "witch-alley-current-city";
const residenceId = "witch-alley-current-residence-days";
const cityName = (value: string | undefined) => (value ?? "").trim().replace(/\s+/g, " ");
const sameCity = (left: string, right: string) => left.toLowerCase() === right.toLowerCase();

export function alleyCityBonus(level: number, options: Record<string, string>) {
  const bonded = cityName(options[bondedId]);
  return bonded && sameCity(bonded, cityName(options[currentId])) ? 2 + 2 * Math.floor((level - 1) / 5) : 0;
}

export function AlleyCity({ options, onOptionsChange }: {
  options: Record<string, string>;
  onOptionsChange: Dispatch<SetStateAction<Record<string, string>>>;
}) {
  const [destination, setDestination] = useState("");
  const [eligible, setEligible] = useState(false);
  const [elapsed, setElapsed] = useState("1");
  const bonded = cityName(options[bondedId]);
  const current = cityName(options[currentId]);
  const days = Math.min(30, Math.max(0, Number(options[residenceId]) || 0));
  const entering = cityName(destination);
  const different = !sameCity(bonded, current);
  const validDays = Number.isInteger(Number(elapsed)) && Number(elapsed) >= 1 && Number(elapsed) <= 30;

  const enter = () => {
    if (!entering || !eligible || sameCity(current, entering)) return;
    onOptionsChange((choices) => ({ ...choices, [currentId]: entering, [residenceId]: "0" }));
    setDestination("");
    setEligible(false);
  };
  const leave = () => onOptionsChange((choices) => ({ ...choices, [currentId]: "", [residenceId]: "0" }));
  const recordStay = () => {
    if (!validDays || !current || !different) return;
    onOptionsChange((choices) => ({ ...choices, [residenceId]: String(Math.min(30, (Number(choices[residenceId]) || 0) + Number(elapsed))) }));
  };
  const bond = () => {
    if (!current || !different || (bonded && days < 30)) return;
    onOptionsChange((choices) => ({ ...choices, [bondedId]: current }));
  };

  return <section className="class-options" aria-label="Speak to the City">
    <article>
      <h3>Speak to the City</h3>
      <p>Bonded settlement: <output aria-label="Bonded settlement">{bonded || "None"}</output></p>
      <p>Current eligible settlement: <output aria-label="Current settlement">{current || "None"}</output></p>
      <label>Settlement name <input maxLength={70} value={destination} onChange={(event) => {
        setDestination(event.target.value);
        setEligible(false);
      }} /></label>
      <label><input type="checkbox" checked={eligible} onChange={(event) => setEligible(event.target.checked)} /> This settlement is a large town or larger</label>
      <button type="button" disabled={!entering || !eligible || sameCity(current, entering)} onClick={enter}>Enter settlement</button>
      {current && <button type="button" onClick={leave}>Leave settlement</button>}
      {bonded && current && different && <>
        <label>Days spent here <input type="number" min={1} max={30} step={1} value={elapsed} onChange={(event) => setElapsed(event.target.value)} /></label>
        <button type="button" disabled={!validDays || days >= 30} onClick={recordStay}>Record stay</button>
        <output aria-label="Settlement residence">{days} of 30 days</output>
      </>}
      {current && different && <button type="button" disabled={Boolean(bonded && days < 30)} onClick={bond}>Bond with current settlement</button>}
    </article>
  </section>;
}
