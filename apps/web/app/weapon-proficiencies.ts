import classWeaponProficiencies from "../../../packages/data/src/class-weapon-proficiencies.json";
import coreEquipment from "../../../packages/data/src/equipment/core-equipment.json";
import { featChoiceKeyAtSlot, weaponProficiencyFeatCategory } from "../../../packages/engine/src/index.js";
import { pastPathfinderFocusId } from "../../../packages/engine/src/shaman-spirit-magic.js";
import type { CharacterArchetype, CharacterClass, CharacterOptionGroup } from "../../../packages/types/src/index.js";

const weaponCategories = ["simple", "martial", "exotic"];
const weaponItems = coreEquipment.items.filter((item) => item.category === "weapon");
const classProfiles: Record<string, readonly string[]> = classWeaponProficiencies;

const racialWeaponProficiencies: Record<string, readonly string[]> = {
  "dwarf-weapon-familiarity": ["battleaxe", "warhammer"],
  "elf-weapon-familiarity": ["longbow", "longsword", "rapier", "shortbow"],
  "half-orc-weapon-familiarity": ["greataxe", "falchion"],
  "orc-weapon-familiarity": ["greataxe", "falchion"],
  "halfling-weapon-familiarity": ["sling"],
  "drow-weapon-familiarity": ["rapier", "shortsword"],
  "tengu-swordtrained": ["dagger", "shortsword", "rapier", "scimitar", "longsword", "greatsword"],
};

const weaponKey = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");
const weaponIdsByName = new Map(weaponItems.map(({ id, name }) => [weaponKey(name), id]));
export const catalogueWeaponId = (name?: string) => name ? weaponIdsByName.get(weaponKey(name)) : undefined;
const weaponIdsByCategory = new Map(weaponCategories.map((category) => [
  category, weaponItems.filter((item) => item.weaponProficiency === category).map((item) => item.id),
]));
const grantsOutsideCatalogue = new Set([
  "aklys", "bladedscarf", "blowgun", "bolas", "butterflysword", "dart", "fightingfan", "firearms",
  "handcrossbow", "heavyrepeatingcrossbow", "ironbrush", "kama", "katana", "klar", "kukri",
  "lightflail", "lightrepeatingcrossbow", "longspear", "naturalattackswhilewildshaped", "nunchaku",
  "onehandedfirearms", "sai", "sap", "scythe", "selectedfirearm", "shieldsasweapons",
  "shuriken", "siangham", "sickle", "starknife", "swordcane", "throwingaxe", "trident", "wakizashi", "whip",
]);
const monkWeaponGroup = new Set([
  "bostaff", "brassknuckles", "butterflysword", "cestus", "danbong", "doublechainedkama",
  "doublechickensaber", "emeipiercer", "fightingfan", "jutte", "kama", "kusarigama",
  "kyoketsushoge", "lungshuantamo", "monksspade", "nineringbroadsword", "ninesectionwhip",
  "nunchaku", "quarterstaff", "ropedart", "sai", "sansetsukon", "sevenbranchedsword", "shanggou",
  "shuriken", "siangham", "tigerfork", "tonfa", "tripointdoubleedgedsword",
  "unarmedstrike", "urumi", "wushudart",
]);
const weaponProficiencyText = /\bweapons?(?:\s*(?:and|\/)\s*armou?r)?\s+proficienc(?:y|ies)\b|\bproficien(?:t|cy) (?:with|in) [^.]*?\b(?:weapons?|bows?|crossbows?|swords?|firearms?)\b/i;
const proficiencyFeatId = (id: string) => id.replace(/-prpg-core-rulebook$/, "");

