import test from "node:test";
import assert from "node:assert/strict";
import data from "../generated/pf1e-data.mjs";
import { racialSpellLikeAbilities, normalizeRacialSpellLikeUses } from "../packages/engine/src/racial-spell-like-abilities.js";
import { normalizeCharacterDraft } from "../packages/engine/src/index.js";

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
  assert.equal(tiefling.specialSpend.amount, 3);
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

