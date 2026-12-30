import { shamanHexMatchesSpirit, shamanSpirits, unswornAnimalBonusId, unswornMinorHexSlots, wanderingRitualFeatureId } from "./shaman-spirit-hexes.js";
import { spellHasDescriptor } from "./spell-modifiers.js";

const luckMagicId = "shaman-serendipity-shaman-luck-magic-1";
export const pastPathfinderFocusId = "shaman-name-keeper-pathfinders-past-su-4";
export const pastPathfinderSpiritIds = ["shaman-name-keeper-past-spirit-first", "shaman-name-keeper-past-spirit-second"];
const replacementLists = Object.entries({
  [luckMagicId]: [
    "true-strike", "later-spell-aid", "protection-from-energy", "freedom-of-movement", "break-enchantment",
    "mislead", "spell-turning", "moment-of-prescience", "miracle",
  ],
  "shaman-name-keeper-keeper-spirit-magic-1": [
    "stone-shield", "later-spell-object-reading", "speak-with-dead", "wall-of-stone", "breath-of-life",
    "stone-tell", "vision", "word-of-recall", "true-resurrection",
  ],
  "shaman-overseer-controlling-magic-su-1": [
    "charm-person", "hideous-laughter", "hold-person", "crushing-despair", "feeblemind",
    "suggestion-mass", "power-word-blind", "irresistible-dance", "dominate-monster",
  ],
  "shaman-spirit-warden-restless-magic-su-1": [
    "detect-undead", "command-undead", "halt-undead", "death-ward", "possess-object",
    "undeath-to-death", "ethereal-jaunt", "control-undead", "foresight",
  ],
  "shaman-grasping-vine-verdant-magic-1": [
    "entangle", "barkskin", "later-spell-thorny-entanglement", "command-plants", "wall-of-thorns",
    "fire-seeds", "animate-plants", "horrid-wilting", "shambler",
  ],
  "shaman-animist-animist-spirit-magic-1": [
    "speak-with-animals", "skinsend", "speak-with-plants", "malfunction", "dream",
    "stone-tell", "control-construct", "trap-the-soul", "soul-bind",
  ],
}).map(([id, spellIds]) => ({
  id,
  spiritMagicSpells: spellIds.map((spellId, index) => ({ spellId, spellLevel: index + 1 })),
}));
const visionMagic = {
  id: "shaman-visionary-vision-spirit-magic-4",
  spiritMagicSpells: [
    "see-alignment", "see-invisibility", "clairaudience-clairvoyance", "detect-scrying", "prying-eyes",
    "legend-lore", "vision", "moment-of-prescience", "foresight",
  ].map((spellId, index) => ({ spellId, spellLevel: index + 1 })),
};
const spiritMagicFeatureIds = new Set([
  "shaman-spirit-magic-1", "shaman-draconic-shaman-spirit-magic-4", "shaman-primal-warden-unstable-spirit-magic-1",
  "shaman-unsworn-shaman-spirit-magic-sp-2", ...replacementLists.map(({ id }) => id),
]);

export function shamanSpiritMagic(shaman, classLevel, maximumSpellLevel, selectedOptions, spiritOptions, spells) {
  if (!shaman?.features.some(({ id, level }) => spiritMagicFeatureIds.has(id) && level <= classLevel))
    return undefined;
  const activeFeatures = shaman.features.filter(({ optionGroupId, level }) => optionGroupId === "shaman-spirits" && level <= classLevel);
  const replacement = replacementLists.find(({ id }) => shaman.features.some((feature) =>
    feature.id === id && feature.level <= classLevel));
  const includesPrimary = !replacement || (replacement.id === luckMagicId && shaman.features.some(({ id, level, progressionKey }) =>
    level <= classLevel && progressionKey === "shaman-hex" && selectedOptions[id] === "shaman-serendipity-hex-spirit-magic"));
  const selectedIds = new Set(activeFeatures
    .filter(({ id }) => id !== unswornAnimalBonusId && (includesPrimary || id !== "shaman-spirit-1"))
    .map(({ id }) => selectedOptions[id]));
  if (shaman.features.some(({ id, level }) => id === wanderingRitualFeatureId && level <= classLevel))
    selectedIds.add(shamanSpirits(shaman, classLevel, selectedOptions).wandering);
  const vision = shaman.features.some(({ id, level }) => id === visionMagic.id && level <= classLevel);
  const extraLists = [replacement, vision ? visionMagic : undefined].filter(Boolean);
  for (const { id } of extraLists) selectedIds.add(id);
  const bondedToSpellcaster = classLevel >= 4
    && shaman.features.some(({ id }) => id === pastPathfinderFocusId)
    && selectedOptions[pastPathfinderFocusId] === "spells";
  if (bondedToSpellcaster) {
    const primarySpiritId = selectedOptions["shaman-spirit-1"];
    for (const choiceId of pastPathfinderSpiritIds.slice(0, classLevel >= 12 ? 2 : 1)) {
      const spiritId = selectedOptions[choiceId];
      if (spiritId && spiritId !== primarySpiritId) selectedIds.add(spiritId);
    }
  }
  const availableSpiritLists = [...extraLists, ...spiritOptions];
  const slots = Array.from({ length: maximumSpellLevel }, (_, index) => {
    const level = index + 1;
    const count = bondedToSpellcaster && (classLevel >= 20 || level === maximumSpellLevel) ? 2 : 1;
    return { level, base: count, bonus: 0, count };
  });
  if (shaman.features.some(({ id }) => id === "shaman-primal-warden-unstable-spirit-magic-1")) return { slots, spells: [] };
  const benefactor = shaman.features.some(({ id }) => id === "shaman-benefactor-benefactor-ethos-1");
  const spiritSpells = spiritMagicSpellList(availableSpiritLists, selectedIds, maximumSpellLevel, spells, "shaman");
  return { slots, spells: benefactor ? spiritSpells.filter((spell) => !spellHasDescriptor(spell, "curse")) : spiritSpells };
}

