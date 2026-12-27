export type SingleWeaponStrike = { id: string; offset: number };
export function singleWeaponFullAttack(
  baseAttackBonus: number,
  options?: { hasted?: boolean; speedWeapon?: boolean; pathfindersPast?: boolean },
): SingleWeaponStrike[];
