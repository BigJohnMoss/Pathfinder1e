import test from "node:test";
import assert from "node:assert/strict";
import data from "../generated/pf1e-data.mjs";
import { racialSpellLikeAbilities, normalizeRacialSpellLikeUses } from "../packages/engine/src/racial-spell-like-abilities.js";
import { normalizeCharacterDraft, normalizeSelectedFeatChoices, prerequisitesMet, updateSelectedFeatChoices } from "../packages/engine/src/index.js";

const race = (id) => data.races.find((entry) => entry.id === id);
const abilities = (id, level = 1, charisma = 13, featIds = []) =>
  racialSpellLikeAbilities(race(id).traits, { level, charisma, featIds });

test("eleven base ancestries expose racial spell-like ability uses with their correct level gates", () => {
  const magicRaces = data.races.filter(r => r.traits.some(t => t.spellLikeAbilities?.length));
  assert.equal(magicRaces.length, 11);
  assert.equal(abilities("gnome", 1, 10).length, 0);
  assert.equal(abilities("gnome", 1, 11).length, 4);
  assert.deepEqual(racialSpellLikeAbilities([], { level: 1, charisma: 15 }), []);
  assert.deepEqual(abilities("fetchling", 8).map(a => a.name), ["Disguise Self"]);
  assert.deepEqual(abilities("fetchling", 9).map(a => a.name), ["Disguise Self", "Shadow Walk"]);
  assert.deepEqual(abilities("fetchling", 13).map(a => a.name), ["Disguise Self", "Shadow Walk", "Plane Shift"]);
  assert.equal(abilities("fetchling", 13)[2].casterLevel, 13);
  assert.equal(abilities("ifrit", 7, 16)[0].saveDC, 14);
  assert.equal(abilities("oread", 4, 8)[0].saveDC, 10);
});

test("ancestry feats modify the original daily pool and caster level", () => {
  const noble = ["drow-nobility"];
  assert.equal(abilities("drow", 4, 13, noble).length, 6);
  assert.equal(abilities("drow", 4, 13, noble).find(a => a.name === "Detect Magic").usesPerDay, null);
  const improved = [...noble, "improved-drow-nobility"];
  const darkness = abilities("drow", 4, 13, improved).find(a => a.id === "drow-darkness");
  assert.equal(darkness.name, "Deeper Darkness");
  assert.equal(darkness.usesPerDay, 2);
  assert.equal(abilities("drow", 4, 12, improved).find(a => a.id === "drow-darkness").name, "Darkness");
  const greater = abilities("drow", 7, 13, [...improved, "greater-drow-nobility"]);
  assert.ok(greater.every(a => a.usesPerDay === null));
  assert.equal(greater.find(a => a.id === "drow-detect-magic").constant, true);
  assert.equal(abilities("fetchling", 9, 13, ["shadow-ghost", "shadow-ghost"])[1].usesPerDay, 3);
  assert.equal(data.feats.find(f => f.id === "shadow-ghost").repeatable, true);
  const tiefling = abilities("tiefling", 3, 10, ["fiendish-darkness", "improved-fiendish-darkness"])[0];
  assert.equal(tiefling.usesPerDay, 3);
  assert.equal(tiefling.casterLevel, 5);
  assert.equal(tiefling.spendOptions[0].amount, 3);
  assert.deepEqual(abilities("human", 20, 20, noble), []);
});

test("saved racial spell-like uses survive normalization while invalid or unrelated values are discarded", () => {
  const counts = {"drow-darkness": 2, "drow-dancing-lights": 1, "drow-faerie-fire": -1, "tiefling-darkness": 1, "drow-feather-fall": 0.5};
  assert.deepEqual(normalizeRacialSpellLikeUses(counts, "drow"), {"drow-darkness": 2, "drow-dancing-lights": 1});
  assert.deepEqual(normalizeRacialSpellLikeUses(["drow-darkness"], "drow"), {});
  const draft = { classId: "wizard", ancestryId: "drow", level: 4, baseAbilities: { strength: 10, dexterity: 10, constitution: 10, intelligence: 10, wisdom: 10, charisma: 11 } };
  assert.deepEqual(normalizeCharacterDraft({...draft, racialSpellLikeUses: counts}).racialSpellLikeUses, {"drow-darkness": 2, "drow-dancing-lights": 1});
  assert.equal(normalizeCharacterDraft(draft).racialSpellLikeUses, undefined);
});


