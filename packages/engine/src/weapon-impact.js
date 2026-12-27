// Pathfinder RPG FAQ, Size Changes, Effective Size Changes, and Damage Dice Progression.
const damageDice = [
  "1", "1d2", "1d3", "1d4", "1d6", "1d8", "1d10", "2d6", "2d8", "3d6", "3d8", "4d6", "4d8", "6d6", "6d8", "8d6", "8d8", "12d6", "12d8", "16d6",
];
const equivalentDice = { "2d4": "1d8", "3d4": "2d6", "4d4": "2d8", "1d12": "2d6", "2d10": "3d8" };
const smallOrSmaller = new Set(["fine", "diminutive", "tiny", "small"]);

export function impactWeaponDamage(damage, size) {
  const die = damage.toLowerCase().trim();
  const index = damageDice.indexOf(equivalentDice[die] ?? die);
  if (index < 0) return damage;
  const steps = smallOrSmaller.has(size.toLowerCase()) || index <= damageDice.indexOf("1d6") ? 1 : 2;
  return damageDice[index + steps] ?? damage;
}
