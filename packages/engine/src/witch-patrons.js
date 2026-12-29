import { seasonWitchFeatureId, seasonWitchHexIds } from "./season-witch.js";

export function witchPatronFromChoices(patrons, choices) {
  const season = choices[seasonWitchFeatureId];
  const patronId = seasonWitchHexIds(season).length ? season.replace("witch-season-", "patron-") : choices["witch-patron-1"];
  return patrons.find(({ id }) => id === patronId);
}

export function normalizeWitchPatronChoice(witch, choices) {
  const allowed = witch?.features.find(({ id }) => id === "witch-patron-1")?.optionChoiceIds;
  const patron = choices["witch-patron-1"];
  if (!allowed?.length || !patron || allowed.includes(patron)) return choices;
  const next = { ...choices };
  delete next["witch-patron-1"];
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