test("selected Gnome magic variations and feats expose only the appropriate ability pools", () => {
  const gnome = race("gnome");
  const trait = (id) => gnome.alternateTraits.find(entry => entry.id === id);
  const linguist = trait("gnome-magical-linguist");
  const pyromaniac = trait("gnome-pyromaniac");
  const feats = ["gnome-trickster", "groundling", "haunted-gnome", "enhanced-gnome-magic"];
  const ctx = { level: 5, charisma: 13, featIds: feats, enhancedGnomeMagicChoice: "burning-hands" };
  assert.deepEqual(racialSpellLikeAbilities([linguist], ctx).map(a => a.name),
    ["Arcane Mark", "Comprehend Languages", "Message", "Read Magic"]);
  assert.deepEqual(racialSpellLikeAbilities([pyromaniac], { ...ctx, charisma: 10 }), []);
  assert.equal(racialSpellLikeAbilities([pyromaniac], ctx).find(a => a.name === "Flare").saveDC, 11);
  const base = racialSpellLikeAbilities(gnome.traits, ctx);
  assert.equal(base.find(a => a.name === "Prestidigitation").usesPerDay, 2);
  assert.equal(base.find(a => a.name === "Mage Hand").usesPerDay, 1);
  assert.equal(base.find(a => a.name === "Haunted Fey Aspect").usesPerDay, 2);
  assert.equal(base.find(a => a.name === "Speak with Animals").usesPerDay, 1);
  assert.equal(base.find(a => a.id === "gnome-groundling-speak-with-animals").usesPerDay, null);
  assert.equal(base.find(a => a.id === "gnome-enhanced-magic").saveDC, 12);
  for (const option of data.feats.find(f => f.id === "enhanced-gnome-magic").choice.options) {
    assert.equal(racialSpellLikeAbilities(gnome.traits, { ...ctx, enhancedGnomeMagicChoice: option.id })
      .find(a => a.id === "gnome-enhanced-magic").name, option.name);
  }
  assert.equal(racialSpellLikeAbilities(gnome.traits, { ...ctx, enhancedGnomeMagicChoice: "invalid" })
    .some(a => a.id === "gnome-enhanced-magic"), false);
  assert.equal(abilities("aasimar", 4, 10, ["inner-light-boa"])[0].casterLevel, 5);
});

test("racial spell-like checks enforce exact abilities, alternative features and outsider type", () => {
  const feat = (id) => data.feats.find(f => f.id === id).prerequisites;
  const gnome = race("gnome");
  const aasimar = race("aasimar");
  assert.equal(prerequisitesMet(feat("gnome-trickster"), {
    ancestryId: "gnome", abilities: { charisma: 13 }, racialTraitIds: ["gnome-magic"],
  }), true);
  assert.equal(prerequisitesMet(feat("gnome-trickster"), {
    ancestryId: "gnome", abilities: { charisma: 13 }, racialTraitIds: ["gnome-pyromaniac"],
  }), false);
  assert.equal(prerequisitesMet(feat("snipers-lantern"), {
    selectedIds: ["point-blank-shot"], racialSpellLikeAbilities: racialSpellLikeAbilities(gnome.traits, { level: 3, charisma: 10 }),
  }), false);
  assert.equal(prerequisitesMet(feat("snipers-lantern"), {
    selectedIds: ["point-blank-shot"], racialSpellLikeAbilities: abilities("drow"),
  }), true);
  assert.equal(prerequisitesMet(feat("shadow-magic-defense"), { featureIds: ["shadowdancer-shadow-illusion"] }), true);
  assert.equal(prerequisitesMet(feat("shadow-magic-defense"), { racialSpellLikeAbilities: abilities("fetchling") }), true);
  assert.equal(prerequisitesMet(feat("shadow-magic-defense"), { spellIds: ["disguise-self"] }), false);
  assert.equal(prerequisitesMet(feat("extraplanar-conjunction"), {
    creatureType: aasimar.type, racialSpellLikeAbilities: abilities("aasimar"),
  }), true);
  assert.equal(prerequisitesMet(feat("extraplanar-conjunction"), {
    creatureType: gnome.type, racialSpellLikeAbilities: abilities("gnome"),
  }), false);
  assert.equal(prerequisitesMet(feat("blinding-light"), {
    ancestryId: "aasimar", selectedIds: ["inner-light-boa"], racialSpellLikeAbilities: abilities("aasimar"),
  }), true);
});


