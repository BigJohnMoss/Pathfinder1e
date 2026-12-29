import type { CharacterClass } from "../../types/src/index.js";
export const seasonWitchFeatureId: string;
export const seasonWitchHexFeatureId: string;
export function seasonWitchHexIds(season: string | undefined): string[];
export function normalizeSeasonWitchChoices(witch: CharacterClass | undefined, choices: Record<string, string>): Record<string, string>;
