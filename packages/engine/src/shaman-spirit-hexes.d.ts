import type { CharacterClass, CharacterOption } from "../../types/src/index.js";
export const visionaryWanderingSpiritId: string;
export const reciprocalResonanceFeatureId: string;
export const wanderingRitualFeatureId: string;
export const unswornWanderingSpiritId: string;
export const unswornSecondSpiritId: string;
export const unswornAnimalBonusId: string;
export const unswornMinorSpiritId: string;
export const unswornBondIds: string[];
export const deepSpiritFeatureId: string;
export const wavesSpiritId: string;
export const deepShamanAnimalIds: ReadonlySet<string>;
export type ShamanSpiritBonds = {
  primary?: string;
  wandering?: string;
  wanderingSecond?: string;
  suppressWanderingAbility?: boolean;
  wanderingStartAt?: number;
  wanderingGreaterAt?: number;
  wanderingTrueAt?: number;
  wanderingSecondGreaterAt?: number;
  wanderingSecondTrueAt?: number;
};
export function shamanSpirits(shaman: CharacterClass | undefined, classLevel: number, selectedOptions: Record<string, string>): ShamanSpiritBonds;
export function shamanHexMatchesSpirit(
  option: CharacterOption,
  spirits: ReturnType<typeof shamanSpirits>,
  wanderingHex: boolean,
): boolean;
export function shamanHexEligible(option: CharacterOption, shaman: CharacterClass | undefined, classLevel: number,
  spirits: ShamanSpiritBonds, wanderingHex: boolean, priorHexIds?: ReadonlySet<string>): boolean;
export function normalizeShamanHexChoices(
  shaman: CharacterClass | undefined,
  classLevel: number,
  selectedOptions: Record<string, string>,
  hexes: CharacterOption[],
): Record<string, string>;
export function normalizeShamanChoices(
  shaman: CharacterClass | undefined, classLevel: number, selectedOptions: Record<string, string>,
  hexes: CharacterOption[], witchHexes?: CharacterOption[],
): Record<string, string>;
export const shamanWitchHexChoiceKey: string;
export function shamanWitchHexChoiceId(slotId: string): string;
export function shamanWitchHexOptions(classLevel: number, shamanHexes: CharacterOption[], witchHexes: CharacterOption[],
  hasChant: boolean, shaman?: CharacterClass): CharacterOption[];
export function minorHexesConflict(left: CharacterOption | undefined, right: CharacterOption | undefined): boolean;
export function activeShamanHexIds(shaman: CharacterClass | undefined, classLevel: number,
  selectedOptions: Record<string, string>): string[];
export function unswornMinorHexSlots(shaman: CharacterClass | undefined, classLevel: number): Array<{
  level: number; id: string; pendingId: string;
}>;
export function unswornPendingBondId(id: string): string;
export function unswornBondsForPreparation(
  shaman: CharacterClass | undefined, classLevel: number, selectedOptions: Record<string, string>,
): Record<string, string>;
export function unswornMinorHexOptions(
  shaman: CharacterClass | undefined, classLevel: number, selectedOptions: Record<string, string>,
  shamanHexes: CharacterOption[], witchHexes: CharacterOption[], preparing?: boolean,
): CharacterOption[];

export function shamanPassiveHexes(
  shaman: CharacterClass | undefined,
  classLevel: number,
  selectedOptions: Record<string, string>,
  additionalHexId?: string,
): ReturnType<typeof spiritHexPassives>;

export function spiritHexPassives(
  activeHexIds: Array<string | undefined>, classLevel: number,
): {
  cinderDance: boolean; stoneStability: boolean; benefitOfWisdom: boolean;
  healing: boolean; slumber: boolean; tongues: boolean; flight: boolean; cauldron: boolean; fetish: boolean; ward: boolean; featIds: string[];
  draconicResilience: boolean; intimidatingDisplay: boolean;
  charm: boolean; charmMinimumRounds: number; evilEye: boolean; fortune: boolean; fury: boolean; misfortune: boolean; sustainHex?: "Chant" | "Cackle";
};
