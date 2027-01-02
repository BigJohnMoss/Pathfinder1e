import { combatSizeModifier, encumbrance, parseCriticalThreatRange } from "../../../packages/engine/src/index.js";
import { oversizedWeaponWeightMultiplier, titanWeaponDamage, titanWeaponGrip } from "../../../packages/engine/src/titan-mauler.js";
import coreEquipment from "../../../packages/data/src/equipment/core-equipment.json";
import { useMemo, useState } from "react";
import type { AbilityName, ArcaneSpellFailureRules, CharacterDraftV1 } from "../../../packages/types/src/index.js";
import { armorItemProficiency, type ArmorProficiency } from "./armor-proficiencies";

export type InventoryEntry = CharacterDraftV1["inventory"][number];
export type CoinPurse = { cp: number; sp: number; gp: number; pp: number };
export type EquipmentItem = {
  id: string;
  name: string;
  category: "armor" | "shield" | "weapon" | "gear" | "magic";
  costGp: number;
  weight: number;
  armorBonus?: number;
  armorCategory?: "light" | "medium" | "heavy";
  maximumDexterityBonus?: number;
  armorCheckPenalty?: number;
  arcaneSpellFailure?: number;
  weaponProficiency?: "simple" | "martial" | "exotic";
  weaponHandling?: "light" | "one-handed" | "two-handed" | "ranged";
  requiresTwoHands?: boolean;
  oneHandedFiringPenalty?: number;
  weaponThrown?: boolean;
  monkWeapon?: boolean;
  weaponDamageTypes?: ("bludgeoning" | "piercing" | "slashing")[];
  nonlethal?: boolean;
  damage?: string;
  smallDamage?: string;
  rangedStrengthDamage?: "full" | "penalty-only";
  compositeBow?: { baseWeaponId: string; costPerRating: number };
  critical?: string;
  range?: number;
  ranged?: boolean;
  wooden?: boolean;
  meleeReach?: number;
  magicBonus?: { armorClass?: { deflection?: number; natural?: number }; saves?: number };
  iounStone?: {
    effect: string;
    abilityEnhancement?: AbilityName;
    armorClassInsight?: number;
    featId?: string;
    casterLevelBonus?: number;
    competenceBonus?: number;
    sustenance?: "food-and-water" | "air";
    absorption?: { capacity: number; maximumSpellLevel: number };
    associatedSkill?: true;
    regenerationRounds?: number;
    spellStorageCapacity?: 3;
  };
};
export type EquipmentAttack = {
  id: string;
  name: string;
  attack: number;
  insightAttackBonus?: number;
  damage: string;
  damageBonus: number;
  critical: string;
  criticalMinimumBeforeExpansion?: number;
  ghostTouch?: boolean;
  range?: number;
  meleeReach?: number;
  naturalReach?: number;
  naturalRider?: "grab" | "trip";
  rake?: boolean;
  wooden?: boolean;
  broken?: boolean;
  enhancementBonus?: number;
  impact?: boolean;
  requiresTwoHands?: boolean;
  weaponSizeDelta?: number;
  jotungrip?: boolean;
  gripPenalty?: number;
  oneHandedFiringPenalty?: number;
  nonproficiencyPenalty?: number;
  criticalConfirmationBonus?: number;
  naturalAttack?: boolean;
  reckoning?: boolean;
  automaticallyConfirmsCriticals?: boolean;
  maneuverModifier?: number;
  cannotBeDisarmed?: boolean;
  nonlethal?: boolean;
  selectableDamageTypes?: EquipmentItem["weaponDamageTypes"];
  physicalDamageType?: string;
  proficientOnlyWithBludgeoning?: boolean;
};

export type FinesseModifiers = { attack: number; maneuver: number };
type RatedWeaponTraining = { exceptionalPull: boolean; archetypeBonus: number };

export const equipmentItems = coreEquipment.items as EquipmentItem[];
const manufacturedMeleeWeaponIds = new Set(equipmentItems
  .filter((item) => item.category === "weapon" && item.damage && !item.ranged)
  .map(({ id }) => id));
export const ancestralWeaponAttackPrefix = "ancestral-";
export const isManufacturedMeleeWeapon = (id: string) => manufacturedMeleeWeaponIds.has(
  id.startsWith(ancestralWeaponAttackPrefix) ? id.slice(ancestralWeaponAttackPrefix.length) : id,
);

