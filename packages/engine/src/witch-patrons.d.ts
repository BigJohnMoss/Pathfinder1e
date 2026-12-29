import type { CharacterClass, CharacterOption, CharacterSpell } from "../../types/src/index.js";
export function witchPatronFromChoices(patrons: CharacterOption[], choices: Record<string, string>): CharacterOption | undefined;
export function normalizeWitchPatronChoice(witch: CharacterClass | undefined, choices: Record<string, string>): Record<string, string>;
export function witchPatronSpells(spells:CharacterSpell[],patron:CharacterOption|undefined,witchLevel:number,classId?:string,replacedClassLevels?:number[]):CharacterSpell[];
