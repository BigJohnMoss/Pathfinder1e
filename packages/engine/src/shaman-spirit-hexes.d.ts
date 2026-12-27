import type { CharacterClass, CharacterOption } from "../../types/src/index.js";
export const visionaryWanderingSpiritId: string;
export const reciprocalResonanceFeatureId: string;
export const wanderingRitualFeatureId: string;
export const unswornWanderingSpiritId: string;
export const unswornSecondSpiritId: string;
export const unswornAnimalBonusId: string;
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
export const normalizeShamanChoices: typeof normalizeShamanHexChoices;

export function shamanPassiveHexes(
  shaman: CharacterClass | undefined,
  classLevel: number,
  selectedOptions: Record<string, string>,
  additionalHexId?: string,
): ReturnType<typeof spiritHexPassives>;

export function spiritHexPassives(
  activeHexIds: Array<string | undefined>, classLevel: number,
): { cinderDance: boolean; stoneStability: boolean; benefitOfWisdom: boolean; featIds: string[] };