const finesseWeaponIds = new Set(["rapier", "whip", "spiked-chain", "elven-curve-blade"]);

export function masteredWeaponAttack(attack: EquipmentAttack): EquipmentAttack {
  const { minimum, multiplier } = parseCriticalThreatRange(attack.critical);
  const increased = `×${multiplier + 1}`;
  return {
    ...attack,
    critical: attack.broken ? attack.critical : minimum === 20 ? increased : `${minimum}–20/${increased}`,
    automaticallyConfirmsCriticals: true,
    cannotBeDisarmed: true,
  };
}

export const equipmentMarketPrice = (entry: InventoryEntry, size = "medium") => {
  const item = equipmentItems.find((candidate) => candidate.id === entry.itemId);
  if (!item) return 0;
  const enhancement = Math.max(0, Math.min(5, entry.enhancementBonus ?? 0));
  const magicPrice = item.category === "weapon"
    ? enhancement ** 2 * 2000 + (enhancement > 0 ? 300 : 0)
    : ["armor", "shield"].includes(item.category)
      ? enhancement ** 2 * 1000 + (enhancement > 0 ? 150 : 0)
      : 0;
  const strengthRatingPrice = (item.compositeBow?.costPerRating ?? 0) * (entry.strengthRating ?? 0);
  const sizeMultiplier = item.category === "weapon" ? Math.max(1, oversizedWeaponWeightMultiplier(size, entry.weaponSizeDelta ?? 0)) : 1;
  return ((item.costGp + strengthRatingPrice) * sizeMultiplier + magicPrice) * (entry.broken ? 0.75 : 1);
};

const entryArmorBonus = (item: EquipmentItem, entry: InventoryEntry) =>
  Math.floor(((item.armorBonus ?? 0) + (entry.enhancementBonus ?? 0)) / (entry.broken ? 2 : 1));

export const equipmentCombatBonuses = (inventory: InventoryEntry[], shieldArmorClass = 0, externalArmorBonus = 0, incorporealDeflection?: number, naturalEnhancement = 0) => {
  let armor = externalArmorBonus;
  let deflection = incorporealDeflection ?? 0;
  let natural = incorporealDeflection === undefined ? naturalEnhancement : 0;
  let resistance = 0;
  for (const entry of inventory.filter((candidate) => candidate.equipped)) {
    const item = equipmentItems.find((candidate) => candidate.id === entry.itemId);
    if (!item) continue;
    if (item.category === "armor") {
      armor = Math.max(armor, entryArmorBonus(item, entry));
    }
    deflection = Math.max(deflection, item.magicBonus?.armorClass?.deflection ?? 0);
    if (incorporealDeflection === undefined) natural = Math.max(natural, item.magicBonus?.armorClass?.natural ?? 0);
    resistance = Math.max(resistance, item.magicBonus?.saves ?? 0);
  }
  const armorClassBonus = armor + equippedShieldBonus(inventory, undefined, shieldArmorClass) + deflection + natural;
  return {
    armorClass: { normal: armorClassBonus, touch: deflection, flatFooted: armorClassBonus },
    combatManeuverDefense: deflection,
    saves: { fortitude: resistance, reflex: resistance, will: resistance }
  };
};

export const equipmentArmorBonus = (inventory: InventoryEntry[]) => equipmentCombatBonuses(inventory).armorClass.normal;

