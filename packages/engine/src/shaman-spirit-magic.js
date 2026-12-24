const spiritMagicFeatureIds = new Set(["shaman-spirit-magic-1", "shaman-draconic-shaman-spirit-magic-4"]);

export function shamanSpiritMagic(shaman, classLevel, maximumSpellLevel, selectedOptions, spiritOptions, spells) {
  if (!shaman?.features.some(({ id, level }) => spiritMagicFeatureIds.has(id) && level <= classLevel))
    return undefined;
  const activeFeatures = shaman.features.filter(({ optionGroupId, level }) => optionGroupId === "shaman-spirits" && level <= classLevel);
  const selectedIds = new Set(activeFeatures.map(({ id }) => selectedOptions[id]));
  const slots = Array.from({ length: maximumSpellLevel }, (_, index) => ({ level: index + 1, base: 1, bonus: 0, count: 1 }));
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
        levelByClass: { shaman: spellLevel },
        ...(restriction ? { summary: `${restriction}. ${spell.summary}` } : {}),
      });
    }
  }
  return { slots, spells: [...spiritSpells.values()] };
}

export function normalizeSpiritMagicUses(uses) {
  if (!uses || typeof uses !== "object" || Array.isArray(uses)) return {};
  return Object.fromEntries(Object.entries(uses).filter(([level, count]) => /^[1-9]$/.test(level) && count === 1));
}
