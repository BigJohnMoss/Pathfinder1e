import type { CharacterArchetype, CharacterClass } from "../../../packages/types/src/index.js";
import classProficiencies from "../../../packages/data/src/class-armor-proficiencies.json";

const armorCategories = ["light", "medium", "heavy"] as const;
const armorItems = ["leather-armor", "hide-armor"] as const;
const armorTypes = [...armorCategories, ...armorItems] as const;
const ordinaryShields = ["buckler", "light-shield", "heavy-shield"] as const;
const shieldTypes = [...ordinaryShields, "tower-shield"] as const;
export type ArmorProficiency = typeof armorTypes[number] | typeof shieldTypes[number];

const classProfiles: Record<string, readonly ArmorProficiency[]> = classProficiencies as Record<string, ArmorProficiency[]>;
const adjustmentTypes: Record<string, readonly ArmorProficiency[]> = {
  "All armor": armorCategories,
  "Light armor": ["light"],
  "Medium armor": ["medium"],
  "Heavy armor": ["heavy"],
  "Leather armor": ["leather-armor"],
  "Hide armor": ["hide-armor"],
  "All shields": ordinaryShields,
  Bucklers: ["buckler"],
  "Light shields": ["light-shield"],
  "Heavy shields": ["heavy-shield"],
  "Tower shields": ["tower-shield"],
};

export function armorItemProficiency(itemId: string) {
  return armorItems.find((type) => type === itemId);
}

const featProficiencies: Record<string, readonly ArmorProficiency[]> = {
  "armor-proficiency-light": ["light"],
  "armor-proficiency-medium": ["medium"],
  "armor-proficiency-heavy": ["heavy"],
  "shield-proficiency": ordinaryShields,
  "tower-shield-proficiency": ["tower-shield"],
};

const featureProficiencies: Record<string, ArmorProficiency> = {
  "magus-medium-armour-7": "medium",
  "magus-heavy-armour-13": "heavy",
  "bard-chelish-diva-costume-proficiency-ex-5": "medium",
};

const armorProficiencyText = /\b(?:armou?r|shield)\s+proficienc(?:y|ies)\b|\bproficien(?:t|cy) (?:with|in) [^.]*?\b(?:armou?r|shields?)\b/i;

export function characterArmorProficiencies(
  classes: CharacterClass[],
  archetypes: CharacterArchetype[],
  features: CharacterClass["features"],
  classLevels: Record<string, number>,
  optionIds: string[],
) {
  let complete = true;
  const proficient = new Set<ArmorProficiency>();

  for (const characterClass of classes) {
    const base = classProfiles[characterClass.id];
    let classComplete = Boolean(base);
    const classArmor = new Set<ArmorProficiency>(base);
    for (const archetype of archetypes.filter(({ classId }) => classId === characterClass.id)) {
      const adjustments = (archetype.proficiencyAdjustments ?? []).filter(({ category }) => category !== "weapon");
      const text = [archetype.replacesText, ...archetype.replacements.flatMap(({ features = [] }) =>
        features.filter(({ id, grantedFeatId }) => !featureProficiencies[id] && !featProficiencies[grantedFeatId ?? ""])
          .map(({ name, summary }) => `${name}. ${summary}`))];
      if ((!archetype.proficiencyAdjustments?.length && text.some((line) => armorProficiencyText.test(line ?? ""))) ||
        archetype.proficiencyChoices?.some(({ category }) => category !== "weapon")) {
        classComplete = false;
      }
      for (const adjustment of adjustments) {
        if (adjustment.minimumLevel !== undefined && (classLevels[characterClass.id] ?? 0) < adjustment.minimumLevel) continue;
        if (adjustment.condition || adjustment.proficiencies.some((name) => !adjustmentTypes[name])) {
          classComplete = false;
          continue;
        }
        const categoryTypes = adjustment.category === "armor" ? armorTypes : shieldTypes;
        if (adjustment.operation === "replace") {
          for (const type of categoryTypes) classArmor.delete(type);
        }
        for (const name of adjustment.proficiencies) {
          if (adjustment.operation === "remove") {
            const removedTypes = name === "All armor" || name === "All shields" ? categoryTypes : adjustmentTypes[name];
            for (const type of removedTypes) classArmor.delete(type);
          } else {
            for (const type of adjustmentTypes[name]) classArmor.add(type);
          }
        }
      }
    }
    if (classComplete) {
      for (const type of classArmor) proficient.add(type);
    } else {
      complete = false;
    }
  }

  for (const { id } of features) {
    const type = featureProficiencies[id];
    if (type) proficient.add(type);
    if (id === "bard-chelish-diva-costume-proficiency-ex-5" && classLevels.bard >= 11)
      proficient.add("heavy");
  }
  if (optionIds.includes("oracle-revelation-skill-at-arms")) proficient.add("heavy");
  return { proficient, complete };
}

export function armorProficienciesWithFeats(
  classProficiencies: ReadonlySet<ArmorProficiency>,
  featIds: string[],
) {
  const proficient = new Set(classProficiencies);
  for (const id of featIds) {
    if (typeof id !== "string") continue;
    const canonicalId = id.replace(/-prpg-core-rulebook$/, "");
    if (!Object.hasOwn(featProficiencies, canonicalId)) continue;
    for (const type of featProficiencies[canonicalId]) proficient.add(type);
  }
  return proficient;
}

export function armorProficiencyFeatIds(proficiencies: ReadonlySet<ArmorProficiency>) {
  return Object.entries(featProficiencies).flatMap(([id, types]) =>
    types.every((type) => proficiencies.has(type)) ? [id, `${id}-prpg-core-rulebook`] : []);
}