export function equipmentArmorLimits(
  inventory: InventoryEntry[],
  load: ReturnType<typeof encumbrance>["load"],
  { armorTraining = 0, proficiencies, hasTowerShieldSpecialistFeat = false }: {
    armorTraining?: number;
    proficiencies?: ReadonlySet<ArmorProficiency>;
    hasTowerShieldSpecialistFeat?: boolean;
  } = {},
) {
  let maximumDexterityBonus = load === "overloaded" ? 0 : load === "heavy" ? 1 : load === "medium" ? 3 : undefined;
  let armorPenalty = 0;
  let nonproficiencyAttackPenalty = 0;
  let finesseShieldPenalty = 0;
  for (const entry of inventory) {
    if (!entry.equipped) continue;
    const item = equipmentItems.find((candidate) => candidate.id === entry.itemId);
    if (!item || (item.category !== "armor" && item.category !== "shield")) continue;
    const masterworkReduction = (entry.enhancementBonus ?? 0) > 0 ? 1 : 0;
    const hasTowerShieldFeatReduction = item.id === "tower-shield" && hasTowerShieldSpecialistFeat;
    const trainingBonus = item.category === "armor" || hasTowerShieldFeatReduction ? armorTraining : 0;
    const featReduction = hasTowerShieldFeatReduction ? 3 : 0;
    const checkPenalty = Math.min(0, (item.armorCheckPenalty ?? 0) + masterworkReduction + trainingBonus + featReduction);
    armorPenalty += entry.broken && item.category === "armor" ? checkPenalty * 2 : checkPenalty;
    const proficiency = item.category === "armor" ? item.armorCategory
      : item.id === "buckler" || item.id === "tower-shield" ? item.id
      : item.id.startsWith("light-") ? "light-shield" : "heavy-shield";
    const specificArmor = armorItemProficiency(item.id);
    const nonproficient = proficiency && proficiencies && !proficiencies.has(proficiency)
      && (!specificArmor || !proficiencies.has(specificArmor));
    if (nonproficient) nonproficiencyAttackPenalty += checkPenalty;
    else if (item.category === "shield") finesseShieldPenalty += checkPenalty;
    if (item.maximumDexterityBonus !== undefined)
      maximumDexterityBonus = Math.min(maximumDexterityBonus ?? Infinity, item.maximumDexterityBonus + trainingBonus);
  }
  const loadPenalty = load === "heavy" ? -6 : load === "medium" ? -3 : 0;
  return { maximumDexterityBonus, armorCheckPenalty: Math.min(armorPenalty, loadPenalty), nonproficiencyAttackPenalty, finesseShieldPenalty };
}

export const equippedArmorCategory = (inventory: InventoryEntry[]): "none" | "light" | "medium" | "heavy" => {
  const order = { none: 0, light: 1, medium: 2, heavy: 3 } as const;
  return inventory
    .filter((entry) => entry.equipped)
    .map((entry) => equipmentItems.find((item) => item.id === entry.itemId)?.armorCategory ?? "none")
    .reduce<"none" | "light" | "medium" | "heavy">((heaviest, category) => order[category] > order[heaviest] ? category : heaviest, "none");
};

export const equippedShieldBonus = (inventory: InventoryEntry[], shieldId?: string, additionalBonus = 0) => inventory
  .filter((entry) => entry.equipped && (!shieldId || entry.itemId === shieldId))
  .reduce((best, entry) => {
    const item = equipmentItems.find((candidate) => candidate.id === entry.itemId);
    return item?.category === "shield"
      ? Math.max(best, entryArmorBonus(item, entry) + additionalBonus)
      : best;
  }, 0);

export const equippedArcaneSpellFailureChance = (
  inventory: InventoryEntry[],
  rules: ArcaneSpellFailureRules | undefined,
  classLevel: number,
) => {
  if (rules?.applies === false) return 0;
  const ignoredArmor = new Set((rules?.ignoredArmorCategories ?? [])
    .filter(({ minimumLevel }) => classLevel >= minimumLevel)
    .map(({ category }) => category));
  const ignoresShields = Boolean(rules?.ignoreShieldsAtLevel && classLevel >= rules.ignoreShieldsAtLevel);
  return Math.min(100, inventory.reduce((chance, entry) => {
    if (!entry.equipped) return chance;
    const item = equipmentItems.find((candidate) => candidate.id === entry.itemId);
    if (!item?.arcaneSpellFailure) return chance;
    if (item.category === "armor" && item.armorCategory && ignoredArmor.has(item.armorCategory)) return chance;
    if (item.category === "shield" && ignoresShields) return chance;
    return chance + item.arcaneSpellFailure;
  }, 0));
};

function equipmentEntryWeight(item: EquipmentItem, entry: InventoryEntry, wornArmorWeightMultiplier: number, size: string) {
  const sizeMultiplier = item.category === "weapon" ? oversizedWeaponWeightMultiplier(size, entry.weaponSizeDelta ?? 0) : 1;
  const normalWeight = item.weight * entry.quantity * sizeMultiplier;
  return entry.equipped && item.category === "armor"
    ? normalWeight - item.weight * (1 - wornArmorWeightMultiplier)
    : normalWeight;
}

