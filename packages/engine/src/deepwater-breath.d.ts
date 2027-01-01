import type { ActiveEffect, DeepwaterBreath, DeepwaterSuffocation } from "../../types/src/index.js";
export const deepwaterBreathId: string;
export const marineTerrorBreathId: string;
export const oceanBreathId: string;
export function isHeldBreathEffect(id: string): boolean;
export function normalizeDeepwaterBreath(value: unknown): DeepwaterBreath | undefined;
export function prepareDeepwaterCheck(effect: ActiveEffect, constitutionModifier: number, unconscious?: boolean, label?: string): ActiveEffect;
export function setDeepwaterSuffocation(effect: ActiveEffect, phase: DeepwaterSuffocation): ActiveEffect;
