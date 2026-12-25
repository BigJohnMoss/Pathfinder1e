import { spiritMagicSpellList } from "./shaman-spirit-magic.js";

export const bondedSpiritFeatureId = "oracle-spirit-guide-bonded-spirit-su-3";
export const bondedHexFeatureId = "oracle-spirit-guide-bonded-hex-3";

export function normalizeSpiritGuideChoices(selectedOptions, enabled, oracleLevel, spirits, hexes) {
  const spirit = selectedOptions[bondedSpiritFeatureId];
  const hex = selectedOptions[bondedHexFeatureId];
  if (!spirit && !hex) return selectedOptions;
  const validSpirit = enabled && oracleLevel >= 3 && spirits.some(({ id }) => id === spirit);
  const validHex = validSpirit && hexes.some(({ id, shamanHexSpiritIds }) => id === hex && shamanHexSpiritIds?.includes(spirit));
  const result = { ...selectedOptions };
  if (!validSpirit) delete result[bondedSpiritFeatureId];
  if (!validHex) delete result[bondedHexFeatureId];
  return result;
}

export function oracleBondedSpiritSpells(characterClass, oracleLevel, maximumSpellLevel, selections, spirits, spells) {
  const spiritId = selections[bondedSpiritFeatureId];
  if (characterClass?.id !== "oracle" || oracleLevel < 4 || !spiritId) return [];
  return spiritMagicSpellList(spirits, new Set([spiritId]), maximumSpellLevel, spells, "oracle")
    .filter(({ baseSpellId }) => !characterClass.spellListExclusions?.includes(baseSpellId))
    .map((spell) => ({
      ...spell,
      id: `bonded-${spell.id}`,
      name: `${spell.name} (Bonded Spirit)`,
      bonusSpellSource: "Bonded Spirit",
    }));
}
