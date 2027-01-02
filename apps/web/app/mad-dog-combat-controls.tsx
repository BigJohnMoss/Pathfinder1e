import { useState } from "react";
import type { EquipmentAttack } from "./equipment-panel";

export const ferociousFetchEffectId = "mad-dog-ferocious-fetch";

const warBeastManeuvers = ["Bull rush", "Drag", "Grapple", "Overrun", "Trip"] as const;
export type WarBeastManeuver = typeof warBeastManeuvers[number];
export type FerociousFetchInput = { cmd: number; cmb: number; speed: number; used: number; approach: number; after: number };

export function MadDogCombatControls({ name, level, rageStrength, rageSpeedBonus, flanking, onFlankingChange, canAct, canFetch, fetchResult,
  onWarBeastAttack, onFetch, opportunityRemaining, availableAttacks, triggered, onTrigger, onOpportunityAttack }: {
  name: string;
  level: number;
  rageStrength: number;
  rageSpeedBonus: number;
  flanking: boolean;
  onFlankingChange: (value: boolean) => void;
  canAct: boolean;
  canFetch: boolean;
  fetchResult?: string;
  onWarBeastAttack: (modifier: number) => void;
  onFetch: (input: FerociousFetchInput) => void;
  opportunityRemaining: number;
  availableAttacks: EquipmentAttack[];
  triggered?: WarBeastManeuver;
  onTrigger: (maneuver: WarBeastManeuver) => void;
  onOpportunityAttack: (attack: EquipmentAttack) => void;
}) {
  const [attackBonus, setAttackBonus] = useState("0");
  const [speed, setSpeed] = useState("30");
  const [usesLandSpeed, setUsesLandSpeed] = useState(true);
  const [usedMovement, setUsedMovement] = useState("0");
  const [targetDistance, setTargetDistance] = useState("15");
  const [approach, setApproach] = useState("10");
  const [after, setAfter] = useState("0");
  const [cmb, setCmb] = useState("0");
  const [cmd, setCmd] = useState("15");
  const [legalDrag, setLegalDrag] = useState(false);
  const [maneuver, setManeuver] = useState<WarBeastManeuver>("Drag");
  const [threatened, setThreatened] = useState(false);
  const [weaponId, setWeaponId] = useState("");
  const input = { speed: Number(speed) + (usesLandSpeed ? rageSpeedBonus : 0), used: Number(usedMovement), approach: Number(approach), after: Number(after), cmb: Number(cmb), cmd: Number(cmd) };
  const attack = availableAttacks.find(({ id }) => id === weaponId) ?? availableAttacks[0];
  const withinRange = wholeNumber(targetDistance, 0, 30);
  const canDrag = legalDrag && withinRange && wholeNumber(speed, 5, 999)
    && wholeNumber(usedMovement, 0, input.speed) && wholeNumber(approach, 0, input.speed - input.used - 5)
    && wholeNumber(after, 0, input.speed) && wholeNumber(cmb, -99, 99) && wholeNumber(cmd, 1, 999);
  return <fieldset className="precision-damage-controls">
    <legend>{name} combat</legend>
    {rageStrength > 0 && <p>Enter the beast's modifiers before Rage. Ferocious Beast adds +{rageStrength} to its Strength-based checks.</p>}
    {level >= 2 && <>
      <label><input type="checkbox" checked={flanking} onChange={(event) => onFlankingChange(event.currentTarget.checked)} />
        You and your war beast flank this opponent
      </label>
      <label>War Beast melee attack modifier before Pack Tactics
        <input type="number" min={-99} max={99} step={1} value={attackBonus} onChange={(event) => setAttackBonus(event.currentTarget.value)} />
      </label>
      <button type="button" disabled={!canAct || !wholeNumber(attackBonus, -99, 99)}
        onClick={() => onWarBeastAttack(Number(attackBonus))}>Roll War Beast melee attack</button>
    </>}
    {level >= 5 && <fieldset className="precision-damage-controls">
      <legend>Ferocious Fetch</legend>
      {fetchResult ? <p role="status">{fetchResult}</p> : <>
        <label>Target distance from you in feet
          <input type="number" min={0} max={999} step={1} value={targetDistance} onChange={(event) => setTargetDistance(event.currentTarget.value)} />
        </label>
        <label>War Beast movement speed
          <input type="number" min={5} max={999} step={1} value={speed} onChange={(event) => setSpeed(event.currentTarget.value)} />
        </label>
        {rageSpeedBonus > 0 && <label><input type="checkbox" checked={usesLandSpeed} onChange={(event) => setUsesLandSpeed(event.currentTarget.checked)} />
          Use land speed with the +{rageSpeedBonus} ft. Swift Foot bonus
        </label>}
        <label>War Beast movement already used this turn
          <input type="number" min={0} max={input.speed} step={1} value={usedMovement} onChange={(event) => setUsedMovement(event.currentTarget.value)} />
        </label>
        <label>Movement needed to reach the target
          <input type="number" min={0} max={input.speed} step={1} value={approach} onChange={(event) => setApproach(event.currentTarget.value)} />
        </label>
        <label>Additional movement after the attempt
          <input type="number" min={0} max={input.speed} step={1} value={after} onChange={(event) => setAfter(event.currentTarget.value)} />
        </label>
        <label>War Beast CMB before Improved Drag and Pack Tactics
          <input type="number" min={-99} max={99} step={1} value={cmb} onChange={(event) => setCmb(event.currentTarget.value)} />
        </label>
        <label>Ferocious Fetch target CMD
          <input type="number" min={1} max={999} step={1} value={cmd} onChange={(event) => setCmd(event.currentTarget.value)} />
        </label>
        <label><input type="checkbox" checked={legalDrag} onChange={(event) => setLegalDrag(event.currentTarget.checked)} />
          The target can be dragged and the path is clear
        </label>
        <button type="button" disabled={!canAct || !canFetch || !canDrag} onClick={() => onFetch(input)}>Command Ferocious Fetch (swift)</button>
      </>}
    </fieldset>}
    {level >= 14 && <fieldset className="precision-damage-controls">
      <legend>Throat Cutter</legend>
      <label>Successful War Beast maneuver
        <select value={maneuver} onChange={(event) => setManeuver(event.currentTarget.value as WarBeastManeuver)}>
          {warBeastManeuvers.map((option) => <option value={option} key={option}>{option}</option>)}
        </select>
      </label>
      <button type="button" disabled={!canAct} onClick={() => onTrigger(maneuver)}>Record successful War Beast maneuver</button>
      {triggered && <p>War Beast succeeded at {triggered.toLowerCase()}.</p>}
      <label><input type="checkbox" checked={threatened} onChange={(event) => setThreatened(event.currentTarget.checked)} />
        You threaten the affected opponent
      </label>
      {availableAttacks.length > 0 && <label>Throat Cutter weapon
        <select value={attack?.id ?? ""} onChange={(event) => setWeaponId(event.currentTarget.value)}>
          {availableAttacks.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
        </select>
      </label>}
      <p>Attacks of opportunity remaining <output aria-label="Throat Cutter attacks of opportunity remaining">{opportunityRemaining}</output></p>
      <button type="button" disabled={!canAct || !threatened || !triggered || !attack || opportunityRemaining < 1} onClick={() => {
        if (attack) onOpportunityAttack(attack);
      }}>Use Throat Cutter attack of opportunity</button>
    </fieldset>}
  </fieldset>;
}

function wholeNumber(value: string, minimum: number, maximum: number) {
  const number = Number(value);
  return value.trim() !== "" && Number.isSafeInteger(number) && number >= minimum && number <= maximum;
}
