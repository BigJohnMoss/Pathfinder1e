import coreEquipment from "../../../packages/data/src/equipment/core-equipment.json";
import type { CharacterClass } from "../../../packages/types/src/index.js";

// Catalogue entries in the Core Rulebook and Ultimate Combat fighter weapon groups.
const groupWeapons = new Map<string, readonly string[]>(Object.entries({
  "weapon-group-axes": ["battleaxe", "greataxe", "handaxe"],
  "weapon-group-heavy-blades": ["greatsword", "longsword", "scimitar"],
  "weapon-group-light-blades": ["dagger", "rapier", "shortsword"],
  "weapon-group-bows": ["longbow", "shortbow"],
  "weapon-group-close": ["unarmed-strike"],
  "weapon-group-crossbows": ["heavy-crossbow", "light-crossbow"],
  "weapon-group-double": ["quarterstaff"],
  "weapon-group-hammers": ["club", "greatclub", "heavy-mace", "light-mace", "warhammer"],
  "weapon-group-monk": ["quarterstaff", "unarmed-strike"],
  "weapon-group-natural": ["unarmed-strike"],
  "weapon-group-polearms": ["glaive"],
  "weapon-group-spears": ["javelin", "shortspear", "spear"],
  "weapon-group-thrown": ["club", "dagger", "javelin", "shortspear", "sling", "spear"],
}));

const fixedTrainingGroups: Readonly<Record<string, readonly string[]>> = {
  "archer-expert": ["weapon-group-bows"],
  "crossbowman-expert": ["weapon-group-crossbows"],
  "polearm-training": ["weapon-group-spears", "weapon-group-polearms"],
};

const weapons = coreEquipment.items.filter(({ category }) => category === "weapon");
const weaponNames = new Map(weapons.map(({ id, name }) => [id, name.toLowerCase()]));
const twoHandedMeleeWeapons = new Set(weapons
  .filter((weapon) => weapon.weaponHandling === "two-handed" && !weapon.ranged)
  .map(({ id }) => id));
weaponNames.set("unarmed-strike", "unarmed strike");

type WeaponBonuses = Record<string, { attack: number; damage: number }>;

export function fighterWeaponTraining(
  features: CharacterClass["features"],
  fighterLevel: number,
  selectedOptions: Record<string, string>,
  twoHandedOnly: boolean,
): Map<string, { attack: number; defense: number }> {
  const trainingBonuses = new Map<string, { attack: number; defense: number }>();
  if (fighterLevel < 5) return trainingBonuses;

  const trainingStages = features.filter(({ optionGroupId }) => optionGroupId === "fighter-weapon-groups")
    .sort((left, right) => left.level - right.level);
  const trainingRanks = new Map(trainingStages.map(({ id }, index) => [id, trainingStages.length - index]));
  for (const feature of features) {
    const rank = trainingRanks.get(feature.id);
    const groups = rank
      ? [selectedOptions[feature.id]]
      : fixedTrainingGroups[feature.progressionKey ?? ""] ?? [];
    const amount = rank ?? Number(feature.scaling);
    if (!(amount > 0)) continue;
    for (const group of groups) {
      for (const weapon of groupWeapons.get(group) ?? []) {
        if (rank && twoHandedOnly && !twoHandedMeleeWeapons.has(weapon)) continue;
        // A weapon can belong to several groups. Only its highest training bonus applies.
        const current = trainingBonuses.get(weapon);
        trainingBonuses.set(weapon, {
          attack: Math.max(current?.attack ?? 0, amount),
          defense: Math.max(current?.defense ?? 0, rank ?? 0),
        });
      }
    }
  }
  return trainingBonuses;
}

export function withFighterWeaponTraining(
  weaponBonuses: WeaponBonuses,
  trainingBonuses: ReadonlyMap<string, { attack: number }>,
): WeaponBonuses {
  if (!trainingBonuses.size) return weaponBonuses;
  const combined = { ...weaponBonuses };
  for (const [weapon, { attack: amount }] of trainingBonuses) {
    const existing = weaponBonuses[weapon] ?? weaponBonuses[weaponNames.get(weapon) ?? ""] ?? { attack: 0, damage: 0 };
    combined[weapon] = { attack: existing.attack + amount, damage: existing.damage + amount };
  }
  return combined;
}
