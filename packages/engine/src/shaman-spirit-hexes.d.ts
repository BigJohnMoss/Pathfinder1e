import type { CharacterClass, CharacterOption } from "../../types/src/index.js";
export function shamanSpirits(shaman: CharacterClass | undefined, classLevel: number, selectedOptions: Record<string, string>): {
  primary: string | undefined;
  wandering: string | undefined;
};
export function shamanHexMatchesSpirit(
  option: CharacterOption,
  spirits: ReturnType<typeof shamanSpirits>,
  wanderingHex: boolean,
): boolean;
export function normalizeShamanHexChoices(
  shaman: CharacterClass | undefined,
  classLevel: number,
  selectedOptions: Record<string, string>,
  hexes: CharacterOption[],
): Record<string, string>;

export function shamanPassiveHexes(
  shaman: CharacterClass | undefined,
  classLevel: number,
  selectedOptions: Record<string, string>,
): { cinderDance: boolean; stoneStability: boolean; benefitOfWisdom: boolean; featIds: string[] };
