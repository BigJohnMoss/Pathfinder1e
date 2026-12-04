import type { ActiveEffect } from "../../../packages/types/src/index.js";
import { creatureSizes, type CreatureSize } from "../../../packages/engine/src/index.js";

export const reliableManeuverId = "maneuver-master-reliable";
export const meditativeManeuverId = "maneuver-master-meditative";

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
