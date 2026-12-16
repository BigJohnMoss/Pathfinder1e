import type { D20Roll } from "./dice.js";
export const stabilizationDC: 10;
export type HitPointChange = "damage" | "healing" | "manual";
export function resolveStabilizationCheck(input: {
  hp: number; constitution: number; modifier: number; continuousDamage?: boolean;
}, random?: () => number): { roll: D20Roll | null; stable: boolean; hp: number; reachedDeathThreshold: boolean } | null;
export function updateStabilization(input: {
  previousHp: number; nextHp: number; constitution: number; stable: boolean; change: HitPointChange;
}): boolean;
