import { rollD20Check } from "./dice.js";

export const stabilizationDC = 10;

// Core Rulebook, Stable Characters and Recovery. Call only for a dying
// creature on its turn; this is a Constitution check, not a Fortitude save.
export function resolveStabilizationCheck({ hp, constitution, modifier, continuousDamage = false }, random) {
  if (!Number.isInteger(hp) || !Number.isInteger(constitution) || constitution < 1
    || hp >= 0 || hp <= -constitution) return null;
  const roll = continuousDamage ? null : rollD20Check(modifier + hp, random);
  const stable = roll !== null && (roll.natural === 20 || roll.total >= stabilizationDC);
  const nextHp = stable ? hp : hp - 1;
  return { roll, stable, hp: nextHp, reachedDeathThreshold: nextHp <= -constitution };
}

// This tracks stabilization only, not whether the character is conscious or alive.
export function updateStabilization({ previousHp, nextHp, constitution, stable, change }) {
  if (nextHp >= 0 || nextHp <= -constitution) return false;
  if (change === "healing" && previousHp > -constitution && nextHp > previousHp) return true;
  return nextHp === previousHp && stable === true;
}
