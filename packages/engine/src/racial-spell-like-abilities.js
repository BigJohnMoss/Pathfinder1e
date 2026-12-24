export function normalizeRacialSpellLikeUses(value, ancestryId) {
  if (!value || typeof value !== "object" || Array.isArray(value) || typeof ancestryId !== "string") return {};
  return Object.fromEntries(Object.entries(value).filter(([id, count]) =>
    id.startsWith(ancestryId + "-") && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) &&
    Number.isSafeInteger(count) && count > 0));
}

export function racialSpellLikeAbilities(traits, { level, charisma, featIds = [] }) {
  const availableTraits = traits.filter((trait) => level >= (trait.minimumLevel ?? 1));
  let abilities = availableTraits.flatMap((trait) => (trait.spellLikeAbilities ?? [])
    .filter((ability) => charisma >= (ability.minimumCharisma ?? 0))
    .map((ability) => ({ ...ability, casterLevel: level,
      ...(ability.saveDCBase !== undefined ? { saveDC: ability.saveDCBase + Math.floor((charisma - 10) / 2) } : {}),
    })));

  if (availableTraits.some(({ id }) => id === "drow-spell-like-abilities") && featIds.includes("drow-nobility")) {
    const improved = charisma >= 13 && featIds.includes("improved-drow-nobility");
    const greater = improved && featIds.includes("greater-drow-nobility");
    abilities.push(
      { id: "drow-detect-magic", name: "Detect Magic", usesPerDay: null, casterLevel: level, ...(greater ? { constant: true } : {}) },
      { id: "drow-feather-fall", name: "Feather Fall", usesPerDay: 1, casterLevel: level },
      { id: "drow-levitate", name: "Levitate", usesPerDay: 1, casterLevel: level },
    );
    if (improved) abilities = abilities.map((ability) => {
      if (!ability.id.startsWith("drow-") || ability.id === "drow-detect-magic") return ability;
      return { ...ability, name: ability.id === "drow-darkness" ? "Deeper Darkness" : ability.name,
        usesPerDay: greater ? null : 2 };
    });
  }

  return abilities.map((ability) => {
    if (ability.id === "tiefling-darkness" && featIds.includes("fiendish-darkness")) {
      const improved = featIds.includes("improved-fiendish-darkness");
      return { ...ability, usesPerDay: 3, casterLevel: level + (improved ? 2 : 0),
        ...(improved ? { specialSpend: { amount: 3, label: "Improved Fiendish Darkness",
          restriction: "Swift action after casting an evil-descriptor spell targeting another creature." } } : {}) };
    }
    if (ability.id === "fetchling-shadow-walk") {
      return { ...ability, usesPerDay: ability.usesPerDay + featIds.filter((id) => id === "shadow-ghost").length };
    }
    return ability;
  });
}

