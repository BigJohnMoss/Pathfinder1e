const styleGroupId = "ranger-combat-style-feats";
const mountOptionId = "ranger-sable-company-marine-monstrous-mount";
const masteryOptionId = "ranger-sable-company-marine-monstrous-mount-mastery";
const optionMinimumLevels = new Map([[mountOptionId, 2], [masteryOptionId, 6]]);

export function normalizeSableCompanyMarineChoices(ranger, rangerLevel, hasMarine, selectedOptions) {
  const specialChoices = Object.entries(selectedOptions).filter(([, optionId]) => optionMinimumLevels.has(optionId));
  if (!specialChoices.length) return selectedOptions;
  const slots = new Map((hasMarine ? ranger?.features ?? [] : [])
    .filter(({ optionGroupId, level }) => optionGroupId === styleGroupId && level <= rangerLevel)
    .map(({ id, level }) => [id, level]));
  const result = { ...selectedOptions };
  const seen = new Set();
  for (const [slotId, optionId] of specialChoices.sort(([a], [b]) => (slots.get(a) ?? 0) - (slots.get(b) ?? 0))) {
    const slotLevel = slots.get(slotId) ?? 0;
    if (slotLevel < optionMinimumLevels.get(optionId) || seen.has(optionId)) {
      delete result[slotId];
    } else {
      seen.add(optionId);
    }
  }
  if (seen.has(mountOptionId)) {
    delete result["ranger-hunters-bond-4"];
    delete result["ranger-animal-companion-4"];
  }
  return result;
}

export function hippogriffCompanionProfile(effectiveLevel, strengthDexterityBonus, hasMastery) {
  const advanced = effectiveLevel >= 4;
  const flySpeed = advanced ? 100 : 60;
  return {
    size: "Large",
    landSpeed: 40,
    flySpeed,
    mountedFlySpeed: hasMastery && effectiveLevel >= 7 ? flySpeed / 2 : null,
    baseNaturalArmor: 2,
    attacks: advanced ? "Bite (1d6), 2 claws (1d4)" : "Bite (1d6)",
    abilityScores: {
      strength: 15 + strengthDexterityBonus + (advanced ? 2 : 0),
      dexterity: 15 + strengthDexterityBonus,
      constitution: advanced ? 16 : 14,
      intelligence: 2,
      wisdom: 12,
      charisma: 9,
    },
  };
}
