export type AttackConcealment = "none" | "partial" | "total";
export function resolveAttackConcealment(
  concealment: AttackConcealment,
  options: { melee: boolean; feats?: readonly string[]; bypass?: boolean; precisionThroughTotal?: boolean },
): { missChance: number; reroll: boolean; allowsPrecision: boolean };