test("Heavenly Radiance adds a use for each selected feat and filters distinct level-eligible substitutions", () => {
  const trait = race("aasimar").traits;
  const featIds = ["heavenly-radiance", "heavenly-radiance", "heavenly-radiance", "inner-light-boa"];
  const ctx = { level: 5, charisma: 16, featIds };
  const [daylight] = racialSpellLikeAbilities(trait, { ...ctx, heavenlyRadianceChoices: ["flare-burst", "sunbeam", "flare-burst", "searing-light"] });
  assert.equal(daylight.usesPerDay, 4);
  assert.equal(daylight.casterLevel, 6);
  assert.deepEqual(daylight.spendOptions.map(({ label, casterLevel, saveDC }) => [label, casterLevel, saveDC]),
    [["Flare Burst", 5, 14], ["Searing Light", 5, undefined]]);
  assert.equal(racialSpellLikeAbilities(trait, ctx)[0].usesPerDay, 4);
  const feat = data.feats.find(f => f.id === "heavenly-radiance");
  for (const option of feat.choice.options) {
    const chosen = { charisma: 10, featIds: [feat.id], heavenlyRadianceChoices: [option.id] };
    if (option.minimumLevel > 1) assert.deepEqual(racialSpellLikeAbilities(trait, { ...chosen, level: option.minimumLevel - 1 })[0].spendOptions, []);
    assert.equal(racialSpellLikeAbilities(trait, { ...chosen, level: option.minimumLevel })[0].spendOptions[0].label, option.name);
  }
  const slots = [feat.id, "", feat.id, feat.id];
  const choices = { [feat.id]: "flare-burst", [feat.id + "#2"]: "flare-burst", [feat.id + "#3"]: "searing-light" };
  assert.deepEqual(normalizeSelectedFeatChoices(choices, slots, [feat], 3), { [feat.id]: "flare-burst" });
  assert.deepEqual(normalizeSelectedFeatChoices(choices, slots, [feat], 5), { [feat.id]: "flare-burst", [feat.id + "#3"]: "searing-light" });
  assert.deepEqual(updateSelectedFeatChoices(choices, slots, 0, "", [feat.id]), { [feat.id]: "flare-burst", [feat.id + "#2"]: "searing-light" });
});

test("Shadow Walker and Triton Portal spend from the original racial ability pool", () => {
  assert.equal(abilities("fetchling", 8, 10, ["shadow-walker"]).some(a => a.id === "fetchling-shadow-walk"), false);
  const shadowWalk = abilities("fetchling", 9, 10, ["shadow-walker", "shadow-ghost"]).find(a => a.id === "fetchling-shadow-walk");
  assert.equal(shadowWalk.usesPerDay, 2);
  assert.equal(shadowWalk.spendOptions[0].amount, 1);
  assert.match(shadowWalk.spendOptions[0].label, /Dimension Door/);
  assert.equal(abilities("undine", 4, 10, ["triton-portal"])[0].spendOptions, undefined);
  const hydraulicPush = abilities("undine", 5, 10, ["triton-portal"])[0];
  assert.equal(hydraulicPush.usesPerDay, 1);
  assert.equal(hydraulicPush.spendOptions[0].amount, 1);
  assert.match(hydraulicPush.spendOptions[0].restriction, /1d3 Small water elementals/);
});

