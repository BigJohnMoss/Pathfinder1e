import type { ActiveEffect, DeepwaterBreath, DeepwaterSuffocation } from "../../types/src/index.js";
export const deepwaterBreathId: string;
export function normalizeDeepwaterBreath(value: unknown): DeepwaterBreath | undefined;
export function prepareDeepwaterCheck(effect: ActiveEffect, constitutionModifier: number, unconscious?: boolean): ActiveEffect;
export function setDeepwaterSuffocation(effect: ActiveEffect, phase: DeepwaterSuffocation): ActiveEffect;
