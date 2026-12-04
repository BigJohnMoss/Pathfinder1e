import { useRef, useState } from "react";

type Foe = { id: number; name: string; hitDice: number; wisdom: number; immune: boolean };
export type DramaticSlamTarget = { id: number; name: string; dc: number; immune: boolean };

const newFoe = (id: number): Foe => ({ id, name: "", hitDice: 1, wisdom: 0, immune: false });
const integer = (raw: string, minimum: number, maximum: number) =>
  Math.max(minimum, Math.min(maximum, Math.trunc(Number(raw)) || 0));

export function DramaticSlamControls({ modifier, onRoll }: {
  modifier: number;
  onRoll: (targets: DramaticSlamTarget[]) => void;
}) {
  const [foes, setFoes] = useState([newFoe(1)]);
  const nextId = useRef(2);
  const updateFoe = (id: number, change: Partial<Foe>) =>
    setFoes((current) => current.map((foe) => foe.id === id ? { ...foe, ...change } : foe));
  return <fieldset className="precision-damage-controls">
    <legend>Dramatic Slam</legend>
    <p className="hint">Use a swift action to demoralize foes within 30 ft. who saw the slam and can see and hear you.</p>
    {foes.map((foe, index) => <fieldset key={foe.id}>
      <legend>Foe {index + 1}</legend>
      <div className="custom-roll maneuver-fields">
        <label>Foe {index + 1} name<input maxLength={60} value={foe.name} onChange={(event) => updateFoe(foe.id, { name: event.target.value })} /></label>
        <label>Foe {index + 1} Hit Dice<input type="number" min="1" max="99" step="1" value={foe.hitDice}
          onChange={(event) => updateFoe(foe.id, { hitDice: integer(event.target.value, 1, 99) })} /></label>
        <label>Foe {index + 1} Wisdom modifier<input type="number" min="-99" max="99" step="1" value={foe.wisdom}
          onChange={(event) => updateFoe(foe.id, { wisdom: integer(event.target.value, -99, 99) })} /></label>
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
    <button type="button" onClick={() => onRoll(foes.map((foe, index) => ({
      id: foe.id, name: foe.name.trim() || `Foe ${index + 1}`, dc: 10 + foe.hitDice + foe.wisdom, immune: foe.immune,
    })))}>Roll Dramatic Slam Intimidate ({modifier >= 0 ? "+" : "−"}{Math.abs(modifier)})</button>
  </fieldset>;
}
