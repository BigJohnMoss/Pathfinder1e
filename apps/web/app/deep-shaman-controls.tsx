import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check, rollDice } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";
import { witchHexRange } from "./witch-scar-range";

type EffectDispatch = Dispatch<SetStateAction<ActiveEffect[]>>;

const buoyancyStates = ["Swiftly sinking", "Sinking", "Neutral", "Rising", "Swiftly rising"];
const buoyancyEffectPrefix = "deep-buoyancy-effect-";
const buoyancyCooldownPrefix = "deep-buoyancy-cooldown-";

export function BuoyancyControl({ neutral, onNeutralChange, effects, onEffectsChange }: {
  neutral: boolean;
  onNeutralChange: (neutral: boolean) => void;
  effects: ActiveEffect[];
  onEffectsChange: EffectDispatch;
}) {
  const [nameInput, setNameInput] = useState("");
  const [buoyancy, setBuoyancy] = useState("Neutral");
  const name = nameInput.trim();
  const key = name.toLowerCase();
  const effectId = buoyancyEffectPrefix + key;
  const cooldownId = buoyancyCooldownPrefix + key;
  const immune = effects.some(({ id }) => id === cooldownId);
  const apply = () => {
    if (!name || immune) return;
    onEffectsChange((current) => current.some(({ id }) => id === cooldownId) ? current : [
      ...current.filter(({ id }) => id !== effectId),
      { id: effectId, name: `Buoyancy Control (${name})`, target: "allies", bonus: 0,
        roundsRemaining: 10, description: `${buoyancy} buoyancy for one minute.` },
      { id: cooldownId, name: `Buoyancy Control cooldown (${name})`, target: "allies", bonus: 0,
        roundsRemaining: 1, daysRemaining: 1, description: "This creature is immune to another use for 24 hours." },
    ]);
  };
  return <section className="class-options" aria-label="Buoyancy Control">
    <article>
      <h3>Buoyancy Control</h3>
      <label><input type="checkbox" checked={neutral} onChange={(event) => onNeutralChange(event.target.checked)} />
        Maintain your neutral buoyancy (standard action to toggle)</label>
      <label>Willing creature<input value={nameInput} maxLength={80 - buoyancyCooldownPrefix.length}
        onChange={(event) => setNameInput(event.target.value)} /></label>
      <label>Creature buoyancy<select value={buoyancy} onChange={(event) => setBuoyancy(event.target.value)}>
        {buoyancyStates.map((state) => <option key={state}>{state}</option>)}
      </select></label>
      <button type="button" disabled={!name || immune} onClick={apply}>Set creature buoyancy</button>
      {immune && <p>This creature can receive Buoyancy Control again after 24 hours.</p>}
    </article>
  </section>;
}

const chillPrefix = "deep-beckoning-chill-";
const chillWardPrefix = "deep-chill-ward-";
const entanglePrefix = "deep-chill-entangled-";
const chillNameLimit = 80 - chillPrefix.length - "wet-".length;
export const isBeckoningChill = ({ id }: ActiveEffect) => id.startsWith(chillPrefix) || id.startsWith(entanglePrefix);

