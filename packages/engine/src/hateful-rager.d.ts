import type { ActiveEffect, HatefulRage } from "../../types/src/index.js";
export const hatefulRageId: string;
export const hatefulRageFatigueId: string;
export const hatefulRageExhaustionId: string;
export function hatefulRageAbilityBonus(level: number): number;
export function normalizeHatefulRage(value: unknown): HatefulRage | undefined;
export function endHatefulRage(effects: ActiveEffect[], tireless: boolean): ActiveEffect[];