function resolveWeaponGrant(grant: string) {
  const group = /^(?:all )?(?:(light|one-handed|two-handed) )?(simple|martial|exotic)( thrown)? weapons$/.exec(grant.toLowerCase());
  if (group) {
    const [, handling, category, thrown] = group;
    return weaponItems.filter((item) => item.weaponProficiency === category
      && (!handling || item.weaponHandling === handling)
      && (!thrown || item.weaponThrown)).map(({ id }) => id);
  }
  if (grant === "One monk weapon") return [];
  if (grant === "Weapons from the monk weapon group") {
    return weaponItems.filter(({ name }) => monkWeaponGroup.has(weaponKey(name))).map(({ id }) => id);
  }

  const key = grant === "Bladed scarves" ? "bladedscarf" : weaponKey(grant);
  const itemId = weaponIdsByName.get(key);
  if (itemId) return [itemId];
  if (grantsOutsideCatalogue.has(key)) return [];
  return undefined;
}

type RacialWeaponCategory = "martial" | "exotic";

export function weaponOptionsForCategories(categories: readonly RacialWeaponCategory[]) {
  return weaponItems.filter(({ weaponProficiency }) => categories.some((category) => category === weaponProficiency))
    .sort((left, right) => left.name.localeCompare(right.name));
}

export function racialWeaponGrant(categories: readonly RacialWeaponCategory[], value?: string, name?: string) {
  const options = weaponOptionsForCategories(categories);
  const known = options.find(({ id }) => id === value);
  if (known) return { featId: known.weaponProficiency + "-weapon-proficiency", weaponId: known.id };

  const category = categories.find((entry) => value === "other-" + entry);
  if (!category || !name?.trim()) return undefined;
  const weaponId = catalogueWeaponId(name);
  if (weaponId && !options.some((item) => item.id === weaponId && item.weaponProficiency === category)) return undefined;
  return { featId: category + "-weapon-proficiency", weaponId };
}

export function selectedWeaponProficiencies(
  archetypes: CharacterArchetype[],
  features: CharacterClass["features"],
  optionGroups: CharacterOptionGroup[],
  selectedOptions: Record<string, string>,
) {
  const values: Record<string, string> = {};
  for (const archetype of archetypes) {
    for (const { featureId, choiceKey, weaponOptionGroupId } of archetype.proficiencyChoices ?? []) {
      if (!weaponOptionGroupId) continue;

      const key = `${featureId}-${choiceKey}`;
      values[key] = "";
      if (!features.some((feature) => feature.id === featureId && feature.optionGroupId === weaponOptionGroupId)) continue;

      const group = optionGroups.find(({ id }) => id === weaponOptionGroupId);
      const option = group?.options.find(({ id }) => id === selectedOptions[featureId]);
      if (option?.proficiencyWeaponId) {
        values[key] = weaponItems.find(({ id }) => id === option.proficiencyWeaponId)?.name ?? "";
      } else if (option?.choice?.key === choiceKey && option.choice.allowCustom) {
        const name = selectedOptions[key]?.trim();
        if (!name) continue;
        const matchingWeapon = weaponIdsByName.get(weaponKey(name));
        if (!matchingWeapon || group?.options.some((entry) => entry.proficiencyWeaponId === matchingWeapon)) {
          values[key] = name;
        }
      }
    }
  }
  return values;
}

