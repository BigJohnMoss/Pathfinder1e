import { useState } from "react";
import type { ActiveEffect } from "../../../packages/types/src/index.js";
import type { DailyResource } from "./class-features";
import type { SpellCastingEnhancement } from "./spell-casting-enhancement";

export const ectoplasmicAptitudeEffectId = "witch-ectoplasmic-aptitude-action";

export function useEctoplasmicAptitude({ resource, effects, onEffect, restriction, swiftActionUsed }: {
  resource?: DailyResource;
  effects: ActiveEffect[];
  onEffect: (effect: ActiveEffect) => void;
  restriction?: string;
  swiftActionUsed: boolean;
}): SpellCastingEnhancement {
  const [armed, setArmed] = useState(false);
  const [result, setResult] = useState("");
  const maximum = resource?.maximum ?? 0;
  const used = resource?.used ?? 0;
  const remaining = Math.max(0, maximum - used);
  const usedThisRound = effects.some(({ id }) => id === ectoplasmicAptitudeEffectId);
  const available = Boolean(remaining && !usedThisRound && !swiftActionUsed && !restriction);
  return {
    onCast(spell, succeeded) {
      if (!armed || !available || !resource) return;
      resource.onUsedChange(used + 1);
      onEffect({
        id: ectoplasmicAptitudeEffectId, name: "Ectoplasmic Aptitude", target: "self",
        bonus: 0, roundsRemaining: 1, description: "You spent an immediate action on Ectoplasmic Aptitude.",
      });
      setArmed(false);
      setResult(succeeded
        ? `${spell.name} fully affects incorporeal and ethereal creatures. Its spell slot is unchanged.`
        : `${spell.name} was lost. An Ectoplasmic Aptitude use was spent.`);
    },
    panel: <fieldset className="archetype-spell-controls">
      <legend>Ectoplasmic Aptitude</legend>
      <output aria-label="Ectoplasmic Aptitude spell uses">{remaining} of {maximum} uses remaining</output>
      <label><input type="checkbox" checked={available && armed} disabled={!available}
        onChange={(event) => { setArmed(event.target.checked); setResult(""); }} /> Make the next spell ectoplasmic (immediate action)</label>
      {usedThisRound && <p>Already used an immediate action on Ectoplasmic Aptitude this round.</p>}
      {swiftActionUsed && <p>Shared Subconscious used your swift action this round.</p>}
      {restriction && <p>{restriction}</p>}
      {result && <output aria-label="Ectoplasmic Aptitude result">{result}</output>}
    </fieldset>,
  };
}
