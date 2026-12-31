import { useHexSaveDc } from "./hex-save-dc";
import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check, rollDice } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

const stormId = "witch-natural-disaster";
export const naturalDisasterUseId = "witch-natural-disaster-daily-use";
type Storm = NonNullable<ActiveEffect["naturalDisaster"]>;
const terrainModes = {
  ground: "Open ground",
  cave: "Cave, cavern, or tunnel",
  cliff: "Cliff or landslide",
  building: "Collapsing structure",
  water: "River, lake, or marsh",
} as const;
type Terrain = keyof typeof terrainModes;

const roundEffect = (round: number) => {
  if (round === 1) return "Thunder · Fortitude or deafened for 1d4 × 10 minutes.";
  if (round === 2) return "Acid rain · 1d6 acid damage. Earthquake affects an 80-foot-radius area.";
  if (round === 3) return "Six lightning bolts at distinct targets · 10d6 electricity per bolt · Reflex half.";
  if (round === 4) return "Hail · 5d6 bludgeoning damage.";
  return "Wind and rain · one-quarter speed · 20% concealment at 5 feet and total concealment farther away. Ranged attacks are impossible.";
};
const validNumber = (input: string, minimum: number, maximum: number) =>
  Boolean(input.trim()) && Number.isInteger(Number(input)) && Number(input) >= minimum && Number(input) <= maximum;

function savingThrow(modifier: number, dc: number) {
  const die = rollD20Check(modifier);
  return { passed: die.natural === 20 || die.natural !== 1 && die.total >= dc, text: `${die.total} vs. ${dc}` };
}

function earthquake(terrain: Terrain, reflex: number) {
  const save = savingThrow(reflex, 15);
  if (terrain === "water") return `Quake Reflex ${save.text}. ${save.passed ? "Avoids sinking." : "Sinks into the mud. The returning water can drown trapped creatures."}`;
  if (terrain === "ground") {
    const fallsOver = save.passed ? "Stays standing." : "Falls prone.";
    if (rollDice(1, 100, 0).total > 25) return `Quake Reflex ${save.text}. ${fallsOver} No fissure under the target.`;
    const fissure = savingThrow(reflex, 20);
    const result = fissure.passed ? "Avoids the fissure." : "Falls into a 40-foot fissure. When it closes, the creature is buried without air.";
    return `Quake Reflex ${save.text}. ${fallsOver} Fissure Reflex ${fissure.text}. ${result}`;
  }
  const rolled = rollDice(8, 6, 0).total;
  const damage = save.passed ? Math.floor(rolled / 2) : rolled;
  return `Quake Reflex ${save.text}. ${damage} damage from collapse. Pinned beneath rubble.`;
}

export function advanceNaturalDisaster(effect: ActiveEffect): ActiveEffect[] {
  const current = effect.naturalDisaster;
  if (!current || !current.maintained || current.round >= 10) return [];
  const round = current.round + 1;
  return [{ ...effect, description: roundEffect(round), roundsRemaining: 11 - round,
    naturalDisaster: { dc: current.dc, round, maintained: false, results: [] } }];
}

