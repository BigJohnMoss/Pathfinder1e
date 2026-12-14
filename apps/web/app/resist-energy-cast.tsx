import { useState } from "react";
import { resistEnergyAtCasterLevel, resistEnergyTypes, roundsPerMinute } from "../../../packages/engine/src/resist-energy.js";
import type { ActiveEffect, CharacterSpell, EnergyType } from "../../../packages/types/src/index.js";

export function isResistEnergy(spell: CharacterSpell) {
  return (spell.baseSpellId ?? spell.id) === "resist-energy";
}

export function resistEnergySelfEffect(energy: EnergyType, casterLevel: number, extended = false): ActiveEffect | undefined {
  const result = resistEnergyAtCasterLevel(casterLevel, energy, extended);
  if (!result) return;
  return {
    id: `spell-resist-energy-${Date.now()}-${Math.random()}`,
    name: `Resist Energy (${energy})`,
    target: "self",
    bonus: 0,
    description: `${result.resistEnergy.value} ${energy} resistance`,
    ...result,
  };
}

export function ResistEnergyCast({ quick = false, casterLevel, disabled, title, extended, onCast }: {
  quick?: boolean;
  casterLevel: number;
  disabled: boolean;
  title?: string;
  extended?: boolean;
  onCast: (selfEnergy?: EnergyType) => void;
}) {
  const [energy, setEnergy] = useState<EnergyType>("acid");
  const prefix = quick ? "Quick cast" : "Cast";
  const stats = resistEnergyAtCasterLevel(casterLevel, energy, extended);
  return <>
    <label>{quick ? "Quick Resist Energy type" : "Resist Energy type"}
      <select aria-label={quick ? "Quick Resist Energy type" : "Resist Energy type"} value={energy}
        disabled={disabled} onChange={(event) => setEnergy(event.currentTarget.value as EnergyType)}>
        {resistEnergyTypes.map((type) => <option key={type} value={type}>{type[0].toUpperCase() + type.slice(1)}</option>)}
      </select>
    </label>
    {stats && <small>{stats.resistEnergy.value} resistance · {stats.roundsRemaining / roundsPerMinute} min</small>}
    <button type="button" className="cast-spell-button" aria-label={`${prefix} Resist Energy on another creature`}
      disabled={disabled} title={title} onClick={() => onCast()}>Cast on another creature</button>
    <button type="button" aria-label={`${prefix} Resist Energy on self`}
      disabled={disabled || !stats} title={title} onClick={() => onCast(energy)}>Cast on self</button>
  </>;
}
