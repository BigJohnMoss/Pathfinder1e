export const specificPatronKey = "witch-specific-patron";
export const specificPatronAlignmentKey = "witch-specific-patron-alignment";
export const specificPatronBrokenKey = "witch-specific-patron-broken";
export const specificPatronMetalArmorKey = "witch-specific-patron-metal-armor";
export const infernalPreparationKey = "witch-infernal-preparation";

export const witchSpecificPatrons = [
  {
    id: "celestial-agenda", name: "Celestial Agenda", themes: ["endurance", "healing", "light", "portents"], hexId: "hex-ward", hexName: "Ward",
    drawback: "Requires a good alignment. Take −2 on Bluff, Intimidate, Sleight of Hand, and other checks to deceive or threaten.",
    spells: { 2: "Castigate", 5: "Rebuke", 8: "Greater Planar Ally" },
    notes: { 8: "This patron grant calls only good outsiders." },
  },
  {
    id: "empath", name: "Empath", themes: ["ancestors", "mind", "spirits", "wisdom"], hexId: "hex-tongues", hexName: "Tongues",
    drawback: "Take −5 on saves against emotion effects.",
    spells: { 1: "Burst of Insight", 3: "Analyze Aura", 5: "Retrocognition" },
  },
  {
    id: "fey-gifts", name: "Fey Gifts", themes: ["agility", "enchantment", "trickery", "winter"], hexId: "hex-charm", hexName: "Charm",
    drawback: "Once per day the GM can force a reroll of an attack, save, ability check, or skill check, using the lower result.",
    spells: { 1: "Disguise Self", 2: "Hideous Laughter", 8: "Irresistible Dance" },
  },
  {
    id: "green-whispers", name: "Green Whispers", themes: ["animals", "endurance", "moon", "transformation"],
    hexId: "hex-feral-speech", hexName: "Feral Speech",
    drawback: "Take 1d3 damage per round of contact with iron or steel. Metal armor prevents spellcasting.",
    spells: { 1: "Entangle", 3: "Plant Growth", 5: "Tree Stride" },
  },
  {
    id: "hags-calling", name: "Hag’s Calling", themes: ["moon", "plague", "shadow", "vengeance"], hexId: "hex-coven", hexName: "Coven",
    drawback: "You cannot use Aid Another or benefit from another creature’s Aid Another.",
    spells: { 1: "Disguise Self", 4: "Sending", 5: "Commune" },
    notes: { 5: "This patron grant contacts the hag rather than a deity." },
  },
  {
    id: "infernal-contract", name: "Infernal Contract", themes: ["enchantment", "strength", "trickery", "vengeance"],
    hexId: "hex-misfortune", hexName: "Misfortune",
    drawback: "Take 1d6 damage as part of daily spell preparation, plus 1d6 at Witch levels 5, 10, 15, and 20. Ordinary resurrection cannot recover your soul.",
    spells: { 4: "Lesser Planar Ally", 6: "Planar Ally", 8: "Greater Planar Ally" },
    notes: {
      4: "This patron grant calls only the outsider type represented by your patron.",
      6: "This patron grant calls only the outsider type represented by your patron.",
      8: "This patron grant calls only the outsider type represented by your patron.",
    },
  },
  {
    id: "shadowbound", name: "Shadowbound", themes: ["death", "deception", "ethereal", "shadow"], hexId: "hex-disguise", hexName: "Disguise",
    drawback: "Bright light blinds you for one round, then dazzles you while you remain in it.",
    spells: { 4: "Shadow Conjuration", 6: "Shadow Walk", 8: "Greater Shadow Evocation" },
  },
  {
    id: "condition-of-all", name: "The Condition of All", themes: ["elements", "time", "transformation", "wisdom"],
    hexId: "hex-scar", hexName: "Scar",
    drawback: "Changing your original Witch alignment suspends spellcasting and hexes until you return to that alignment.",
    spells: { 1: "Forbid Action", 4: "Dismissal", 6: "Geas/Quest" },
  },
  {
    id: "outer-gods", name: "Touched by the Outer Gods", themes: ["insanity", "occult", "stars", "transformation"],
    hexId: "hex-unnerve-beasts", hexName: "Unnerve Beasts",
    drawback: "Take −2 on saves against confusion and emotion effects. A successful save still leaves you affected for at least one round.",
    spells: { 1: "Lesser Confusion", 4: "Dreadscape", 5: "Compelling Rant" },
  },
];

export function specificPatronForChoices(choices) {
  const theme = choices["witch-patron-1"]?.replace(/^patron-/, "");
  return witchSpecificPatrons.find((patron) => patron.id === choices[specificPatronKey] && patron.themes.includes(theme));
}

export function eligibleSpecificPatrons(theme, alignment) {
  return witchSpecificPatrons.filter((patron) => patron.themes.includes(theme?.replace(/^patron-/, ""))
    && (patron.id !== "celestial-agenda" || alignment.endsWith("-good")));
}

export function witchMaySelectSpecificPatron(witch) {
  return Boolean(witch?.features.some(({ id }) => id === "witch-patron-1")
    && witch.features.some(({ optionGroupId }) => optionGroupId === "witch-hexes"));
}

export function specificPatronSuspension(patron, choices, alignment) {
  if (!patron) return;
  if (choices[specificPatronBrokenKey] === "yes") return "The pact has been broken.";
  if (patron.id === "celestial-agenda" && !alignment.endsWith("-good")) return "Celestial Agenda requires a good alignment.";
  if (patron.id === "condition-of-all" && choices[specificPatronAlignmentKey]
    && choices[specificPatronAlignmentKey] !== alignment) return "Return to your original Witch alignment to restore your magic.";
}

export function applySpecificPatron(theme, patron) {
  if (!theme || !patron) return theme;
  return {
    ...theme,
    patronSpells: theme.patronSpells?.map((spell, index) => patron.spells[index + 1] ?? spell),
    patronSpellRestrictions: Object.fromEntries(Array.from({ length: 9 }, (_, index) => {
      const rank = index + 1;
      return [rank, patron.spells[rank] ? (patron.notes?.[rank] ? { note: patron.notes[rank] } : undefined)
        : theme.patronSpellRestrictions?.[rank]];
    }).filter(([, restriction]) => Boolean(restriction))),
  };
}
