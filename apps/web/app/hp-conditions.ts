export function isUnconsciousFromNonlethal(currentHitPoints: number, nonlethalDamage: number): boolean {
  return currentHitPoints >= 0 && nonlethalDamage > currentHitPoints;
}
