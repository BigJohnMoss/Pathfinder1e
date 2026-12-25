import { useState, type Dispatch, type SetStateAction } from "react";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import type { ActiveEffect } from "../../../packages/types/src/index.js";

const readyHexId = "witch-doctor-countering-hex-ready";
const attemptedHexPrefix = "witch-doctor-countering-hex-target-";
const maximumCasterNameLength = 80 - attemptedHexPrefix.length;

export function WitchDoctorCounterCurse({ casterLevel, availableSlots, onSpend }: {
  casterLevel: number;
  availableSlots: number[];
  onSpend: (level: number) => void;
}) {
  const [selectedSlot, setSelectedSlot] = useState(3);
  const [spell, setSpell] = useState("dispel");
  const [targetCasterLevel, setTargetCasterLevel] = useState("1");
  const [curseDcs, setCurseDcs] = useState("");
  const [ownSpell, setOwnSpell] = useState(false);
  const [result, setResult] = useState("");
  const slot = availableSlots.includes(selectedSlot) ? selectedSlot : availableSlots[0];
  const sacredBonus = slot === undefined ? 0 : (slot - 3) * 2;
  const dispel = spell === "dispel";
  const dcEntries = curseDcs.split(",").map((entry) => Number(entry.trim()));
  const targetLevel = Number(targetCasterLevel);
  const canCheck = dispel
    ? ownSpell || (Number.isInteger(targetLevel) && targetLevel > 0 && targetLevel <= 999)
    : dcEntries.every((dc) => Number.isInteger(dc) && dc > 0 && dc <= 999) && dcEntries.length <= 20;

  const cast = () => {
    if (slot === undefined || !canCheck) return;
    onSpend(slot);
    if (dispel && ownSpell) {
      setResult("Your spell is dispelled automatically.");
      return;
    }
    const checks = (dispel ? [11 + targetLevel] : dcEntries).map((dc, index) => {
      const roll = rollD20Check(casterLevel + sacredBonus);
      const outcome = roll.total >= dc ? (dispel ? "Effect dispelled." : "Curse removed.") : "Effect remains.";
      return `${dispel ? "" : `Curse ${index + 1}. `}${roll.total} vs. DC ${dc}. ${outcome}`;
    });
    setResult(checks.join(" "));
  };
  return <section className="class-options" aria-label="Counter Curse">
    <article>
      <h3>Counter Curse</h3>
      <p>Spend a spirit magic slot to target a spell effect on yourself or an ally.</p>
      <label>Spirit magic slot<select value={slot ?? ""} onChange={(event) => setSelectedSlot(Number(event.target.value))}>
        {!availableSlots.length && <option value="">No eligible slots remaining</option>}
        {availableSlots.map((level) => <option key={level} value={level}>Level {level}</option>)}
      </select></label>
      <label>Counter Curse spell<select value={spell} onChange={(event) => setSpell(event.target.value)}>
        <option value="dispel">Dispel Magic</option><option value="remove">Remove Curse</option>
      </select></label>
      {dispel ? <>
        <label><input type="checkbox" checked={ownSpell} onChange={(event) => setOwnSpell(event.target.checked)} /> You cast the targeted spell</label>
        {!ownSpell && <label>Target spell caster level<input type="number" min={1} max={999} value={targetCasterLevel}
          onChange={(event) => setTargetCasterLevel(event.target.value)} /></label>}
      </> : <label>Curse DCs<input value={curseDcs} onChange={(event) => setCurseDcs(event.target.value)} placeholder="20, 23" /></label>}
      <p>Caster level {casterLevel}{sacredBonus ? ` + ${sacredBonus} sacred bonus` : ""}.</p>
      <button type="button" disabled={slot === undefined || !canCheck} onClick={cast}>Cast {dispel ? "Dispel Magic" : "Remove Curse"} with Counter Curse</button>
      {result && <output aria-label="Counter Curse result">{result}</output>}
    </article>
  </section>;
}

export function WitchDoctorCounteringHex({ shamanLevel, effects, onEffectsChange }: {
  shamanLevel: number;
  effects: ActiveEffect[];
  onEffectsChange: Dispatch<SetStateAction<ActiveEffect[]>>;
}) {
  const [caster, setCaster] = useState("");
  const [casterLevelInput, setCasterLevelInput] = useState("1");
  const [result, setResult] = useState("");
  const ready = effects.some(({ id }) => id === readyHexId);
  const casterName = caster.trim().replace(/\s+/g, " ").slice(0, maximumCasterNameLength);
  const attemptId = attemptedHexPrefix + casterName.toLowerCase();
  const attempted = effects.some(({ id }) => id === attemptId);
  const casterLevel = Number(casterLevelInput);
  const canAttempt = ready && casterName.length > 0 && !attempted && Number.isInteger(casterLevel) && casterLevel > 0 && casterLevel <= 999;
  const readyHex = () => onEffectsChange((current) => current.some(({ id }) => id === readyHexId) ? current : [
    ...current,
    { id: readyHexId, name: "Countering Hex readied", target: "self", bonus: 0, roundsRemaining: 1,
      description: "Ready to counter the named creature’s next spell this round." },
  ]);
  const counter = () => {
    if (!canAttempt) return;
    const dc = 11 + casterLevel;
    const roll = rollD20Check(shamanLevel);
    onEffectsChange((current) => [
      ...current.filter(({ id }) => id !== readyHexId),
      { id: attemptId, name: `Countering Hex used against ${casterName}`, target: "enemy", bonus: 0, roundsRemaining: 1,
        daysRemaining: 1, description: "You can attempt to counter this caster again after 24 hours." },
    ]);
    setResult(`${roll.total} vs. DC ${dc}. ${roll.total >= dc ? "Spell countered." : "Spell continues."}`);
  };
  return <section className="class-options" aria-label="Countering Hex">
    <article>
      <h3>Countering Hex</h3>
      <p>Ready this hex to counter a spell as its caster attempts it.</p>
      {ready ? <>
        <label>Opposing caster<input value={caster} maxLength={maximumCasterNameLength} onChange={(event) => setCaster(event.target.value)} /></label>
        <label>Opposing caster level<input type="number" min={1} max={999} value={casterLevelInput}
          onChange={(event) => setCasterLevelInput(event.target.value)} /></label>
        {attempted && <p>This caster can be countered again after 24 hours.</p>}
        <button type="button" disabled={!canAttempt} onClick={counter}>Roll Countering Hex</button>
        <button type="button" className="secondary-button" onClick={() =>
          onEffectsChange((current) => current.filter(({ id }) => id !== readyHexId))}>Cancel Countering Hex</button>
      </> : <button type="button" onClick={readyHex}>Ready Countering Hex</button>}
      {result && <output aria-label="Countering Hex result">{result}</output>}
    </article>
  </section>;
}
