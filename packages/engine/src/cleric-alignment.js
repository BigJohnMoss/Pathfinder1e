import { optionsGrantedBySelection } from "./dependent-options.js";

const coordinates = {
  "lawful-good": [0, 0], "neutral-good": [1, 0], "chaotic-good": [2, 0],
  "lawful-neutral": [0, 1], neutral: [1, 1], "chaotic-neutral": [2, 1],
  "lawful-evil": [0, 2], "neutral-evil": [1, 2], "chaotic-evil": [2, 2]
};

export function alignmentsWithinOneStep(options, deityAlignment) {
  const deity = coordinates[deityAlignment];
  if (!Array.isArray(options) || !deity) return [];
  return options.filter((option) => {
    const alignment = coordinates[option.alignment];
    return alignment && Math.abs(alignment[0] - deity[0]) + Math.abs(alignment[1] - deity[1]) <= 1;
  });
}

export function channelEnergyChoices(options, characterAlignment, deityAlignment) {
  if (!Array.isArray(options) || !coordinates[characterAlignment] || !coordinates[deityAlignment]) return [];
  const morality = characterAlignment.endsWith("good") ? "good" : characterAlignment.endsWith("evil") ? "evil" : "neutral";
  const deityMorality = deityAlignment.endsWith("good") ? "good" : deityAlignment.endsWith("evil") ? "evil" : "neutral";
  const allowed = morality === "good" || (morality === "neutral" && deityMorality === "good")
    ? ["positive"]
    : morality === "evil" || (morality === "neutral" && deityMorality === "evil")
      ? ["negative"]
      : ["positive", "negative"];
  return options.filter((option) => allowed.includes(option.polarity));
}

export const separatistDomainFeatureId = "cleric-domain-1-off-list";

const alignmentDomains = {
  "domain-law": ["lawful", "chaotic"],
  "domain-chaos": ["chaotic", "lawful"],
  "domain-good": ["good", "evil"],
  "domain-evil": ["evil", "good"],
};

export function separatistDomainOptions(options, deity, alignment, slot) {
  if (!deity || !coordinates[alignment] || !coordinates[deity.alignment] || !alignmentsWithinOneStep([{ alignment }], deity.alignment).length) return [];
  const allowed = new Set(optionsGrantedBySelection(options, deity).map(({ id }) => id));
  const characterAlignment = alignment.split("-");
  const deityAlignment = deity.alignment.split("-");
  return options.filter((option) => {
    const domainAlignment = alignmentDomains[option.parentDomainId ?? option.id];
    const compatible = !domainAlignment ||
      (characterAlignment.includes(domainAlignment[0]) && !deityAlignment.includes(domainAlignment[1]));
    return compatible && (slot === "first" ? allowed.has(option.id) : !allowed.has(option.id));
  });
}

export function domainSpellOptionId(level, name) {
  const nameSlug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `domain-spell-${level}-${nameSlug}`;
}

export function normalizeSeparatistDomains(selected, options, deity, alignment) {
  const firstDomain = separatistDomainOptions(options, deity, alignment, "first")
    .find(({ id }) => id === selected["cleric-domain-1-first"]);
  const secondDomain = separatistDomainOptions(options, deity, alignment, "second")
    .find(({ id }) => id === selected[separatistDomainFeatureId]);
  const prepared = new Set([firstDomain, secondDomain].flatMap((domain) =>
    (domain?.domainSpells ?? []).map(({ level, name }) => domainSpellOptionId(level, name))));
  return Object.fromEntries(Object.entries(selected).filter(([id, value]) => {
    if (id === "cleric-domain-1-first") return Boolean(firstDomain);
    if (id === "cleric-domain-1-second") return false;
    if (id === separatistDomainFeatureId) return Boolean(secondDomain);
    return !/^cleric-domain-spell-[1-9]$/.test(id) || prepared.has(value);
  }));
}

export function separatistDomainPowerContext(classLevel, wisdomModifier, charismaModifier) {
  return { level: Math.max(1, classLevel - 2), wisdomModifier: wisdomModifier - 1, charismaModifier: charismaModifier - 1 };
}
