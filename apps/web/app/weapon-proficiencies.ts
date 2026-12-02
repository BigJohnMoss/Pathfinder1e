import classWeaponProficiencies from "../../../packages/data/src/class-weapon-proficiencies.json";
import coreEquipment from "../../../packages/data/src/equipment/core-equipment.json";
import type { CharacterArchetype, CharacterClass } from "../../../packages/types/src/index.js";

const weaponCategories = ["simple", "martial", "exotic"];
const weaponItems = coreEquipment.items.filter((item) => item.category === "weapon");
const classProfiles: Record<string, readonly string[]> = classWeaponProficiencies;

const racialWeaponProficiencies: Record<string, readonly string[]> = {
  "dwarf-weapon-familiarity": ["battleaxe", "warhammer"],
  "elf-weapon-familiarity": ["longbow", "longsword", "rapier", "shortbow"],
  "half-orc-weapon-familiarity": ["greataxe"],
  "halfling-weapon-familiarity": ["sling"],
};

const weaponKey = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");
const weaponIdsByName = new Map(weaponItems.map(({ id, name }) => [weaponKey(name), id]));
const weaponIdsByCategory = new Map(weaponCategories.map((category) => [
  category, weaponItems.filter((item) => item.weaponProficiency === category).map((item) => item.id),
]));
const grantsOutsideCatalogue = new Set([
  "aklys", "blowgun", "bolas", "dart", "firearms", "heavyrepeatingcrossbow", "kama", "katana",
  "lightflail", "lightrepeatingcrossbow", "longspear", "naturalattackswhilewildshaped",
  "nunchaku", "sai", "sap", "scythe", "shuriken", "siangham", "sickle", "trident", "wakizashi",
]);
const weaponProficiencyText = /\bweapons?(?:\s*(?:and|\/)\s*armou?r)?\s+proficienc(?:y|ies)\b|\bproficien(?:t|cy) (?:with|in) [^.]*?\b(?:weapons?|bows?|crossbows?|swords?|firearms?)\b/i;
const proficiencyFeatId = (id: string) => id.replace(/-prpg-core-rulebook$/, "");

function resolveWeaponGrant(grant: string) {
  const category = /^All (simple|martial|exotic) weapons$/i.exec(grant)?.[1].toLowerCase();
  if (category) return weaponIdsByCategory.get(category);

  const key = weaponKey(grant);
  const itemId = weaponIdsByName.get(key);
  if (itemId) return [itemId];
  if (grantsOutsideCatalogue.has(key)) return [];
  return undefined;
}

export function nonproficientWeapons({
  classes, archetypes, classLevels, optionIds, racialTraitIds, featGroups, favoredWeapon, bondedWeapon,
}: {
  classes: CharacterClass[];
  archetypes: CharacterArchetype[];
  classLevels: Record<string, number>;
  optionIds: readonly string[];
  racialTraitIds: readonly string[];
  featGroups: ReadonlyArray<{ ids: readonly string[]; choices?: Record<string, string> }>;
  favoredWeapon?: string;
  bondedWeapon?: string;
}) {
  const proficient = new Set<string>();
  let complete = true;
  const favoredWeaponId = favoredWeapon === "Mace" ? "light-mace"
    : favoredWeapon && weaponIdsByName.get(weaponKey(favoredWeapon));

  for (const { id: classId } of classes) {
    const level = classLevels[classId] ?? 0;
    if (level < 1) continue;

    const profile = classProfiles[classId];
    let classComplete = Boolean(profile);
    let grantsFavoredWeapon = profile?.includes("favored-weapon") ?? false;
    const classWeapons = new Set((profile ?? []).flatMap((grant) =>
      grant === "favored-weapon" ? [] : weaponIdsByCategory.get(grant) ?? [grant]));

    for (const archetype of archetypes.filter(({ classId: owner }) => owner === classId)) {
      const adjustments = (archetype.proficiencyAdjustments ?? []).filter(({ category }) => category === "weapon");
      const choices = (archetype.proficiencyChoices ?? []).filter(({ category }) => category === "weapon");
      const features = archetype.replacements.flatMap(({ features }) => features)
        .filter((feature) => feature.level <= level && !feature.grantedFeatId);
      if (!adjustments.length && !choices.length &&
        [archetype.replacesText, ...features.map(({ name, summary }) => `${name}. ${summary}`)]
          .some((line) => weaponProficiencyText.test(line ?? ""))) {
        classComplete = false;
      }
      for (const { minimumLevel, condition, operation, proficiencies } of adjustments) {
        if (minimumLevel !== undefined && level < minimumLevel) continue;
        if (operation === "replace") {
          classWeapons.clear();
          grantsFavoredWeapon = false;
        }
        if (condition) {
          classComplete = false;
          continue;
        }
        for (const grant of proficiencies) {
          if (grant === "Deity's favored weapon") {
            grantsFavoredWeapon = operation !== "remove";
            continue;
          }
          if (archetype.id === "arcanist-blade-adept" && grant === "Selected bonded weapon (simple or martial)") {
            const itemId = bondedWeapon && weaponIdsByName.get(weaponKey(bondedWeapon));
            if (itemId) classWeapons.add(itemId);
            continue;
          }
          const ids = resolveWeaponGrant(grant);
          if (!ids) {
            classComplete = false;
            continue;
          }
          for (const id of ids) {
            if (operation === "remove") classWeapons.delete(id);
            else classWeapons.add(id);
          }
        }
      }
      if (choices.length && archetype.id !== "bard-dwarven-scholar") classComplete = false;
    }

    if (classId === "oracle" && optionIds.includes("oracle-revelation-skill-at-arms")) {
      for (const id of weaponIdsByCategory.get("martial") ?? []) classWeapons.add(id);
    }
    if (grantsFavoredWeapon) {
      if (favoredWeaponId) classWeapons.add(favoredWeaponId);
      else if (!favoredWeapon && classWeapons.size < weaponItems.length) classComplete = false;
    }
    if (!classComplete) complete = false;
    for (const id of classWeapons) proficient.add(id);
  }

  for (const traitId of racialTraitIds) {
    if (traitId === "half-elf-ancestral-arms") complete = false;
    if (!Object.hasOwn(racialWeaponProficiencies, traitId)) continue;
    for (const id of racialWeaponProficiencies[traitId]) proficient.add(id);
  }
  for (const { ids, choices } of featGroups) {
    for (const id of ids) {
      if (typeof id !== "string") continue;
      const canonical = proficiencyFeatId(id);
      if (canonical === "simple-weapon-proficiency") {
        for (const itemId of weaponIdsByCategory.get("simple") ?? []) proficient.add(itemId);
      }
      if (canonical === "martial-weapon-proficiency") {
        const choice = choices?.[id];
        const itemId = choice && weaponIdsByName.get(weaponKey(choice));
        if (itemId && weaponIdsByCategory.get("martial")?.includes(itemId)) proficient.add(itemId);
      }
    }
  }

  return new Set(complete ? weaponItems.filter(({ id }) => !proficient.has(id)).map(({ id }) => id) : []);
}
