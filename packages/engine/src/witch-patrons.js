import { seasonWitchFeatureId, seasonWitchHexIds } from "./season-witch.js";
import { applySpecificPatron, specificPatronForChoices, specificPatronKey, specificPatronAlignmentKey, specificPatronBrokenKey,
  specificPatronMetalArmorKey, infernalPreparationKey, witchMaySelectSpecificPatron } from "./witch-specific-patrons.js";

export const wyrmPatronFeatureId = "witch-wyrm-witch-draconic-patronage-1";

export function witchPatronFromChoices(patrons, choices) {
  const season = choices[seasonWitchFeatureId];
  const seasonal = seasonWitchHexIds(season).length > 0;
  const patronId = seasonal ? season.replace("witch-season-", "patron-") : choices[wyrmPatronFeatureId] ?? choices["witch-patron-1"];
  return applySpecificPatron(patrons.find(({ id }) => id === patronId), seasonal ? undefined : specificPatronForChoices(choices));
}

export function normalizeWitchPatronChoice(witch, choices) {
  const allowed = witch?.features.find(({ id }) => id === "witch-patron-1")?.optionChoiceIds;
  const patron = choices["witch-patron-1"];
  const familiar = choices["witch-familiar-1"];
  const allowedFamiliars = witch?.features.find(({ id }) => id === "witch-familiar-1")?.optionChoiceIds;
  const incompatibleFamiliar = Boolean(allowedFamiliars?.length && familiar && !allowedFamiliars.includes(familiar));
  const hasWyrmPatron = witch?.features.some(({ id }) => id === wyrmPatronFeatureId);
  const incompatibleTheme = Boolean(patron && (hasWyrmPatron || (allowed?.length && !allowed.includes(patron))));
  const draconicTheme = choices[wyrmPatronFeatureId];
  const incompatibleWyrmTheme = Boolean(draconicTheme && (!hasWyrmPatron || !draconicTheme.startsWith("patron-wyrm-")));
  const incompatibleSpecific = Boolean(choices[specificPatronKey] && (incompatibleTheme
    || !witchMaySelectSpecificPatron(witch) || !specificPatronForChoices(choices)));
  const grantedHex = incompatibleSpecific ? undefined : specificPatronForChoices(choices)?.hexId;
  const herbWitchCauldron = witch?.features.some(({ id }) => id === "witch-herb-witch-hexes-2");
  const duplicates = witch?.features.filter(({ id, optionGroupId }) => optionGroupId === "witch-hexes"
    && ((grantedHex && choices[id] === grantedHex) || (herbWitchCauldron && choices[id] === "hex-cauldron"))) ?? [];
  if (!incompatibleTheme && !incompatibleWyrmTheme && !incompatibleFamiliar && !incompatibleSpecific && !duplicates.length) return choices;
  const next = { ...choices };
  for (const { id } of duplicates) delete next[id];
  if (incompatibleTheme) delete next["witch-patron-1"];
  if (incompatibleWyrmTheme) delete next[wyrmPatronFeatureId];
  if (incompatibleFamiliar) delete next["witch-familiar-1"];
  if (incompatibleSpecific) {
    for (const key of [specificPatronKey, specificPatronAlignmentKey, specificPatronBrokenKey, specificPatronMetalArmorKey, infernalPreparationKey]) delete next[key];
  }
  return next;
}

const normalizeName = value => typeof value === "string" ? value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim() : "";
const keys = name => { const value = normalizeName(name); const parts = value.split(" "); return [value, ...(parts.length > 1 ? [`${parts.slice(1).join(" ")} ${parts[0]}`] : [])]; };

export function witchPatronSpells(spells, patron, witchLevel, classId = "witch", replacedClassLevels = []) {
  if (!Array.isArray(spells) || !Array.isArray(patron?.patronSpells) || !Number.isInteger(witchLevel) || witchLevel < 2) return [];
  const byName = new Map();
  for (const spell of spells) for (const key of keys(spell.name)) if (!byName.has(key)) byName.set(key, spell);
  return patron.patronSpells.slice(0, Math.min(9, Math.floor(witchLevel / 2))).flatMap((name, index) => {
    if (replacedClassLevels.includes((index + 1) * 2)) return [];
    const spell = keys(name).map(key => byName.get(key)).find(Boolean);
    if (!spell) return [];
    const level = index + 1;
    const restriction = patron.patronSpellRestrictions?.[level];
    return [{ ...spell, name, levelByClass: { ...(spell.levelByClass ?? {}), [classId]: level },
      ...(restriction?.energyType ? { restrictedEnergyType: restriction.energyType } : {}),
      ...(restriction?.note ? { summary: `${spell.summary} ${restriction.note}` } : {}),
    }];
  });
}