export function weaponProficiencyStatus({
  classes, archetypes, classLevels, optionIds, racialTraitIds, racialWeaponIds, additionalWeaponIds, featGroups, favoredWeapons, bondedWeapon, weaponChoices,
}: {
  classes: CharacterClass[];
  archetypes: CharacterArchetype[];
  classLevels: Record<string, number>;
  optionIds: readonly string[];
  racialTraitIds: readonly string[];
  racialWeaponIds?: readonly string[];
  additionalWeaponIds?: readonly string[];
  featGroups: ReadonlyArray<{ ids: readonly string[]; choices?: Record<string, string> }>;
  favoredWeapons?: Readonly<Record<string, string | null>>;
  bondedWeapon?: string;
  weaponChoices?: Readonly<Record<string, string>>;
}) {
  const proficient = new Set([...(racialWeaponIds ?? []), ...(additionalWeaponIds ?? [])]);
  const bludgeoningOnly = new Set<string>();
  const orcWeaponFamiliarity = racialTraitIds.some((id) => id === "orc-weapon-familiarity" || id === "half-orc-weapon-familiarity");
  let complete = true;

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
        .filter((feature) => feature.level <= level && !feature.grantedFeatId && feature.id !== pastPathfinderFocusId);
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
        if (archetype.id === "monk-softstrike-monk" && operation === "add" &&
          condition === "for a multiple-damage-type monk weapon, only when dealing bludgeoning damage") {
          for (const item of weaponItems) {
            if (!item.monkWeapon || !item.weaponDamageTypes?.includes("bludgeoning")) continue;
            if (item.weaponDamageTypes.length === 1) classWeapons.add(item.id);
            else bludgeoningOnly.add(item.id);
          }
          continue;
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
      for (const { condition, operation, featureId, choiceKey, weaponOptionGroupId } of choices) {
        if (operation === "add" && weaponOptionGroupId) {
          const selected = weaponChoices?.[`${featureId}-${choiceKey}`];
          const itemId = catalogueWeaponId(selected);
          if (itemId) classWeapons.add(itemId);
          continue;
        }
        if (operation === "add" && condition === "weapon name must contain 'dwarven'"
          && !weaponItems.some(({ name }) => name.toLowerCase().includes("dwarven"))) continue;
        if (operation === "add" && condition === "must have the monk special weapon quality"
          && weaponItems.every(({ id, name }) => !monkWeaponGroup.has(weaponKey(name)) || classWeapons.has(id))) continue;
        if (operation === "add" && condition?.startsWith("must be an exotic ")
          && !weaponIdsByCategory.get("exotic")?.length) continue;
        classComplete = false;
      }
    }

    if (classId === "oracle" && optionIds.includes("oracle-revelation-skill-at-arms")) {
      for (const id of weaponIdsByCategory.get("martial") ?? []) classWeapons.add(id);
    }
    if (grantsFavoredWeapon) {
      const favoredWeapon = favoredWeapons?.[classId];
      const favoredWeaponId = favoredWeapon === "Mace" ? "light-mace" : catalogueWeaponId(favoredWeapon ?? undefined);
      if (favoredWeaponId) classWeapons.add(favoredWeaponId);
      else if (favoredWeapon === undefined && classWeapons.size < weaponItems.length) classComplete = false;
    }
    if (orcWeaponFamiliarity && weaponIdsByCategory.get("martial")?.every((id) => classWeapons.has(id))) {
      for (const { id, name } of weaponItems) {
        if (/\borc\b/i.test(name)) classWeapons.add(id);
      }
    }
    if (!classComplete) complete = false;
    for (const id of classWeapons) proficient.add(id);
  }

  for (const traitId of racialTraitIds) {
    if (!Object.hasOwn(racialWeaponProficiencies, traitId)) continue;
    for (const id of racialWeaponProficiencies[traitId]) proficient.add(id);
  }
  for (const { ids, choices } of featGroups) {
    for (const [index, id] of ids.entries()) {
      if (typeof id !== "string") continue;
      const canonical = proficiencyFeatId(id);
      if (canonical === "simple-weapon-proficiency") {
        for (const itemId of weaponIdsByCategory.get("simple") ?? []) proficient.add(itemId);
      }
      const category = weaponProficiencyFeatCategory(id);
      const key = category && featChoiceKeyAtSlot(ids, index);
      const itemId = key ? catalogueWeaponId(choices?.[key]) : undefined;
      if (category && itemId && weaponIdsByCategory.get(category)?.includes(itemId)) proficient.add(itemId);
    }
  }

  for (const { id, compositeBow } of weaponItems) {
    if (!compositeBow) continue;
    if (proficient.has(compositeBow.baseWeaponId)) proficient.add(id);
    if (proficient.has(id)) proficient.add(compositeBow.baseWeaponId);
  }
  return {
    nonproficientWeaponIds: new Set(complete ? weaponItems.filter(({ id }) => !proficient.has(id) && !bludgeoningOnly.has(id)).map(({ id }) => id) : []),
    bludgeoningOnlyWeaponIds: new Set(complete ? [...bludgeoningOnly].filter((id) => !proficient.has(id)) : []),
  };
}
