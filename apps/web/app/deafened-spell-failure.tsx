import { useState } from "react";
import { rollDice } from "../../../packages/engine/src/index.js";
import type { CharacterSpell } from "../../../packages/types/src/index.js";

export function useDeafenedSpellFailure(enabled: boolean) {
  const [result, setResult] = useState("");
  return {
    clear: () => setResult(""),
    resolve(spell: CharacterSpell) {
      const verbal = spell.components?.some((component) => component.split("/").some((part) => part.trim() === "V"));
      if (!enabled || !verbal) return true;
      const { total } = rollDice(1, 100);
      const failed = total <= 20;
      setResult(`${spell.name} rolled ${total} against 20% deafened spell failure. ${failed ? "Spell lost." : "Verbal component succeeds."}`);
      return !failed;
    },
    feedback: enabled && <>
      <p>Deafened casting has a 20% failure chance for verbal spells.</p>
      {result && <output aria-label="Deafened spell failure result" aria-live="polite">{result}</output>}
    </>,
  };
}
