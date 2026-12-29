import { useState } from "react";
import { normalizeResistEnergy, resistEnergyAtCasterLevel, resistEnergyTypes, roundsPerMinute } from "../../../packages/engine/src/resist-energy.js";
import type { ActiveEffect, CharacterSpell, EnergyType } from "../../../packages/types/src/index.js";

export function isResistEnergy(spell: CharacterSpell) {
  return (spell.baseSpellId ?? spell.id) === "resist-energy";
}

export function resistEnergySelfEffect(energy: EnergyType, casterLevel: number, extended = false): ActiveEffect | undefined {
  const result = resistEnergyAtCasterLevel(casterLevel, energy, extended);
  return result && createResistEnergyEffect(result.resistEnergy.energy, result.resistEnergy.value, result.roundsRemaining);
}

function createResistEnergyEffect(energy: EnergyType, value: number, roundsRemaining: number): ActiveEffect | undefined {
  const resistEnergy = normalizeResistEnergy({ energy, value });
  if (!resistEnergy || !Number.isSafeInteger(roundsRemaining) || roundsRemaining < 1 || roundsRemaining > 99999) return;
  return {
    id: `spell-resist-energy-${Date.now()}-${Math.random()}`,
    name: `Resist Energy (${energy})`,
    target: "self",
    bonus: 0,
    description: `${value} ${energy} resistance`,
    resistEnergy,
    roundsRemaining,
  };
}

function ResistEnergyTypeOptions({ fixedEnergy }: { fixedEnergy?: EnergyType }) {
  return <>{(fixedEnergy ? [fixedEnergy] : resistEnergyTypes).map((type) =>
    <option key={type} value={type}>{type[0].toUpperCase() + type.slice(1)}</option>)}</>;
}

export function ReceiveResistEnergy({ onReceive }: { onReceive: (effect: ActiveEffect) => void }) {
  const [energy, setEnergy] = useState<EnergyType>("acid");
  const [strength, setStrength] = useState(10);
  const [duration, setDuration] = useState("");
  const [unit, setUnit] = useState<"minutes" | "rounds">("minutes");
  const amount = Number(duration);
  const rounds = amount * (unit === "minutes" ? roundsPerMinute : 1);
  const canReceive = Number.isSafeInteger(amount) && rounds >= 1 && rounds <= 99999;
  return <details className="receive-resist-energy">
    <summary>Receive Resist Energy</summary>
    <p className="hint">Enter the resistance and remaining time the caster gives you. This only changes your sheet.</p>
    <div className="effect-form">
      <label>Energy type<select aria-label="Received Resist Energy type" value={energy}
        onChange={(event) => setEnergy(event.currentTarget.value as EnergyType)}><ResistEnergyTypeOptions /></select></label>
      <label>Resistance<select aria-label="Received Resist Energy strength" value={strength}
        onChange={(event) => setStrength(Number(event.currentTarget.value))}>
        {[10, 20, 30].map((value) => <option key={value} value={value}>{value}</option>)}
      </select></label>
      <label>Time left<input type="number" aria-label="Received Resist Energy time left" min="1"
        max={Math.floor(99999 / (unit === "minutes" ? roundsPerMinute : 1))} step="1" value={duration}
        onChange={(event) => setDuration(event.currentTarget.value)} /></label>
      <label>Unit<select aria-label="Received Resist Energy time unit" value={unit}
        onChange={(event) => setUnit(event.currentTarget.value as "minutes" | "rounds")}>
        <option value="minutes">Minutes</option><option value="rounds">Rounds</option>
      </select></label>
      <button type="button" disabled={!canReceive} onClick={() => {
        if (!canReceive) return;
        const effect = createResistEnergyEffect(energy, strength, rounds);
        if (!effect) return;
        onReceive(effect);
        setDuration("");
      }}>Apply received Resist Energy</button>
    </div>
  </details>;
}

export function ResistEnergyCast({ quick = false, casterLevel, disabled, title, extended, fixedEnergy, onCast }: {
  quick?: boolean;
  casterLevel: number;
  disabled: boolean;
  title?: string;
  extended?: boolean;
  fixedEnergy?: EnergyType;
  onCast: (selfEnergy?: EnergyType) => void;
}) {
  const [selectedEnergy, setEnergy] = useState<EnergyType>("acid");
  const energy = fixedEnergy ?? selectedEnergy;
  const prefix = quick ? "Quick cast" : "Cast";
  const stats = resistEnergyAtCasterLevel(casterLevel, energy, extended);
  return <>
    <label>{quick ? "Quick Resist Energy type" : "Resist Energy type"}
      <select aria-label={quick ? "Quick Resist Energy type" : "Resist Energy type"} value={energy}
        disabled={disabled || Boolean(fixedEnergy)} onChange={(event) => setEnergy(event.currentTarget.value as EnergyType)}>
        <ResistEnergyTypeOptions fixedEnergy={fixedEnergy} />
      </select>
    </label>
    {stats && <small>{stats.resistEnergy.value} resistance · {stats.roundsRemaining / roundsPerMinute} min</small>}
    <button type="button" className="cast-spell-button" aria-label={`${prefix} Resist Energy on another creature`}
      disabled={disabled} title={title} onClick={() => onCast()}>Cast on another creature</button>
    <button type="button" aria-label={`${prefix} Resist Energy on self`}
      disabled={disabled || !stats} title={title} onClick={() => onCast(energy)}>Cast on self</button>
  </>;
}
