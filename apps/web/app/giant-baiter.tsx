import { useState } from "react";
import type { GiantBaiterState } from "../../../packages/types/src/index.js";

export type GiantBaiterControls = {
  level: number;
  constitution: number;
  raging: boolean;
  armorClass: number;
  canDodge: boolean;
};

export function GiantBaiter({ dc, limit, bonus, action, armorClass, state, unavailable, onAttempt, onRelease }: {
  dc: number;
  limit: number;
  bonus: number;
  action: "move" | "swift" | "free";
  armorClass: number;
  state: GiantBaiterState;
  unavailable?: string;
  onAttempt: (name: string, giant: boolean, modifier: number) => void;
  onRelease: (name: string) => void;
}) {
  const [name, setName] = useState("");
  const [distance, setDistance] = useState("30");
  const [modifier, setModifier] = useState("0");
  const [type, setType] = useState("giant");
  const [eligible, setEligible] = useState(false);
  const target = name.trim();
  const feet = Number(distance);
  const will = Number(modifier);
  const immune = state.immune.includes(target.toLowerCase());
  const alreadyBaited = state.targets.some((entry) => entry.name.toLowerCase() === target.toLowerCase());
  const valid = target && distance.trim() && feet >= 0 && feet <= 60 && Number.isFinite(feet)
    && modifier.trim() && Number.isInteger(will) && Math.abs(will) <= 99 && eligible && !immune && !alreadyBaited;
  return <fieldset>
    <legend>Giant Baiter</legend>
    <p>{action[0].toUpperCase() + action.slice(1)} action · Will DC <output aria-label="Giant Baiter DC">{dc}</output>
      {" · "}Maximum targets <output aria-label="Giant Baiter target limit">{limit}</output></p>
    {unavailable && <p className="hint">{unavailable}</p>}
    <label>Bait target name<input maxLength={60} value={name} onChange={(event) => setName(event.currentTarget.value)} /></label>
    <label>Bait target distance in feet<input type="number" min="0" max="60" value={distance}
      onChange={(event) => setDistance(event.currentTarget.value)} /></label>
    <label>Bait target type<select value={type} onChange={(event) => setType(event.currentTarget.value)}>
      <option value="giant">Giant</option>
      <option value="other">Large or larger non-giant (+4 to save)</option>
    </select></label>
    <label>Bait target Will modifier<input type="number" min="-99" max="99" value={modifier}
      onChange={(event) => setModifier(event.currentTarget.value)} /></label>
    <label><input type="checkbox" checked={eligible} onChange={(event) => setEligible(event.currentTarget.checked)} />
      Target hears and understands you and can be affected by compulsions
    </label>
    <button type="button" disabled={!valid || Boolean(unavailable)} onClick={() => onAttempt(target, type === "giant", will)}>Roll Giant Baiter save</button>
    {immune && <p role="status">{target} is immune to Giant Baiter for 24 hours after its save.</p>}
    {state.targets.length > 0 && <>
      <p>End baiting when a target loses sight of you or cannot reach you. A new target replaces the oldest when you reach the limit.</p>
      <ul>{state.targets.map(({ name, rounds, giant }) => <li key={name}>
        <strong>{name}</strong> · <output aria-label={`${name} baited rounds remaining`}>{rounds}</output> rounds
        {giant && <> · AC <output aria-label={`AC against ${name}`}>{armorClass + bonus}</output></>}
        <button type="button" onClick={() => onRelease(name)}>End baiting {name}</button>
      </li>)}</ul>
    </>}
  </fieldset>;
}
