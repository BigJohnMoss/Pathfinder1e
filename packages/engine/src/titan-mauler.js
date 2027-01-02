import { impactWeaponDamage } from "./weapon-impact.js";

const weaponSizes = ["fine", "diminutive", "tiny", "small", "medium", "large", "huge", "gargantuan", "colossal"];

export function titanWeaponGrip({ weaponHandling, requiresTwoHands, ranged, weaponSizeDelta = 0, jotungrip, level }) {
  const sizedHands = requiresTwoHands || weaponHandling === "two-handed" ? 2 : weaponHandling === "light" ? 0 : 1;
  const massiveTwoHander = sizedHands === 2 && weaponSizeDelta === 1 && level >= 3;
  if (sizedHands + weaponSizeDelta > 2 && !massiveTwoHander) return undefined;
  const usesJotungrip = Boolean(jotungrip && sizedHands === 2 && !ranged && !weaponSizeDelta && level >= 2);
  const penalty = weaponSizeDelta
    ? Math.max(0, 2 * weaponSizeDelta + (massiveTwoHander ? 4 : 0) - Math.floor(level / 3))
    : usesJotungrip ? 2 : 0;
  return { twoHanded: !usesJotungrip && sizedHands + weaponSizeDelta >= 2,
    light: sizedHands + weaponSizeDelta === 0, usesJotungrip, penalty };
}

export function titanWeaponDamage(mediumDamage, smallDamage, characterSize, weaponSizeDelta) {
  const medium = weaponSizes.indexOf("medium");
  const size = weaponSizes.indexOf(characterSize.toLowerCase());
  const intendedSize = Math.min(weaponSizes.length - 1, (size < 0 ? medium : size) + weaponSizeDelta);
  if (intendedSize < medium) return smallDamage ?? mediumDamage;
  let damage = mediumDamage;
  for (let index = medium; index < intendedSize; index += 1) {
    damage = impactWeaponDamage(damage, weaponSizes[index]);
  }
  return damage;
}

export function oversizedWeaponWeightMultiplier(characterSize, sizeDelta) {
  const sizeIndex = weaponSizes.indexOf(characterSize.toLowerCase());
  const medium = weaponSizes.indexOf("medium");
  return sizeDelta > 0 ? 2 ** ((sizeIndex < 0 ? medium : sizeIndex) + sizeDelta - medium) : 1;
}
