import type { ActiveEffect, ScarredToleranceSave } from "../../types/src/index.js";
export function scarredToleranceConditions(level: number): readonly string[];
export function isScarredCondition(effect: Pick<ActiveEffect, "id" | "name">): boolean;
export function shortenScarredDuration(rounds: number): number;
export function makeScarredCondition(effects: ActiveEffect[], name: string, rounds: number, save?: ScarredToleranceSave): ActiveEffect;
export function normalizeScarredToleranceSave(value: unknown): ScarredToleranceSave | undefined;
export function advanceScarredCondition(effect: ActiveEffect): ActiveEffect[];
