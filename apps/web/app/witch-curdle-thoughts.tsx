import { useState } from "react";
import { spellHasDescriptor } from "../../../packages/engine/src/index.js";
import type { CharacterSpell } from "../../../packages/types/src/index.js";
import type { DailyResource } from "./class-features";
import type { SpellCastingEnhancement } from "./spell-casting-enhancement";

export function useCurdleThoughts(resource: DailyResource | undefined, restriction?: string): SpellCastingEnhancement {
  const [armed, setArmed] = useState(false);
  const [result, setResult] = useState("");
  const maximum = resource?.maximum ?? 0;
  const used = resource?.used ?? 0;
  const remaining = Math.max(0, maximum - used);
  const available = Boolean(remaining && !restriction);
  const saveDcBonus = (spell: CharacterSpell) => armed && available && spellHasDescriptor(spell, "fear")
    && spell.savingThrow?.trim().toLowerCase() !== "none" ? 2 : 0;

  return {
    saveDcBonus,
    onCast(spell, succeeded, saveDc) {
      if (!resource || !saveDcBonus(spell)) return;
      resource.onUsedChange(used + 1);
      setArmed(false);
      setResult(succeeded ? `${spell.name} uses save DC ${saveDc}.` : `${spell.name} was lost. A Curdle Thoughts use was spent.`);
    },
    panel: <fieldset className="archetype-spell-controls">
      <legend>Curdle Thoughts</legend>
      <output aria-label="Curdle Thoughts uses">{remaining} of {maximum} uses remaining</output>
      <label><input type="checkbox" checked={available && armed} disabled={!available} onChange={(event) => {
        setArmed(event.target.checked);
        setResult("");
      }} /> Increase the next fear spell’s save DC by 2</label>
      {restriction && <p>{restriction}</p>}
      {result && <output aria-label="Curdle Thoughts result">{result}</output>}
    </fieldset>,
  };
}
