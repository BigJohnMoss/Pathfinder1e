import type { AbilityName } from "../../../packages/types/src/index.js";
import { equipmentItems, type EquipmentItem, type InventoryEntry } from "./equipment-panel";

type IounStone = EquipmentItem & { iounStone: NonNullable<EquipmentItem["iounStone"]> };
export const coreIounStones = equipmentItems.filter((item): item is IounStone => Boolean(item.iounStone));
const stonesById = new Map(coreIounStones.map((stone) => [stone.id, stone]));

export function wornIounStones(inventory: InventoryEntry[]) {
  return inventory.flatMap(({ itemId, equipped, broken, quantity }) => {
    const stone = stonesById.get(itemId);
    return stone && equipped && !broken && quantity > 0 ? [stone] : [];
  });
}

export const crystalIounStonesId = "crystal-tender-animal-ioun-stones";
export const crystalAnimalUnavailableId = "crystal-tender-animal-unconscious-or-slain";
export const invokeLatentFacetsFeatureId = "shaman-crystal-tender-invoke-latent-facets-su-8";
export const iounStonePositions = {
  orbiting: "Orbiting",
  embedded: "Embedded",
  stowed: "Stowed",
  dropped: "Dropped",
} as const;
type IounStonePosition = keyof typeof iounStonePositions;
export type CompanionIounStone = { key: string; itemId: string; position: IounStonePosition };

export function readCompanionIounStones(stored: string | undefined): CompanionIounStone[] {
  if (!stored) return [];
  try {
    const entries: unknown = JSON.parse(stored);
    if (!Array.isArray(entries)) return [];
    const keys = new Set<string>();
    return entries.flatMap((entry) => {
      if (!entry || typeof entry.key !== "string" || keys.has(entry.key) ||
        !stonesById.has(entry.itemId) || !Object.hasOwn(iounStonePositions, entry.position)) return [];
      keys.add(entry.key);
      return [{ key: entry.key, itemId: entry.itemId, position: entry.position }];
    });
  } catch {
    return [];
  }
}

export function companionIounStoneDefinition(itemId: string) {
  return stonesById.get(itemId);
}

export function animalWornIounStones(entries: CompanionIounStone[], animalUnavailable: boolean) {
  return entries.flatMap(({ itemId, position }) => {
    const stone = stonesById.get(itemId);
    return stone && (position === "orbiting" || (position === "embedded" && !animalUnavailable)) ? [stone] : [];
  });
}

export function iounStoneBonuses(stones: IounStone[]) {
  const abilityEnhancements: Partial<Record<AbilityName, number>> = {};
  const featIds = new Set<string>();
  let armorClassInsight = 0;
  let casterLevel = 0;
  let competence = 0;
  const sustenanceDefenses = new Map<string, { kind: "immunity"; value: number; qualifier: string; source: string }>();
  for (const { name, iounStone } of stones) {
    if (iounStone.abilityEnhancement) abilityEnhancements[iounStone.abilityEnhancement] = 2;
    if (iounStone.featId) featIds.add(iounStone.featId);
    armorClassInsight = Math.max(armorClassInsight, iounStone.armorClassInsight ?? 0);
    casterLevel = Math.max(casterLevel, iounStone.casterLevelBonus ?? 0);
    competence = Math.max(competence, iounStone.competenceBonus ?? 0);
    if (iounStone.sustenance) sustenanceDefenses.set(iounStone.sustenance, {
      kind: "immunity", value: 0,
      qualifier: iounStone.sustenance === "air" ? "suffocation and drowning" : "starvation and thirst",
      source: name,
    });
  }
  return { abilityEnhancements, armorClassInsight, casterLevel, competence, featIds: [...featIds], sustenanceDefenses: [...sustenanceDefenses.values()] };
}
