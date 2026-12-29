import type { CharacterOption, CharacterSpell } from "../../types/src/index.js";
export function witchPatronFromChoices(patrons: CharacterOption[], choices: Record<string, string>): CharacterOption | undefined;
export function witchPatronSpells(spells:CharacterSpell[],patron:CharacterOption|undefined,witchLevel:number,classId?:string,replacedClassLevels?:number[]):CharacterSpell[];