export const equipmentEncumbrance = (strength: number, inventory: InventoryEntry[], size = "medium", wornArmorWeightMultiplier = 1) => encumbrance(strength, inventory.flatMap((entry) => {
  const item = equipmentItems.find((candidate) => candidate.id === entry.itemId);
  return item ? [{ weight: equipmentEntryWeight(item, entry, wornArmorWeightMultiplier, size), quantity: 1 }] : [];
}), size);

const signed = (value: number) => value >= 0 ? `+${value}` : `${value}`;

function strengthDamageBonus(item: EquipmentItem, modifier: number, twoHanded = item.weaponHandling === "two-handed") {
  if (item.ranged) {
    if (item.weaponThrown || item.rangedStrengthDamage === "full") return modifier;
    return item.rangedStrengthDamage === "penalty-only" ? Math.min(0, modifier) : 0;
  }
  return twoHanded && modifier > 0 ? Math.floor(modifier * 1.5) : modifier;
}
export function flurryWeaponDamageAdjustment(attackId: string, strengthModifier: number) {
  if (attackId === "unarmed-strike") return 0;
  const item = equipmentItems.find(({ id, monkWeapon }) => id === attackId && monkWeapon);
  return item ? strengthModifier - strengthDamageBonus(item, strengthModifier) : undefined;
}

const emptyWeaponIds: ReadonlySet<string> = new Set();
const weaponAttack = (item: EquipmentItem, entry: InventoryEntry, baseAttackBonus: number, strengthModifier: number, dexterityModifier: number, weaponBonuses: Record<string, { attack: number; damage: number }>, minimumWeaponEnhancements: Record<string, number>, size: string, nonproficientWeaponIds: ReadonlySet<string>, finesse?: FinesseModifiers, ratedWeaponTraining?: RatedWeaponTraining, titanMaulerLevel = 0, projectileSize = size): EquipmentAttack | undefined => {
  if (!item.damage) return undefined;
  const weaponSizeDelta = entry.weaponSizeDelta ?? 0;
  const grip = titanWeaponGrip({ ...item, weaponSizeDelta, jotungrip: entry.jotungrip, level: titanMaulerLevel });
  if (!grip) return undefined;
  const featBonus = weaponBonuses[item.id] ?? weaponBonuses[item.name.toLowerCase()]
    ?? weaponBonuses[item.compositeBow?.baseWeaponId ?? ""] ?? { attack: 0, damage: 0 };
  const enhancement = Math.max(entry.enhancementBonus ?? 0, minimumWeaponEnhancements[item.id] ?? minimumWeaponEnhancements[item.name.toLowerCase()] ?? 0);
  const nonproficiencyPenalty = nonproficientWeaponIds.has(item.id) ? -4 : 0;
  const brokenPenalty = entry.broken ? -2 : 0;
  const exceptionalPull = Boolean(ratedWeaponTraining?.exceptionalPull && !nonproficiencyPenalty);
  const rating = (entry.strengthRating ?? 0) + (ratedWeaponTraining?.archetypeBonus ?? 0) + (exceptionalPull ? 2 : 0);
  const ratingPenalty = item.compositeBow && !exceptionalPull && strengthModifier < rating ? -2 : 0;
  const strengthDamage = item.compositeBow ? Math.min(strengthModifier, rating) : strengthDamageBonus(item, strengthModifier,
    weaponSizeDelta || grip.usesJotungrip ? grip.twoHanded : item.weaponHandling === "two-handed");
  const attackModifier = featBonus.attack + enhancement + nonproficiencyPenalty + brokenPenalty - grip.penalty;
  const usesFinesse = !item.ranged && (grip.light || (!weaponSizeDelta && finesseWeaponIds.has(item.id)));
  const finesseAttack = usesFinesse ? finesse?.attack ?? 0 : 0;
  const finesseManeuver = usesFinesse ? finesse?.maneuver ?? 0 : 0;
  return {
    id: item.id,
    name: `${item.name}${enhancement > 0 ? ` +${enhancement}` : ""}`,
    attack: baseAttackBonus + (item.ranged ? dexterityModifier : strengthModifier) + attackModifier + finesseAttack + combatSizeModifier(size) + ratingPenalty,
    maneuverModifier: attackModifier + finesseManeuver,
    damage: titanMaulerLevel || weaponSizeDelta ? titanWeaponDamage(item.damage, item.smallDamage, item.ranged ? projectileSize : size, weaponSizeDelta)
      : size.toLowerCase() === "small" ? item.smallDamage ?? item.damage : item.damage,
    damageBonus: strengthDamage + featBonus.damage + enhancement + brokenPenalty,
    critical: entry.broken ? "×2" : item.critical ?? "×2",
    range: item.ranged ? item.range : undefined,
    enhancementBonus: enhancement,
    ...(item.wooden ? { wooden: true } : {}),
    ...(item.meleeReach ? { meleeReach: item.meleeReach } : {}),
    ...(entry.broken ? { broken: true } : {}),
    ...(item.nonlethal ? { nonlethal: true } : {}),
    ...(item.weaponDamageTypes && item.weaponDamageTypes.length > 1 ? { selectableDamageTypes: item.weaponDamageTypes } : {}),
    ...(grip.twoHanded ? { requiresTwoHands: true } : {}),
    ...(weaponSizeDelta ? { weaponSizeDelta } : {}),
    ...(grip.usesJotungrip ? { jotungrip: true } : {}),
    ...(grip.penalty ? { gripPenalty: grip.penalty } : {}),
    ...(item.oneHandedFiringPenalty !== undefined ? { oneHandedFiringPenalty: item.oneHandedFiringPenalty } : {}),
    ...(nonproficiencyPenalty !== 0 ? { nonproficiencyPenalty } : {}),
  };
};

