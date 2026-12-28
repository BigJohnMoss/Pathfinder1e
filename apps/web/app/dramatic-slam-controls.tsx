import { useRef, useState } from "react";
import { creatureSizes, type CreatureSize } from "../../../packages/engine/src/index.js";

export const dazzlingRetryPrefix = "dazzling-display-retry-";

type Foe = { id: number; name: string; hitDice: number; wisdom: number; immune: boolean; size: CreatureSize };
export type DramaticSlamTarget = { id: number; name: string; dc: number; immune: boolean; sizeAdjustment?: number };

const newFoe = (id: number): Foe => ({ id, name: "", hitDice: 1, wisdom: 0, immune: false, size: "medium" });
const integer = (raw: string, minimum: number, maximum: number) =>
  Math.max(minimum, Math.min(maximum, Math.trunc(Number(raw)) || 0));

export function DramaticSlamControls({ modifier, dazzlingSize, restriction, onRoll }: {
  modifier: number;
  dazzlingSize?: CreatureSize;
  restriction?: string;
  onRoll: (targets: DramaticSlamTarget[]) => void;
}) {
  const label = dazzlingSize ? "Dazzling Display" : "Dramatic Slam";
  const [foes, setFoes] = useState([newFoe(1)]);
  const nextId = useRef(2);
  const updateFoe = (id: number, change: Partial<Foe>) =>
    setFoes((current) => current.map((foe) => foe.id === id ? { ...foe, ...change } : foe));
  return <fieldset className="precision-damage-controls">
    <legend>{label}</legend>
    <p className="hint">{dazzlingSize ? "Full-round action. Include each foe within 30 feet who can see your display."
      : "Use a swift action to demoralize foes within 30 ft. who saw the slam and can see and hear you."}</p>
    {foes.map((foe, index) => <fieldset key={foe.id}>
      <legend>Foe {index + 1}</legend>
      <div className="custom-roll maneuver-fields">
        <label>Foe {index + 1} name<input maxLength={60} value={foe.name} onChange={(event) => updateFoe(foe.id, { name: event.target.value })} /></label>
        <label>Foe {index + 1} Hit Dice<input type="number" min="1" max="99" step="1" value={foe.hitDice}
          onChange={(event) => updateFoe(foe.id, { hitDice: integer(event.target.value, 1, 99) })} /></label>
        <label>Foe {index + 1} Wisdom modifier<input type="number" min="-99" max="99" step="1" value={foe.wisdom}
          onChange={(event) => updateFoe(foe.id, { wisdom: integer(event.target.value, -99, 99) })} /></label>
        {dazzlingSize && <label>Foe {index + 1} size<select value={foe.size}
          onChange={(event) => updateFoe(foe.id, { size: event.target.value as CreatureSize })}>
          {creatureSizes.map((size) => <option value={size} key={size}>{size}</option>)}
        </select></label>}
      </div>
      <label className="attack-damage-toggle"><input type="checkbox" checked={foe.immune} onChange={(event) => updateFoe(foe.id, { immune: event.target.checked })} />
        Foe {index + 1} is immune to demoralize</label>
      {foes.length > 1 && <button type="button" className="secondary-button" onClick={() => setFoes((current) => current.filter(({ id }) => id !== foe.id))}>
        Remove foe {index + 1}
      </button>}
    </fieldset>)}
    <button type="button" className="secondary-button" onClick={() => {
      const foe = newFoe(nextId.current++);
      setFoes((current) => [...current, foe]);
    }}>Add foe</button>
    <button type="button" disabled={Boolean(restriction)} title={restriction} onClick={() => onRoll(foes.map((foe, index) => ({
      id: foe.id, name: foe.name.trim().replace(/\s+/g, " ") || `Foe ${index + 1}`, dc: 10 + foe.hitDice + foe.wisdom, immune: foe.immune,
      sizeAdjustment: dazzlingSize ? 4 * Math.sign(creatureSizes.indexOf(dazzlingSize) - creatureSizes.indexOf(foe.size)) : undefined,
    })))}>Roll {label} Intimidate ({modifier >= 0 ? "+" : "−"}{Math.abs(modifier)})</button>
  </fieldset>;
}
