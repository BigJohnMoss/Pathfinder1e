import type { ImprovisedWeapon } from "../../types/src/index.js";

export const improvisedWeaponPrefix: string;
export const improvisedDamageDice: string[];
export const improvisedHandling: ImprovisedWeapon["handling"][];
export const improvisedDamageTypes: ImprovisedWeapon["damageType"][];
export function normalizeImprovisedWeapon(value: unknown): ImprovisedWeapon | undefined;
export function improvisedWeaponProfile(weapon: ImprovisedWeapon, options: {
  mastery: boolean; catchOffGuard: boolean; throwAnything: boolean; thrown: boolean;
}): { damage: string; critical: string; nonproficiencyPenalty: number; range?: number };
