export function monkFlurryAttackOffsets(monkLevel, flurryBaseAttackBonus, useKi = false, hasted = false) {
  const iteratives = Array.from({ length: Math.ceil(flurryBaseAttackBonus / 5) }, (_, index) => -5 * index);
  const extraAttacks = monkLevel >= 15 ? [0, -5, -10] : monkLevel >= 8 ? [0, -5] : [0];
  if (useKi) extraAttacks.push(0);
  if (hasted) extraAttacks.push(0);
  return [...iteratives, ...extraAttacks].sort((first, second) => second - first).map((offset) => offset - 2);
}