export const equippedWeaponAttacks = (inventory: InventoryEntry[], baseAttackBonus: number, strengthModifier: number, dexterityModifier: number, weaponBonuses: Record<string, { attack: number; damage: number }> = {}, minimumWeaponEnhancements: Record<string, number> = {}, size = "medium", nonproficientWeaponIds = emptyWeaponIds, finesse?: FinesseModifiers, ratedWeaponTraining?: RatedWeaponTraining, titanMaulerLevel = 0, projectileSize = size): EquipmentAttack[] => inventory.flatMap((entry) => {
  const item = equipmentItems.find((candidate) => candidate.id === entry.itemId);
  if (!item || !entry.equipped) return [];
  const attack = weaponAttack(item, entry, baseAttackBonus, strengthModifier, dexterityModifier, weaponBonuses, minimumWeaponEnhancements, size, nonproficientWeaponIds, finesse, ratedWeaponTraining, titanMaulerLevel, projectileSize);
  return attack ? [attack] : [];
});

const monkUnarmedDamageDice: Record<string, string[]> = {
  diminutive: ["1d2", "1d3", "1d4", "1d6", "1d8", "1d10", "2d6"],
  tiny: ["1d3", "1d4", "1d6", "1d8", "1d10", "2d6", "3d6"],
  small: ["1d4", "1d6", "1d8", "1d10", "2d6", "2d8", "3d8"],
  medium: ["1d6", "1d8", "1d10", "2d6", "2d8", "2d10", "4d8"],
  large: ["1d8", "2d6", "2d8", "3d6", "3d8", "4d8", "6d8"],
  huge: ["2d6", "3d6", "3d8", "4d6", "4d8", "6d8", "8d8"],
};

function monkUnarmedDamage(size: string, level: number) {
  const dice = monkUnarmedDamageDice[size.toLowerCase()] ?? monkUnarmedDamageDice.medium;
  const tier = [4, 8, 12, 16, 20, 24].filter((minimum) => level >= minimum).length;
  return dice[tier];
}

export function softstrikeUnarmedDamage(size: string, monkLevel: number, otherUnarmedLevel: number) {
  return {
    lethal: monkUnarmedDamage(size, Math.max(1, monkLevel - 4, otherUnarmedLevel)),
    nonlethal: monkUnarmedDamage(size, Math.max(Math.min(24, monkLevel + 4), otherUnarmedLevel)),
  };
}

