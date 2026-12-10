export function consumeArcanistSlot(state: {
  level: number;
  slotsAvailable: number;
  usesSpent: number;
  dailyLimit: number;
  reservoirPoints: number;
  reservoirMaximum: number;
}): { reservoirPoints: number; pointsGained: number; usesSpent: number } | null;
