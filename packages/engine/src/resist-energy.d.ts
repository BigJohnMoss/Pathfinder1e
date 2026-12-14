import type { ActiveEffect, EnergyType } from "../../types/src/index.js";

type ResistEnergy = NonNullable<ActiveEffect["resistEnergy"]>;
export const roundsPerMinute: 10;
export const resistEnergyTypes: readonly EnergyType[];
export function normalizeResistEnergy(resistance: unknown): ResistEnergy | undefined;
export function resistEnergyAtCasterLevel(casterLevel: number, energy: EnergyType, extended?: boolean): { resistEnergy: ResistEnergy; roundsRemaining: number } | undefined;
export function activeResistEnergy(effects: readonly ActiveEffect[]): Partial<Record<EnergyType, number>>;
export function deductResistEnergyMinutes(effects: ActiveEffect[], minutes: number): ActiveEffect[];