export function NaturalDisasterHex({ level, casterLevel, intelligenceModifier, effects, restriction, onEffectsChange }: {
  level: number;
  casterLevel: number;
  intelligenceModifier: number;
  effects: ActiveEffect[];
  restriction?: string;
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [area, setArea] = useState("");
  const [distance, setDistance] = useState("0");
  const [target, setTarget] = useState("");
  const [fortitude, setFortitude] = useState("0");
  const [reflex, setReflex] = useState("0");
  const [inEarthquake, setInEarthquake] = useState(false);
  const [terrain, setTerrain] = useState<Terrain>("ground");
  const [spellLevel, setSpellLevel] = useState("0");
  const [concentration, setConcentration] = useState("0");
  const [checkResult, setCheckResult] = useState("");
  const areaName = area.trim().replace(/\s+/g, " ");
  const name = target.trim().replace(/\s+/g, " ");
  const key = name.toLowerCase();
  const used = effects.some(({ id }) => id === naturalDisasterUseId);
  const active = effects.find(({ id }) => id === stormId);
  const storm = active?.naturalDisaster;
  const round = storm?.round;
  const maxRange = 400 + casterLevel * 40;
  const dc = useHexSaveDc("Witch", level, intelligenceModifier);
  const canStart = !used && !active && !restriction && areaName && validNumber(distance, 0, maxRange);
  const canResolve = Boolean(name) && Boolean(storm) && !storm?.results.some((result) => result.name.toLowerCase() === key)
    && (round !== 3 || (storm?.results.length ?? 0) < 6)
    && (round !== 1 || validNumber(fortitude, -99, 99))
    && (!(round === 3 || round === 2 && inEarthquake) || validNumber(reflex, -99, 99));

  const start = () => {
    if (!canStart) return;
    const ongoing: ActiveEffect = {
      id: stormId, name: `Natural Disaster · ${areaName}`, target: "area", bonus: 0, roundsRemaining: 10,
      description: roundEffect(1), naturalDisaster: { dc, round: 1, maintained: false, results: [] },
    };
    const daily: ActiveEffect = {
      id: naturalDisasterUseId, name: "Natural Disaster used", target: "self", bonus: 0, roundsRemaining: 1,
      daysRemaining: 1, description: "Natural Disaster is available once per day.",
    };
    onEffectsChange((current) => current.some(({ id }) => id === daily.id || id === ongoing.id)
      ? current : [...current, daily, ongoing].slice(-20));
  };

  const resolveTarget = (data: Storm) => {
    if (!canResolve) return;
    let description = "";
    let sharedDamage = data.sharedDamage;
    let condition: ActiveEffect | undefined;
    if (data.round === 1) {
      const save = savingThrow(Number(fortitude), data.dc);
      const minutes = save.passed ? 0 : rollDice(1, 4, 0).total * 10;
      description = `Fortitude ${save.text}. ${save.passed ? "Avoids deafness." : `Deafened for ${minutes} minutes.`}`;
      if (minutes) condition = { id: `witch-disaster-deafened-${key}`, name: `${name} · Deafened`,
        target: "enemy", bonus: 0, roundsRemaining: minutes * 10, description: "Deafened by Natural Disaster." };
    } else if (data.round === 2) {
      sharedDamage ??= rollDice(1, 6, 0).total;
      description = `${sharedDamage} acid damage. ${inEarthquake ? earthquake(terrain, Number(reflex)) : "Outside the quake area."}`;
    } else if (data.round === 3) {
      const bolt = rollDice(10, 6, 0).total;
      const save = savingThrow(Number(reflex), data.dc);
      description = `Reflex ${save.text}. ${save.passed ? Math.floor(bolt / 2) : bolt} electricity damage.`;
    } else if (data.round === 4) {
      sharedDamage ??= rollDice(5, 6, 0).total;
      description = `${sharedDamage} bludgeoning damage.`;
    }
    const next = { ...data, sharedDamage, results: [...data.results, { name, description }] };
    onEffectsChange((current) => {
      const currentStorm = current.find(({ id }) => id === stormId)?.naturalDisaster;
      if (currentStorm?.round !== data.round || currentStorm.results.some((result) => result.name.toLowerCase() === key)) return current;
      const updated = current.map((entry) => entry.id === stormId ? { ...entry, naturalDisaster: next } : entry);
      return condition ? [...updated.filter(({ id }) => id !== condition.id), condition].slice(-20) : updated;
    });
  };

  function end() {
    onEffectsChange((current) => current.filter(({ id }) => id !== stormId));
    setCheckResult("");
  }

  return <section className="class-options" aria-label="Witch Natural Disaster">
    <article>
      <h3>Natural Disaster</h3>
      <p>Standard action · once per day · range {maxRange} feet · storm radius 360 feet · up to ten rounds with concentration</p>
      {!storm && <>
        <label>Storm location<input value={area} maxLength={54} onChange={(event) => setArea(event.target.value)} /></label>
        <label>Distance to storm center in feet<input type="number" min="0" max={maxRange} value={distance}
          onChange={(event) => setDistance(event.target.value)} /></label>
        <button type="button" disabled={!canStart} title={restriction} onClick={start}>Call Natural Disaster</button>
        {used && <p>Natural Disaster already used today.</p>}
      </>}
      {storm && <>
        <output aria-label="Natural Disaster round">{active?.name} · Round {storm.round} of 10</output>
        <p>{roundEffect(storm.round)}</p>
        {storm.round < 10 && <button type="button" disabled={Boolean(restriction) || storm.maintained} title={restriction}
          onClick={() => onEffectsChange((current) => current.map((entry) => entry.id === stormId && entry.naturalDisaster
            ? { ...entry, naturalDisaster: { ...entry.naturalDisaster, maintained: true } } : entry))}>
          {storm.maintained ? "Concentration recorded" : "Maintain concentration for next round"}</button>}
        <button type="button" onClick={end}>End or disrupt concentration</button>
        {storm.round <= 4 && <fieldset>
          <legend>Storm targets</legend>
          <label>Creature under the storm<input value={target} maxLength={54} onChange={(event) => {
            setTarget(event.target.value);
            setInEarthquake(false);
          }} /></label>
          {storm.round === 1 && <label>Target Fortitude modifier<input type="number" min="-99" max="99" value={fortitude}
            onChange={(event) => setFortitude(event.target.value)} /></label>}
          {storm.round === 2 && <>
            <p>Grounded creatures in the quake cannot move or attack this round. Casting while grounded requires concentration DC 20 + the spell’s level.</p>
            <label><input type="checkbox" checked={inEarthquake} onChange={(event) => setInEarthquake(event.target.checked)} />
              Creature is in the earthquake area and on affected terrain</label>
            {inEarthquake && <>
              <label>Earthquake terrain<select value={terrain} onChange={(event) => setTerrain(event.target.value as Terrain)}>
                {Object.entries(terrainModes).map(([id, name]) => <option value={id} key={id}>{name}</option>)}
              </select></label>
              <p>Structures on open ground take 100 damage regardless of hardness. A creature pinned by rubble takes 1d6 nonlethal damage per minute. Once unconscious it risks lethal damage each minute if it fails a DC 15 Constitution check.</p>
            </>}
          </>}
          {(storm.round === 3 || storm.round === 2 && inEarthquake) && <label>Target Reflex modifier
            <input type="number" min="-99" max="99" value={reflex} onChange={(event) => setReflex(event.target.value)} /></label>}
          <button type="button" disabled={!canResolve || storm.results.length >= 50} onClick={() => resolveTarget(storm)}>
            {storm.round === 3 ? "Resolve lightning bolt" : "Resolve storm for creature"}</button>
          {storm.round === 3 && <p>{6 - storm.results.length} lightning bolts remaining.</p>}
          {storm.results.length > 0 && <ul aria-label="Natural Disaster results">
            {storm.results.map(({ name, description }) => <li key={name}>{name} · {description}</li>)}
          </ul>}
        </fieldset>}
        {storm.round >= 5 && <fieldset>
          <legend>Casting inside the storm</legend>
          <label>Level of spell being cast<input type="number" min="0" max="9" value={spellLevel} onChange={(event) => setSpellLevel(event.target.value)} /></label>
          <label>Concentration modifier<input type="number" min="-99" max="99" value={concentration} onChange={(event) => setConcentration(event.target.value)} /></label>
          <button type="button" disabled={!validNumber(spellLevel, 0, 9) || !validNumber(concentration, -99, 99)} onClick={() => {
            const difficulty = storm.dc + Number(spellLevel);
            const check = rollD20Check(Number(concentration));
            setCheckResult(`Concentration ${check.total} vs. DC ${difficulty}. ${check.total >= difficulty ? "Spell succeeds." : "Spell disrupted."}`);
          }}>Roll storm concentration check</button>
          {checkResult && <output aria-label="Storm concentration result">{checkResult}</output>}
        </fieldset>}
      </>}
    </article>
  </section>;
}
