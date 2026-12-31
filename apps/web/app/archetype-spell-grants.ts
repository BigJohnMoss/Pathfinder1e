import { archetypeSpellModifiers } from "../../../packages/engine/src/index.js";
import type { ArchetypeSpellGrant, CharacterClass, CharacterSpell } from "../../../packages/types/src/index.js";

export function spellCatalogueModifiers(spells: CharacterSpell[], entry: CharacterClass, level: number, optionIds: string[], curiosity?: {
  bonus: number;
  patronSpells: CharacterSpell[];
}) {
  const bonus = entry.id === "witch" ? curiosity?.bonus ?? 0 : 0;
  const patronIds = new Set(bonus ? curiosity?.patronSpells.map(({ id }) => id) : []);
  return Object.fromEntries(spells.map((spell) => {
    const modifiers = archetypeSpellModifiers(entry, level, spell, optionIds);
    return [spell.id, patronIds.has(spell.baseSpellId ?? spell.id)
      ? { ...modifiers, saveDc: modifiers.saveDc + bonus, sources: [...modifiers.sources, "Curiosity"] }
      : modifiers];
  }));
}

export function spellsFromArchetypeGrants<T extends Pick<CharacterSpell, "id" | "levelByClass">>(
  catalogue: T[],
  grants: ArchetypeSpellGrant[] | undefined,
  classId: string,
  classLevel: number,
  maximumSpellLevel: number,
  mode: ArchetypeSpellGrant["mode"],
  activeEffectNames: string[] = [],
  selectedOptionIds: string[] = [],
) {
  return (grants ?? []).flatMap((grant) => {
    if (grant.requiredActiveEffectName && !activeEffectNames.includes(grant.requiredActiveEffectName)) return [];
    if (grant.requiredOptionId && !selectedOptionIds.includes(grant.requiredOptionId)) return [];
    const spell = catalogue.find((candidate) => candidate.id === grant.spellId);
    return spell && grant.mode === mode && grant.minimumClassLevel <= classLevel && grant.spellLevel <= maximumSpellLevel
      ? [{ ...spell, levelByClass: { ...spell.levelByClass, [classId]: grant.spellLevel } }]
      : [];
  });
}