export function spiritMagicSpellList(spiritOptions, selectedIds, maximumSpellLevel, spells, classId) {
  const spellsById = new Map(spells.map((spell) => [spell.id, spell]));
  const spiritSpells = new Map();
  for (const spirit of spiritOptions.filter(({ id }) => selectedIds.has(id))) {
    for (const { spellId, spellLevel, restriction } of spirit.spiritMagicSpells ?? []) {
      if (spellLevel > maximumSpellLevel) continue;
      const spell = spellsById.get(spellId);
      if (!spell) continue;
      const id = `spirit-magic-${spell.id}-${spellLevel}${restriction ? `-${spirit.id}` : ""}`;
      if (spiritSpells.has(id)) continue;
      spiritSpells.set(id, {
        ...spell,
        id,
        baseSpellId: spell.id,
        levelByClass: { [classId]: spellLevel },
        ...(restriction ? { summary: `${restriction}. ${spell.summary}` } : {}),
      });
    }
  }
  return [...spiritSpells.values()];
}

export const fluidMagicHexId = "shaman-spirit-hex-fluid-magic";
export const fluidMagicSpellPrefix = "fluid-magic-";
export const grimoireSpellPrefix = "occult-grimoire-";
export const occultGrimoireFeatureId = "shaman-true-silvered-throne-occult-grimoire-ex-1";

export function shamanFluidMagicSpells(shaman, classLevel, maximumSpellLevel, selectedOptions, spiritOptions, spells, grantedFluidMagic = false) {
  if (shaman?.id !== "shaman") return [];
  const spirits = shamanSpirits(shaman, classLevel, selectedOptions);
  const fluidMagic = { id: fluidMagicHexId, shamanHexSpiritIds: ["shaman-spirit-waves"] };
  const hasHex = shaman.features.some((feature) =>
    feature.optionGroupId === "shaman-hexes" && feature.level <= classLevel &&
    selectedOptions[feature.id] === fluidMagic.id &&
    shamanHexMatchesSpirit(fluidMagic, spirits, feature.progressionKey === "shaman-wandering-hex"),
  );
  const minorHex = (spirits.wandering === "shaman-spirit-waves" || spirits.wanderingSecond === "shaman-spirit-waves") &&
    unswornMinorHexSlots(shaman, classLevel).some(({ id }) => selectedOptions[id] === fluidMagic.id);
  if (!grantedFluidMagic && !hasHex && !minorHex) return [];
  return (shamanSpiritMagic(shaman, classLevel, maximumSpellLevel, selectedOptions, spiritOptions, spells)?.spells ?? [])
    .map((spell) => ({ ...spell, id: fluidMagicSpellPrefix + spell.id, name: `${spell.name} (Fluid Magic)` }));
}

export function shamanAdditionalPreparedSpells(shaman, classLevel, maximumSpellLevel, selectedOptions, spiritOptions, spells, grantedFluidMagic = false) {
  const fluidMagic = shamanFluidMagicSpells(shaman, classLevel, maximumSpellLevel, selectedOptions, spiritOptions, spells, grantedFluidMagic);
  if (!shaman?.features.some(({ id, level }) => id === occultGrimoireFeatureId && level <= classLevel))
    return fluidMagic;
  const { primary } = shamanSpirits(shaman, classLevel, selectedOptions);
  if (!primary) return fluidMagic;
  const nativeSpells = new Map(spells.map(({ id, levelByClass }) => [id, levelByClass.shaman]));
  const grimoire = spiritMagicSpellList(spiritOptions, new Set([primary]), maximumSpellLevel, spells, "shaman")
    .filter(({ baseSpellId, levelByClass }) => nativeSpells.get(baseSpellId) !== levelByClass.shaman)
    .map((spell) => ({ ...spell, id: grimoireSpellPrefix + spell.id, name: `${spell.name} (Occult Grimoire)` }));
  return [...fluidMagic, ...grimoire];
}

export function normalizeSpiritMagicUses(uses, maximumUses = 1) {
  if (!uses || typeof uses !== "object" || Array.isArray(uses)) return {};
  return Object.fromEntries(Object.entries(uses).filter(([level, count]) =>
    /^[1-9]$/.test(level) && Number.isInteger(count) && count >= 1 && count <= maximumUses));
}
