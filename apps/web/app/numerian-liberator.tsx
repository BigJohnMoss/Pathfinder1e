import { useState } from "react";

export type NumerianLiberatorControls = {
  hardnessBypass: number;
  disruptorBonus: number;
  disruptiveRage: boolean;
};

export function DefensiveCasting({ classBonus, disruptiveRage, onCheck }: {
  classBonus: number;
  disruptiveRage: boolean;
  onCheck: (modifier: number, dc: number) => void;
}) {
  const [spellLevel, setSpellLevel] = useState("1");
  const [modifier, setModifier] = useState("0");
  const [threatened, setThreatened] = useState(false);
  const [canReact, setCanReact] = useState(false);
  const level = Number(spellLevel);
  const concentration = Number(modifier);
  const valid = spellLevel !== "" && Number.isInteger(level) && level >= 0 && level <= 9
    && Number.isInteger(concentration) && Math.abs(concentration) <= 99;
  const bonus = threatened ? classBonus + (disruptiveRage && canReact ? 4 : 0) : 0;
  const dc = 15 + 2 * level + bonus;
  return <fieldset>
    <legend>Disruptor</legend>
    <label>Opponent spell level<input type="number" min="0" max="9" value={spellLevel}
      onChange={(event) => setSpellLevel(event.currentTarget.value)} /></label>
    <label>Opponent concentration modifier<input type="number" min="-99" max="99" value={modifier}
      onChange={(event) => setModifier(event.currentTarget.value)} /></label>
    <label><input type="checkbox" checked={threatened} onChange={(event) => setThreatened(event.currentTarget.checked)} />
      Opponent is in your threatened area
    </label>
    {threatened && disruptiveRage && <label>
      <input type="checkbox" checked={canReact} onChange={(event) => setCanReact(event.currentTarget.checked)} />
      You know the opponent’s location and can make an attack of opportunity
    </label>}
    {valid && <p>Defensive casting DC <output aria-label="Opponent defensive casting DC">{dc}</output></p>}
    <button type="button" disabled={!valid} onClick={() => onCheck(concentration, dc)}>Roll opponent defensive casting</button>
  </fieldset>;
}
