import { useState } from "react";

export const bonesOfStoneMagicId = "student-of-stone-bones-magic";
export const bonesOfStoneChaoticId = "student-of-stone-bones-chaotic";
export const soulOfStoneId = "student-of-stone-tremorsense";
export type StoneBypass = "magic" | "chaotic";
export type ArmorClassVariant = "normal" | "touch" | "flatFooted";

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
