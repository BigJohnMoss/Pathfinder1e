import { useState } from "react";
import { rollD20Check } from "../../../packages/engine/src/index.js";
import type { CharacterSpell, GrappleCondition } from "../../../packages/types/src/index.js";

export type GrappleCastingRules = {
  condition: GrappleCondition;
  modifier: number;
  divine?: boolean;
};

export function concentrationCasterLevel(classId: string, spellcastingLevel: number) {
  return classId === "paladin" || classId === "ranger" ? Math.max(0, spellcastingLevel - 3) : spellcastingLevel;
}

export function useGrappleCasting(rules?: GrappleCastingRules) {
  const [cmbInput, setCmbInput] = useState("");
  const [result, setResult] = useState("");
  const active = Boolean(rules && rules.condition !== "none");
  const cmb = Number(cmbInput);
  const validCmb = cmbInput.trim() !== "" && Number.isInteger(cmb) && Math.abs(cmb) <= 999;
  const blockedComponents = (spell: CharacterSpell) => rules?.condition === "pinned"
    && Boolean(spell.components?.some((component) => {
      const parts = component.toUpperCase().split("/").map((part) => part.trim());
      return parts.includes("S") || (parts.includes("M") && !(rules.divine && parts.includes("DF")));
    }));
  const canAttempt = (spell: CharacterSpell) => !active || (validCmb && !blockedComponents(spell));
  const resolve = (spell: CharacterSpell, level: number, bonus = 0) => {
    if (!active || !rules) return true;
    const dc = 10 + cmb + level;
    const roll = rollD20Check(rules.modifier + bonus);
    const success = roll.total >= dc;
    setResult(`${spell.name} concentration ${roll.total} against DC ${dc} · ${success ? "Success" : "Spell lost"}`);
    return success;
  };
  const controls = active && <fieldset className="archetype-spell-controls">
    <legend>Grapple concentration</legend>
    <label>Grappler CMB<input type="number" step="1" min="-999" max="999" value={cmbInput} onChange={(event) => {
      setCmbInput(event.target.value);
      setResult("");
    }} /></label>
    <p className="hint">Enter the grappler’s CMB to cast. DC is 10 + CMB + spell level.</p>
    {rules?.condition === "pinned" && <p className="hint">While pinned, spells with somatic or material components are unavailable.</p>}
    {result && <output aria-label="Grapple concentration result" aria-live="polite">{result}</output>}
  </fieldset>;
  return { canAttempt, resolve, controls };
}
