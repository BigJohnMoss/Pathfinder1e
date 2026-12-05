import { useState } from "react";

export const bonesOfStoneMagicId = "student-of-stone-bones-magic";
export const bonesOfStoneChaoticId = "student-of-stone-bones-chaotic";
export const soulOfStoneId = "student-of-stone-tremorsense";
export type StoneBypass = "magic" | "chaotic";
export type ArmorClassVariant = "normal" | "touch" | "flatFooted";
export type FistEnergy = "acid" | "cold" | "electricity" | "fire";

export function StoneConfirmationControls({ armorClass, onConfirm }: {
  armorClass: Record<ArmorClassVariant, number>;
  onConfirm: (modifier: number, dc: number) => void;
}) {
  const [modifier, setModifier] = useState(0);
  const [variant, setVariant] = useState<ArmorClassVariant>("normal");
  const dc = armorClass[variant] + 4;
  return <fieldset className="precision-damage-controls">
    <legend>Hard as Stone</legend>
    <label>Confirmation AC type<select value={variant} onChange={(event) => setVariant(event.target.value as ArmorClassVariant)}>
      <option value="normal">Normal</option><option value="touch">Touch</option><option value="flatFooted">Flat-footed</option>
    </select></label>
    <label>Opponent critical confirmation modifier<input type="number" min={-99} max={99} value={Number.isNaN(modifier) ? "" : modifier}
      onChange={(event) => setModifier(event.target.valueAsNumber)} /></label>
    <button type="button" disabled={!Number.isInteger(modifier) || Math.abs(modifier) > 99} onClick={() => onConfirm(modifier, dc)}>
      Roll incoming critical confirmation (AC {dc})
    </button>
  </fieldset>;
}

export function ElementalFistControls({ acidOnly, prepared, remaining, spentThisRound, onPrepare, onCancel }: {
  acidOnly: boolean;
  prepared: FistEnergy | undefined;
  remaining: number;
  spentThisRound: boolean;
  onPrepare: (energy: FistEnergy) => void;
  onCancel: () => void;
}) {
  const [energy, setEnergy] = useState<FistEnergy>("acid");
  return <fieldset className="precision-damage-controls">
    <legend>Elemental Fist</legend>
    <p>{remaining} daily attempts remaining</p>
    {acidOnly ? <p>Energy type Acid</p> : <label>Elemental Fist attack energy<select value={energy}
      onChange={(event) => setEnergy(event.target.value as FistEnergy)}>
      <option value="acid">Acid</option><option value="cold">Cold</option><option value="electricity">Electricity</option><option value="fire">Fire</option>
    </select></label>}
    {prepared ? <>
      <p>Prepared {prepared} for your next unarmed attack.</p>
      <button type="button" className="secondary-button" onClick={onCancel}>Cancel Elemental Fist declaration</button>
    </> : <button type="button" disabled={remaining < 1 || spentThisRound} onClick={() => onPrepare(acidOnly ? "acid" : energy)}>
      Declare Elemental Fist for next unarmed attack
    </button>}
  </fieldset>;
}
