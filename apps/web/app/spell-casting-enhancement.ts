import type { ReactNode } from "react";
import type { CharacterSpell } from "../../../packages/types/src/index.js";

export type SpellCastingEnhancement = {
  panel?: ReactNode;
  saveDcBonus?: (spell: CharacterSpell) => number;
  onCast: (spell: CharacterSpell, succeeded: boolean, saveDc: number) => void;
};
