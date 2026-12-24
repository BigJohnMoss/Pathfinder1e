export function normalizeRacialSpellLikeUses(value, ancestryId) {
  if (!value || typeof value !== "object" || Array.isArray(value) || typeof ancestryId !== "string") return {};
  return Object.fromEntries(Object.entries(value).filter(([id, count]) =>
    id.startsWith(ancestryId + "-") && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) &&
    Number.isSafeInteger(count) && count > 0));
}

const enhancedGnomeMagicOptions = new Map([
  ["burning-hands", "Burning Hands"],
  ["corrosive-touch", "Corrosive Touch"],
  ["gentle-breeze", "Gentle Breeze"],
  ["icicle-dagger", "Icicle Dagger"],
  ["shocking-grasp", "Shocking Grasp"],
]);

export function racialSpellLikeAbilities(traits, { level, charisma, featIds = [], enhancedGnomeMagicChoice }) {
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

  if (charisma >= 13 && availableTraits.some(({ id }) => id === "gnome-magic")) {
    if (featIds.includes("gnome-trickster")) {
      abilities = abilities.map((ability) => ability.id === "gnome-prestidigitation" ? { ...ability, usesPerDay: 2 } : ability);
      abilities.push({ id: "gnome-mage-hand", name: "Mage Hand", usesPerDay: 1, casterLevel: level });
    }
    if (featIds.includes("groundling")) {
      abilities.push({
        id: "gnome-groundling-speak-with-animals", name: "Speak with Animals (Groundling)", usesPerDay: null,
        casterLevel: level, restriction: "Only to communicate with burrowing animals.",
      });
    }
    if (featIds.includes("haunted-gnome")) {
      abilities.push({ id: "gnome-haunted-fey-aspect", name: "Haunted Fey Aspect", usesPerDay: 2, casterLevel: level });
    }
    const enhancedSpell = enhancedGnomeMagicOptions.get(enhancedGnomeMagicChoice);
    if (enhancedSpell && featIds.includes("enhanced-gnome-magic")) {
      abilities.push({ id: "gnome-enhanced-magic", name: enhancedSpell, usesPerDay: 1, casterLevel: level,
        ...(enhancedGnomeMagicChoice === "burning-hands" ? { saveDC: 11 + Math.floor((charisma - 10) / 2) } : {}) });
    }
  }

  return abilities.map((ability) => {
    if (ability.id === "aasimar-daylight" && featIds.includes("inner-light-boa")) {
      return { ...ability, casterLevel: level + 1 };
    }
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

