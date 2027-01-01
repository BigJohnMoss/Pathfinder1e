import type { ActiveEffect, GiantBaiterState } from "../../types/src/index.js";

export const giantBaiterEffectId: string;
export function normalizeGiantBaiter(value: unknown): GiantBaiterState | undefined;
export function readGiantBaiter(effects: ActiveEffect[]): GiantBaiterState;
export function changeGiantBaiter(effects: ActiveEffect[], update: (state: GiantBaiterState) => GiantBaiterState): ActiveEffect[];
export function advanceGiantBaiter(state: GiantBaiterState): GiantBaiterState;
export function endGiantBaiterTargets(effects: ActiveEffect[]): ActiveEffect[];
