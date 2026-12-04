import { useState } from "react";
import type { ActiveEffect } from "../../../packages/types/src/index.js";
import { creatureSizes, type CreatureSize } from "../../../packages/engine/src/index.js";
import type { EquipmentAttack } from "./equipment-panel";

export const reliableManeuverId = "maneuver-master-reliable";
export const meditativeManeuverId = "maneuver-master-meditative";

export type IncomingManeuver = { id: string; name: string; modifier: number; defense: number };

export function ManeuverDefenseControls({ maneuver, defense, attacks, opportunities, canReact, pending, onIncoming }: {
  maneuver: Pick<IncomingManeuver, "id" | "name">;
  defense: number;
  attacks: EquipmentAttack[];
  opportunities: number;
  canReact: boolean;
  pending: boolean;
  onIncoming: (input: IncomingManeuver, attack?: EquipmentAttack) => void;
}) {
  const [modifier, setModifier] = useState(0);
  const [weaponId, setWeaponId] = useState("unarmed-strike");
  const [withinReach, setWithinReach] = useState(false);
  const attack = attacks.find(({ id }) => id === weaponId) ?? attacks[0];
  const input = { ...maneuver, modifier, defense };
  return <fieldset className="precision-damage-controls">
    <legend>Maneuver Defense</legend>
    <p>{opportunities} opportunity {opportunities === 1 ? "attack" : "attacks"} remaining this round.</p>
    <label>Incoming maneuver CMB<input type="number" min="-99" max="99" value={modifier}
      onChange={(event) => setModifier(Math.max(-99, Math.min(99, Math.trunc(Number(event.target.value)) || 0)))} /></label>
    {attack && <label>Maneuver Defense weapon<select value={attack.id} onChange={(event) => setWeaponId(event.target.value)}>
      {attacks.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
    </select></label>}
    <label className="attack-damage-toggle"><input type="checkbox" checked={withinReach}
      onChange={(event) => setWithinReach(event.target.checked)} /> You threaten the provoking opponent</label>
    <button type="button" disabled={pending || !canReact || opportunities < 1 || !withinReach || !attack}
      onClick={() => onIncoming(input, attack)}>Roll Maneuver Defense opportunity attack</button>
    <button type="button" disabled={pending} className="secondary-button"
      onClick={() => onIncoming(input)}>Roll incoming maneuver without reacting</button>
  </fieldset>;
}

export function IncomingManeuverDamage({ maneuver, onResolve }: {
  maneuver: IncomingManeuver;
  onResolve: (maneuver: IncomingManeuver, damage: number) => void;
}) {
  const [damage, setDamage] = useState(0);
  return <fieldset className="precision-damage-controls">
    <legend>Resolve incoming {maneuver.name.toLowerCase()}</legend>
    <label>Damage dealt by the opportunity attack<input type="number" min="0" max="9999" value={damage}
      onChange={(event) => setDamage(Math.max(0, Math.min(9999, Math.trunc(Number(event.target.value)) || 0)))} /></label>
    <button type="button" onClick={() => onResolve(maneuver, damage)}>Resolve incoming maneuver</button>
  </fieldset>;
}

export type WhirlwindTarget = { name: string; cmd: number; immune: boolean; size: CreatureSize; legs: number; hardness: number };
export const newWhirlwindTarget = (): WhirlwindTarget => ({ name: "", cmd: 10, immune: false, size: "medium", legs: 2, hardness: 0 });

export function WhirlwindTargets({ targets, trip, sunder, onChange }: {
  targets: WhirlwindTarget[];
  trip: boolean;
  sunder: boolean;
  onChange: (targets: WhirlwindTarget[]) => void;
}) {
  const update = (index: number, patch: Partial<WhirlwindTarget>) =>
    onChange(targets.map((target, row) => row === index ? { ...target, ...patch } : target));
  const integer = (value: string, minimum: number, maximum: number) => Math.max(minimum, Math.min(maximum, Math.trunc(Number(value)) || 0));
  return <fieldset className="precision-damage-controls">
    <legend>Whirlwind Maneuver targets</legend>
    <p>Enter every opponent you threaten.</p>
    {targets.map((target, index) => <fieldset key={index} className="precision-damage-controls">
      <legend>Opponent {index + 1}</legend>
      <label>Whirlwind opponent {index + 1} name<input maxLength={60} value={target.name}
        onChange={(event) => update(index, { name: event.target.value })} /></label>
      <label>Whirlwind opponent {index + 1} CMD<input type="number" min="1" max="999" value={target.cmd}
        onChange={(event) => update(index, { cmd: integer(event.target.value, 1, 999) })} /></label>
      {trip && <>
        <label>Whirlwind opponent {index + 1} size<select value={target.size}
          onChange={(event) => update(index, { size: event.target.value as CreatureSize })}>
          {creatureSizes.map((size) => <option value={size} key={size}>{size}</option>)}
        </select></label>
        <label>Whirlwind opponent {index + 1} legs<input type="number" min="2" max="99" value={target.legs}
          onChange={(event) => update(index, { legs: integer(event.target.value, 2, 99) })} /></label>
      </>}
      {sunder && <label>Whirlwind opponent {index + 1} item hardness<input type="number" min="0" max="999" value={target.hardness}
        onChange={(event) => update(index, { hardness: integer(event.target.value, 0, 999) })} /></label>}
      <label className="attack-damage-toggle"><input type="checkbox" checked={target.immune}
        onChange={(event) => update(index, { immune: event.target.checked })} /> Whirlwind opponent {index + 1} is immune to this maneuver</label>
      {targets.length > 1 && <button type="button" className="secondary-button"
        onClick={() => onChange(targets.filter((_, row) => row !== index))}>Remove Whirlwind opponent {index + 1}</button>}
    </fieldset>)}
    <button type="button" className="secondary-button" onClick={() => onChange([...targets, newWhirlwindTarget()])}>Add threatened opponent</button>
  </fieldset>;
}

export function ManeuverMasterFocusControls({ reliableAvailable, wisdomModifier, swiftUsed, pending, onPrepare }: {
  reliableAvailable: boolean;
  wisdomModifier?: number;
  swiftUsed: boolean;
  pending?: ActiveEffect;
  onPrepare: (focus: typeof reliableManeuverId | typeof meditativeManeuverId) => void;
}) {
  return <fieldset className="precision-damage-controls">
    <legend>Maneuver Master focus</legend>
    <button type="button" disabled={swiftUsed || !reliableAvailable} onClick={() => onPrepare(reliableManeuverId)}>
      Prepare Reliable Maneuver (1 ki, swift)
    </button>
    {wisdomModifier !== undefined && <button type="button" disabled={swiftUsed} onClick={() => onPrepare(meditativeManeuverId)}>
      Prepare Meditative Maneuver (swift)
    </button>}
    {pending && <p role="status">{pending.description}</p>}
  </fieldset>;
}
