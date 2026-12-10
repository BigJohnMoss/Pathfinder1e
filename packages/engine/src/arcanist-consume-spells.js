// Advanced Class Guide, Arcanist: Consume Spells.
export function consumeArcanistSlot({ level, slotsAvailable, usesSpent, dailyLimit, reservoirPoints, reservoirMaximum }) {
  if (!Number.isInteger(level) || level < 1 || level > 9 || slotsAvailable < 1 || usesSpent >= dailyLimit) return null;
  const pointsGained = Math.min(level, Math.max(0, reservoirMaximum - reservoirPoints));
  return { reservoirPoints: reservoirPoints + pointsGained, pointsGained, usesSpent: usesSpent + 1 };
}
