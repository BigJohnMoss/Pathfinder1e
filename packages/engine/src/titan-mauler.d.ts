export function titanWeaponGrip(options: {
  weaponHandling?: "light" | "one-handed" | "two-handed" | "ranged";
  requiresTwoHands?: boolean;
  ranged?: boolean;
  weaponSizeDelta?: number;
  jotungrip?: boolean;
  level: number;
}): { twoHanded: boolean; light: boolean; usesJotungrip: boolean; penalty: number } | undefined;

export function titanWeaponDamage(mediumDamage: string, smallDamage: string | undefined, characterSize: string, weaponSizeDelta: number): string;
export function oversizedWeaponWeightMultiplier(characterSize: string, sizeDelta: number): number;