export function BeckoningChill({ caster, deep = false, effects, restriction, onEffectsChange }: {
  caster: "Shaman" | "Witch" | "Oracle";
  deep?: boolean;
  effects: ActiveEffect[];
  restriction?: string;
  onEffectsChange: EffectDispatch;
}) {
  const [nameInput, setNameInput] = useState("");
  const [inWater, setInWater] = useState(false);
  const [distance, setDistance] = useState("30");
  const [chosenTarget, setChosenTarget] = useState("");
  const [damage, setDamage] = useState("cold");
  const name = nameInput.trim().replace(/\s+/g, " ");
  const key = name.toLowerCase();
  const maxRange = caster === "Witch" ? witchHexRange(effects, name, 30) : 30;
  const ward = chillWardPrefix + key;
  const affected = effects.filter(({ id }) => id.startsWith(chillPrefix));
  const active = affected.find(({ id }) => id === chosenTarget);
  const immune = effects.some(({ id }) => id === ward);
  const wet = active?.id.startsWith(chillPrefix + "wet-") ?? false;
  const qualifyingDamage = damage === "cold" || wet;
  const canAfflict = name && !restriction && !immune && distance.trim() && Number(distance) >= 0 && Number(distance) <= maxRange;

  const afflict = () => {
    if (!canAfflict) return;
    const waterBonus = deep && inWater;
    const id = chillPrefix + (waterBonus ? "wet-" : "dry-") + key;
    setChosenTarget(id);
    setDamage("cold");
    onEffectsChange((current) => current.some((effect) => effect.id === ward) ? current : [...current, {
      id, name: `Beckoning Chill (${name})`, target: "enemy", bonus: 0, roundsRemaining: 10,
      description: waterBonus ? "Fatigued by hypothermia. Cold damage, your spirit abilities, and water effects can entangle it."
        : "Cold damage can entangle this creature.",
    }, {
      id: ward, name: `Beckoning Chill cooldown (${name})`, target: "enemy", bonus: 0,
      roundsRemaining: 1, daysRemaining: 1, description: "This creature is immune to another use for 24 hours.",
    }]);
  };
  const entangle = () => {
    if (!active || !qualifyingDamage) return;
    const id = entanglePrefix + active.id.slice((chillPrefix + "wet-").length);
    onEffectsChange((current) => {
      if (!current.some((effect) => effect.id === active.id)) return current;
      if (current.some((effect) => effect.id === id)) return current.map((effect) =>
        effect.id === id ? { ...effect, roundsRemaining: effect.roundsRemaining + 1 } : effect);
      return [...current, {
        id, name: active.name.replace("Beckoning Chill", "Entangled"), target: "enemy",
        bonus: 0, roundsRemaining: 1, description: "Entangled by Beckoning Chill.",
      }];
    });
  };

  return <section className="class-options" aria-label={`${deep ? "Deep Shaman" : caster} Beckoning Chill`}>
    <article>
      <h3>Beckoning Chill</h3>
      <p>Standard action · one creature within {maxRange} feet · one minute</p>
      <label>Beckoning Chill target<input value={nameInput} maxLength={chillNameLimit}
        onChange={(event) => setNameInput(event.target.value)} /></label>
      <label>Beckoning Chill distance in feet<input type="number" min={0} max={maxRange} value={distance}
        onChange={(event) => setDistance(event.target.value)} /></label>
      {deep && <label><input type="checkbox" checked={inWater} onChange={(event) => setInWater(event.target.checked)} />
        Target is in the water</label>}
      <button type="button" disabled={!canAfflict} title={restriction} onClick={afflict}>Apply Beckoning Chill</button>
      {immune && <p>This creature can receive Beckoning Chill again after 24 hours.</p>}
      {affected.length > 0 && <label>Chilled creature<select value={active?.id ?? ""} onChange={(event) => {
        setChosenTarget(event.target.value);
        setDamage("cold");
      }}>
        <option value="">Choose a target</option>
        {affected.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
      </select></label>}
      {active && <>
        <p>{active.description}</p>
        <label>Chilled creature took damage from<select value={damage} onChange={(event) => setDamage(event.target.value)}>
          <option value="cold">Cold damage</option>
          {deep && <><option value="spirit">Your spirit ability</option>
            <option value="water">Water spell or ability</option></>}
        </select></label>
        <button type="button" disabled={!qualifyingDamage} onClick={entangle}>Record damage and entangle</button>
      </>}
    </article>
  </section>;
}

export function DeepHeart({ level, fortitude, exposure, onExposureChange }: {
  level: number;
  fortitude: number;
  exposure: string;
  onExposureChange: (exposure: string) => void;
}) {
  const [diceInput, setDiceInput] = useState("1");
  const [result, setResult] = useState("");
  const [enteredDice, minutes, successes] = exposure?.split("/").map(Number) ?? [];
  const validExposure = Number.isInteger(enteredDice) && enteredDice >= 1 && enteredDice <= 100
    && Number.isSafeInteger(minutes) && minutes >= 0 && Number.isSafeInteger(minutes + 15)
    && Number.isInteger(successes) && successes >= 0 && successes <= Math.min(5, minutes);
  const dice = Number(diceInput);
  const canStart = Number.isInteger(dice) && dice >= 1 && dice <= 100;
  const acclimated = validExposure && successes === 5;
  const dc = 15 + minutes;

  const rollMinute = () => {
    if (!validExposure || acclimated) return;
    const roll = rollD20Check(fortitude);
    const passed = roll.outcome === "natural-20" || (roll.outcome !== "natural-1" && roll.total >= dc);
    const completed = successes + Number(passed);
    const damage = passed ? 0 : Math.floor(rollDice(enteredDice, 6).total / 2);
    onExposureChange(`${enteredDice}/${minutes + 1}/${completed}`);
    setResult(`Fortitude ${roll.total} vs. DC ${dc}. ${passed ? "Succeeded." : `Failed. ${damage} pressure damage after halving.`}`);
  };
  return <section className="class-options" aria-label="Deep Heart"><article>
    <h3>Deep Heart</h3>
    <p>You can breathe underwater.{level >= 8 && " Take half pressure damage and acclimate after five successful Fortitude saves."}</p>
    {level >= 8 && <>
      <label>Pressure damage dice (d6) for the current depth<input type="number" min={1} max={100}
        value={diceInput} onChange={(event) => setDiceInput(event.target.value)} /></label>
      <button type="button" disabled={!canStart} onClick={() => {
        onExposureChange(`${dice}/0/0`);
        setResult("");
      }}>Start new pressure exposure</button>
      {validExposure && <>
        <output aria-label="Pressure acclimation">{acclimated ? "Acclimated to the current pressure."
          : `${successes}/5 successful saves · ${enteredDice}d6 pressure damage · Next Fortitude DC ${dc}`}</output>
        <button type="button" disabled={acclimated} onClick={rollMinute}>Resolve one minute of pressure</button>
      </>}
      {result && <output aria-label="Pressure result">{result}</output>}
    </>}
  </article></section>;
}
