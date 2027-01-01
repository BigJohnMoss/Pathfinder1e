import type { ActiveEffect, BarbarianRage } from "../../types/src/index.js";
export const hatefulRageId: string;
export const deepwaterRageId: string;
export const barbarianRageFatigueId: string;
export const barbarianRageExhaustionId: string;
export function isBarbarianRageId(id: string): boolean;
export function barbarianRageAbilityBonus(level: number): number;
export function normalizeBarbarianRage(value: unknown): BarbarianRage | undefined;
export function endBarbarianRage(effects: ActiveEffect[], rageId: string, tireless: boolean): ActiveEffect[];
