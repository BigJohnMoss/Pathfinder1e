import type { ReactNode } from "react";
import type { CharacterSpell } from "../../../packages/types/src/index.js";

export type SpellCastingEnhancement = {
  panel?: ReactNode;
  onCast: (spell: CharacterSpell, succeeded: boolean) => void;
};
