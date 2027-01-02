import { impactWeaponDamage } from "./weapon-impact.js";

export const improvisedWeaponPrefix = "improvised-weapon-";
export const improvisedDamageDice = ["1", "1d2", "1d3", "1d4", "1d6", "1d8", "1d10", "2d6", "2d8", "3d6", "3d8", "4d6"];
export const improvisedHandling = ["light", "one-handed", "two-handed"];
export const improvisedDamageTypes = ["bludgeoning", "piercing", "slashing"];

export function normalizeImprovisedWeapon(value) {
  if (!improvisedDamageDice.includes(value?.damage)
    || !improvisedHandling.includes(value.handling)
    || !improvisedDamageTypes.includes(value.damageType)) return undefined;
  const { damage, handling, damageType } = value;
  return { damage, handling, damageType };
}

export function improvisedWeaponProfile(weapon, { mastery, catchOffGuard, throwAnything, thrown }) {
  const suitableFeat = thrown ? throwAnything : catchOffGuard;
  const maxDamage = weapon.handling === "two-handed" ? "2d6" : "1d8";
  const canIncreaseDamage = mastery && improvisedDamageDice.indexOf(weapon.damage) < improvisedDamageDice.indexOf(maxDamage);
  return {
    damage: canIncreaseDamage ? impactWeaponDamage(weapon.damage, "small") : weapon.damage,
    critical: mastery ? "19–20/×2" : "×2",
    nonproficiencyPenalty: mastery || suitableFeat ? 0 : -4,
    ...(thrown ? { range: 10 } : {}),
  };
}
