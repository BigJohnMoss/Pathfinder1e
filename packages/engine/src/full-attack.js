/** Ordered strikes for a full attack with a single manufactured weapon. */
export function singleWeaponFullAttack(baseAttackBonus, { hasted = false, speedWeapon = false, pathfindersPast = false } = {}) {
  const strikes = [{ id: "base", offset: 0 }];
  // Haste and the Speed weapon ability grant the same extra strike, not two.
  if (hasted || speedWeapon || pathfindersPast) strikes.push({ id: "extra", offset: 0 });
  if (hasted && pathfindersPast) strikes.push({ id: "pathfinders-past", offset: 0 });
  for (let penalty = 5; penalty < Math.min(baseAttackBonus, 20); penalty += 5)
    strikes.push({ id: `iterative-${penalty}`, offset: -penalty });
  return strikes;
}
