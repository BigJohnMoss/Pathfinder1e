import type { SpellModifierSummary } from "../../../packages/types/src/index.js";

export function spellSavingThrowDcText(base: number, modifiers?: SpellModifierSummary) {
  const dc = base + (modifiers?.saveDc ?? 0);
  const situational = modifiers?.conditionalSaveDcs?.map(({ bonus, condition }) => `DC ${dc + bonus} ${condition}`) ?? [];
  return [`DC ${dc}`, ...situational].join(" · ");
}