export const unarmedStrikeAttack = (baseAttackBonus: number, strengthModifier: number, size: string, monkLevel = 0, weaponBonuses: Record<string, { attack: number; damage: number }> = {}, finesse?: FinesseModifiers): EquipmentAttack => {
  const small = String(size).toLowerCase() === "small";
  const bonus = weaponBonuses["unarmed-strike"] ?? weaponBonuses["unarmed strike"] ?? { attack: 0, damage: 0 };
  return {
    id: "unarmed-strike",
    name: "Unarmed strike",
    attack: baseAttackBonus + strengthModifier + bonus.attack + (finesse?.attack ?? 0) + combatSizeModifier(size),
    maneuverModifier: bonus.attack + (finesse?.maneuver ?? 0),
    damage: monkLevel > 0 ? monkUnarmedDamage(size, Math.min(20, monkLevel)) : small ? "1d2" : "1d3",
    damageBonus: strengthModifier + bonus.damage,
    critical: "×2",
    enhancementBonus: 0,
  };
};

export function EquipmentPanel({ strength, strengthModifier, dexterityModifier, baseAttackBonus, size = "medium", wornArmorWeightMultiplier = 1, equipmentAttackPenalty = 0, grappled = false, weaponBonuses = {}, minimumWeaponEnhancements = {}, finesse, proficiencyRules = [], nonproficientWeaponIds = emptyWeaponIds, ratedWeaponTraining, titanMaulerLevel = 0, combatWeaponSize = size, projectileSize = combatWeaponSize, inventory, temporarilySoundItemIds, coins, onInventoryChange, onCoinsChange }: {
  strength: number;
  strengthModifier: number;
  dexterityModifier: number;
  baseAttackBonus: number;
  size?: string;
  wornArmorWeightMultiplier?: number;
  equipmentAttackPenalty?: number;
  grappled?: boolean;
  weaponBonuses?: Record<string, { attack: number; damage: number }>;
  minimumWeaponEnhancements?: Record<string, number>;
  finesse?: FinesseModifiers;
  proficiencyRules?: Array<{ label: string; proficiencies: string[]; condition?: string; source: string }>;
  nonproficientWeaponIds?: ReadonlySet<string>;
  ratedWeaponTraining?: RatedWeaponTraining;
  titanMaulerLevel?: number;
  combatWeaponSize?: string;
  projectileSize?: string;
  inventory: InventoryEntry[];
  temporarilySoundItemIds?: ReadonlySet<string>;
  coins: CoinPurse;
  onInventoryChange: (inventory: InventoryEntry[]) => void;
  onCoinsChange: (coins: CoinPurse) => void;
}) {
  const [catalogueQuery, setCatalogueQuery] = useState("");
  const [catalogueCategory, setCatalogueCategory] = useState<EquipmentItem["category"] | "all">("all");
  const filteredEquipment = useMemo(() => {
    const query = catalogueQuery.trim().toLocaleLowerCase();
    return equipmentItems.filter((item) => (catalogueCategory === "all" || item.category === catalogueCategory) && (!query || item.name.toLocaleLowerCase().includes(query)));
  }, [catalogueCategory, catalogueQuery]);
  const load = equipmentEncumbrance(strength, inventory, size, wornArmorWeightMultiplier);
  const addItem = (itemId: string) => {
    if (!itemId) return;
    const existing = inventory.find((entry) => entry.itemId === itemId);
    onInventoryChange(existing ? inventory.map((entry) => entry.itemId === itemId ? { ...entry, quantity: entry.quantity + 1 } : entry) : [...inventory, { itemId, quantity: 1, equipped: false }]);
  };
  const updateEntry = (itemId: string, update: Partial<InventoryEntry>) => onInventoryChange(inventory.map((entry) => {
    if (entry.itemId !== itemId) return entry;
    return {
      ...entry, ...update,
      ...(update.quantity !== undefined && entry.absorptionExpended ? { absorptionExpended: entry.absorptionExpended.slice(0, update.quantity) } : {}),
      ...(update.quantity !== undefined && entry.storedIounSpells ? { storedIounSpells: entry.storedIounSpells.slice(0, update.quantity) } : {}),
      ...(entry.iounSkillTraining && (update.quantity !== undefined || update.broken) ? {
        iounSkillTraining: entry.iounSkillTraining.slice(0, update.quantity ?? entry.quantity)
          .map((training) => update.broken && training ? { skill: training.skill } : training),
      } : {}),
    };
  }));
  const removeEntry = (itemId: string) => onInventoryChange(inventory.filter((entry) => entry.itemId !== itemId));
  const equip = (entry: InventoryEntry, item: EquipmentItem, equipped: boolean) => {
    const exclusive = item.category === "armor";
    onInventoryChange(inventory.map((candidate) => {
      const candidateItem = equipmentItems.find((record) => record.id === candidate.itemId);
      if (candidate.itemId === entry.itemId) return {
        ...candidate, equipped,
        ...(!equipped && candidate.iounSkillTraining ? {
          iounSkillTraining: candidate.iounSkillTraining.map((training) => training ? { skill: training.skill } : null),
        } : {}),
      };
      return exclusive && equipped && candidateItem?.category === "armor" ? { ...candidate, equipped: false } : candidate;
    }));
  };

  return <section className="equipment-panel">
    <div><p className="eyebrow">STORAGE</p><h2>Equipment and carried items</h2><p>Add Core adventuring gear, track money and weight, and equip armor, shields, and weapons.</p></div>
    <div className="coin-purse" aria-label="Coin purse">{(["cp", "sp", "gp", "pp"] as const).map((coin) => <label key={coin}>{coin.toUpperCase()}<input type="number" min="0" value={coins[coin]} onChange={(event) => onCoinsChange({ ...coins, [coin]: Math.max(0, Number.parseInt(event.target.value, 10) || 0) })} /></label>)}</div>
    <div className="equipment-add">
      <label>Find equipment<input type="search" value={catalogueQuery} onChange={(event) => setCatalogueQuery(event.target.value)} placeholder="Search by name" /></label>
      <label>Category<select aria-label="Equipment category" value={catalogueCategory} onChange={(event) => setCatalogueCategory(event.target.value as typeof catalogueCategory)}><option value="all">All categories</option><option value="weapon">Weapons</option><option value="armor">Armor</option><option value="shield">Shields</option><option value="gear">Adventuring gear</option><option value="magic">Magic items</option></select></label>
      <label>Add item<select aria-label="Equipment catalogue" value="" onChange={(event) => addItem(event.target.value)}><option value="">{filteredEquipment.length ? `Choose from ${filteredEquipment.length} items` : "No matching equipment"}</option>{filteredEquipment.map((item) => <option key={item.id} value={item.id}>{item.name} — {item.costGp} gp, {item.weight} lb.</option>)}</select></label>
    </div>
    <div className={`load-summary ${load.load}`}><strong>{load.carriedWeight} lb. carried — {load.load} load</strong><span>Light {load.capacity.light} lb. · Medium {load.capacity.medium} lb. · Heavy {load.capacity.heavy} lb.</span></div>
    {proficiencyRules.length > 0 && <section className="conditional-modifiers" aria-labelledby="archetype-equipment-rules-title">
      <h3 id="archetype-equipment-rules-title">Archetype equipment rules</h3>
      <ul>{proficiencyRules.map((rule, index) => <li key={`${rule.source}-${rule.label}-${index}`}>
        <strong>{rule.label}</strong>
        <span>{rule.proficiencies.join(", ")}{rule.condition ? ` · ${rule.condition}` : ""} · {rule.source}</span>
      </li>)}</ul>
    </section>}
    {inventory.length === 0 ? <p className="empty-tab">No equipment added yet.</p> : <div className="inventory-list">{inventory.map((entry) => {
      const item = equipmentItems.find((candidate) => candidate.id === entry.itemId);
      if (!item) return null;
      const equippable = item.category !== "gear";
      const temporarilySound = Boolean(entry.broken && temporarilySoundItemIds?.has(entry.itemId));
      const attack = weaponAttack(item, temporarilySound ? { ...entry, broken: false } : entry, baseAttackBonus, strengthModifier, dexterityModifier, weaponBonuses, minimumWeaponEnhancements, combatWeaponSize, nonproficientWeaponIds, finesse, ratedWeaponTraining, titanMaulerLevel, projectileSize);
      const canJotungrip = titanWeaponGrip({ ...item, jotungrip: true, level: titanMaulerLevel })?.usesJotungrip;
      const availableSizes = ([1, 2] as const).filter((weaponSizeDelta) =>
        (titanMaulerLevel >= 3 && titanWeaponGrip({ ...item, weaponSizeDelta, level: titanMaulerLevel })) || entry.weaponSizeDelta === weaponSizeDelta);
      const attackPenalty = equipmentAttackPenalty + (grappled ? attack?.oneHandedFiringPenalty ?? 0 : 0);
      const enhancement = attack?.enhancementBonus ?? Math.max(0, entry.enhancementBonus ?? 0);
      const enhanceable = ["weapon", "armor", "shield"].includes(item.category);
      return <article key={entry.itemId}>
        <div><strong>{item.name}{enhancement > 0 ? ` +${enhancement}` : ""}</strong>
          <span>{item.category} · {equipmentEntryWeight(item, entry, wornArmorWeightMultiplier, size)} lb. · {equipmentMarketPrice(entry, size) * entry.quantity} gp{item.arcaneSpellFailure ? ` · ${item.arcaneSpellFailure}% arcane spell failure` : ""}</span>
          {attack && <small>Attack {signed(attack.attack + attackPenalty)} · Damage {attack.damage}{attack.damageBonus !== 0 ? ` ${signed(attack.damageBonus)}` : ""} · Critical {attack.critical}{item.range ? ` · Range ${item.range} ft.` : ""}{attack.nonproficiencyPenalty ? ` · Weapon nonproficiency ${signed(attack.nonproficiencyPenalty)}` : ""}</small>}
          {item.category === "weapon" && (canJotungrip || availableSizes.length > 0 || entry.jotungrip) && <label className="weapon-strength-rating">
            Weapon grip and size <select aria-label={`${item.name} grip and size`}
              value={entry.weaponSizeDelta?.toString() ?? (entry.jotungrip ? "jotungrip" : "normal")}
              onChange={(event) => {
                const value = event.currentTarget.value;
                updateEntry(entry.itemId, { jotungrip: value === "jotungrip" ? true : undefined,
                  weaponSizeDelta: value === "1" ? 1 : value === "2" ? 2 : undefined });
              }}>
              <option value="normal">Standard</option>
              {(canJotungrip || entry.jotungrip) && <option value="jotungrip" disabled={!canJotungrip}>Jotungrip (one-handed)</option>}
              {availableSizes.map((offset) => <option value={offset} key={offset}>
                {offset === 1 ? "One size larger" : "Two sizes larger"}
              </option>)}
            </select>
          </label>}
          {entry.weaponSizeDelta && !attack && <small>This character cannot wield this weapon at its selected size.</small>}
          {item.compositeBow && <label className="weapon-strength-rating">Strength rating
            <input aria-label={`${item.name} Strength rating`} type="number" min="0" max="99"
              value={entry.strengthRating ?? 0} onChange={(event) => updateEntry(entry.itemId, {
                strengthRating: Math.max(0, Math.min(99, Number.parseInt(event.currentTarget.value, 10) || 0)) || undefined,
              })} />
          </label>}
          {item.iounStone && <small>{item.iounStone.effect}</small>}
          {temporarilySound && <small>Wood Affinity is active.</small>}
        </div>
        <label>Qty<input aria-label={`${item.name} quantity`} type="number" min="1" max="999" value={entry.quantity} onChange={(event) => updateEntry(entry.itemId, { quantity: Math.max(1, Math.min(999, Number.parseInt(event.target.value, 10) || 1)) })} /></label>
        {enhanceable && <label>Enhancement<select aria-label={`${item.name} enhancement`} value={enhancement} onChange={(event) => updateEntry(entry.itemId, { enhancementBonus: Number(event.target.value) })}>{Array.from({ length: 6 }, (_, bonus) => <option key={bonus} value={bonus}>{bonus === 0 ? "Mundane" : `+${bonus}`}</option>)}</select></label>}
        {equippable && <label className="equip-toggle"><input type="checkbox" checked={entry.equipped} onChange={(event) => equip(entry, item, event.target.checked)} />Equipped</label>}
        <label className="equip-toggle"><input type="checkbox" aria-label={`${item.name} broken`} checked={Boolean(entry.broken)}
          onChange={(event) => updateEntry(entry.itemId, { broken: event.target.checked || undefined })} />Broken</label>
        <button type="button" onClick={() => removeEntry(entry.itemId)}>Remove</button>
      </article>;
    })}</div>}
  </section>;
}
