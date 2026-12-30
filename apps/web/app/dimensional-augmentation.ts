import type { CharacterSpell } from "../../../packages/types/src/index.js";

export const dimensionalAugmentationResourceId = "dimensionalAugmentation";

export type DimensionalAugmentationResource = {
  maximum: number | null;
  used: number;
  onUsedChange: (uses: number) => void;
};

export function augmentDimensionalSpell(spell: CharacterSpell, spellLevel: number): CharacterSpell {
  const rounds = Math.max(1, spellLevel);
  const longCast = /\b(?:minutes?|hours?|days?|weeks?|months?|years?)\b/i.test(spell.castingTime ?? "");
  return {
    ...spell,
    castingTime: longCast ? spell.castingTime : `${rounds} round${rounds === 1 ? "" : "s"}`,
    components: [...new Set([...(spell.components ?? []), "S", "M"])],
  };
}
