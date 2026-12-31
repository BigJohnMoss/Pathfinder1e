import { useState } from "react";
import { resolveAttackRoll, rollD20Check } from "../../../packages/engine/src/index.js";

export type SidestepDefense = { bonus: number; armorClass: number; flatFootedArmorClass: number; deniesDodge: boolean };

export function SidestepDefense({ defense }: { defense: SidestepDefense }) {
  const [modifier, setModifier] = useState("0");
  const [flatFooted, setFlatFooted] = useState(false);
  const [result, setResult] = useState("");
  const normalBonus = defense.deniesDodge ? 0 : defense.bonus;
  const armorClass = flatFooted ? defense.flatFootedArmorClass : defense.armorClass + normalBonus;
  const attackBonus = Number(modifier);
  const validModifier = modifier.trim() !== "" && Number.isInteger(attackBonus) && Math.abs(attackBonus) <= 99;
  return <fieldset>
    <legend>Sidestep</legend>
    <label>Opportunity attack modifier <input type="number" min={-99} max={99} value={modifier}
      onChange={(event) => setModifier(event.target.value)} /></label>
    <label><input type="checkbox" checked={flatFooted} onChange={(event) => setFlatFooted(event.target.checked)} />Use flat-footed AC for Sidestep</label>
    <p>AC {armorClass} against an attack of opportunity provoked by your maneuver.
      {!flatFooted && normalBonus > 0 && ` Sidestep adds +${normalBonus} dodge AC.`}</p>
    <button type="button" disabled={!validModifier} onClick={() => {
      if (!validModifier) return;
      const attack = rollD20Check(attackBonus);
      const { hit } = resolveAttackRoll(attack, armorClass);
      setResult(`${hit ? "Hit" : "Miss"} against AC ${armorClass}. Attack ${attack.total} (natural ${attack.natural}).`);
    }}>Roll maneuver opportunity attack</button>
    {result && <output aria-label="Sidestep result">{result}</output>}
  </fieldset>;
}
