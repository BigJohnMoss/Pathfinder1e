import type { ActiveEffect, DrunkenRageState } from "../../types/src/index.js";
export const drunkenRageStateId: string;
export const drunkenDrinkId: string;
export const drunkenSpeedId: string;
export const drunkenRageDuration: number;
export function normalizeDrunkenRage(value: unknown): DrunkenRageState;
export function tickDrunkenRage(state: DrunkenRageState, elapsed: number): DrunkenRageState;
export function changeDrunkenRage(effects: ActiveEffect[], update: (state: DrunkenRageState) => DrunkenRageState): ActiveEffect[];
