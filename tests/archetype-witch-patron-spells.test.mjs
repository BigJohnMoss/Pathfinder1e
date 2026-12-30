import assert from "node:assert/strict";
import test from "node:test";

import data from "../generated/pf1e-data.mjs";
import archetypes from "../generated/pf1e-archetypes.mjs";
import {
  applyArchetype,
  archetypeAutomationSummary,
  inferArchetypeSpellAdditions,
  witchPatronSpells,
} from "../packages/engine/src/index.js";

import { normalizeWitchPatronChoice, witchPatronFromChoices } from "../packages/engine/src/witch-patrons.js";

const archetype = (id) => archetypes.find((entry) => entry.id === id);
const characterClass = (id) => data.classes.find((entry) => entry.id === id);

const cases = new Map([
  ["witch-flood-walker", [4, 10, 16, 18]],
  ["witch-gravewalker", [4, 6, 12, 14, 16]],
  ["witch-hag-of-gyronna", [2, 6, 10, 14, 18]],
  ["witch-mountain-witch", [2, 4, 6, 8, 10, 12, 14, 16, 18]],
]);

test("complete Witch patron-spell tables replace the exact patron milestones", () => {
  const patron = data.optionGroups.find((group) => group.id === "witch-patrons").options[0];
  for (const [id, expectedClassLevels] of cases) {
    const selected = archetype(id);
    const inferred = inferArchetypeSpellAdditions(selected, data.spells);
    assert.deepEqual(inferred.bonusSpellReplacementClassLevels, expectedClassLevels, id);
    assert.deepEqual(inferred.spellGrants.map((grant) => grant.minimumClassLevel), expectedClassLevels, id);
    assert.ok(inferred.spellGrants.every((grant) => grant.mode === "known"), id);

    const remainingPatronSpells = witchPatronSpells(data.spells, patron, 20, "witch", inferred.bonusSpellReplacementClassLevels);
    assert.equal(remainingPatronSpells.length + inferred.spellGrants.length, 9, `${id} still grants nine patron spells`);

    const applied = applyArchetype(characterClass("witch"), selected, data.classes, data.spells);
    assert.deepEqual(applied.bonusSpellReplacementClassLevels, expectedClassLevels, `${id} applied replacement levels`);
    assert.equal(applied.spellGrants.length, inferred.spellGrants.length, `${id} applied replacement spells`);
    assert.equal(archetypeAutomationSummary(selected, data.feats, data.spells).manual.includes("Spells (level 1)"), false, id);
  }
});

test("Herb Witch keeps twelve patron themes and replaces the correct hexes", () => {
  const witch = applyArchetype(characterClass("witch"), archetype("witch-herb-witch"), data.classes, data.spells);
  const features = new Map(witch.features.map((feature) => [feature.id, feature]));
  const patrons = data.optionGroups.find(({ id }) => id === "witch-patrons").options;
  assert.equal(features.get("witch-patron-1").optionChoiceIds.length, 12);
  for (const id of ["witch-hex-1", "witch-hex-2", "witch-major-hex-10"]) assert.equal(features.has(id), false, id);
  assert.equal(features.get("witch-herb-witch-herb-lore-ex-1").level, 1);
  assert.equal(features.get("witch-herb-witch-hexes-2").level, 2);
  assert.deepEqual(normalizeWitchPatronChoice(witch, { "witch-patron-1": "patron-agility" }), {});
  const choices = normalizeWitchPatronChoice(witch, { "witch-patron-1": "patron-ancestors", "witch-hex-4": "hex-cauldron" });
  assert.deepEqual(choices, { "witch-patron-1": "patron-ancestors" });
  const spells = witchPatronSpells(data.spells, witchPatronFromChoices(patrons, choices), 2);
  assert.deepEqual(spells.map(({ name }) => name), ["Bless"]);
});

test("Rhetorician keeps prepared familiar casting and replaces all nine patron spell grants", () => {
  const witch = applyArchetype(characterClass("witch"), archetype("witch-rhetorician"), data.classes, data.spells);
  const levels = [2, 4, 6, 8, 10, 12, 14, 16, 18];
  assert.deepEqual(witch.bonusSpellReplacementClassLevels, levels);
  assert.deepEqual(witch.spellGrants.map(({ spellId }) => spellId), [
    "confusion-lesser", "detect-thoughts", "glibness", "sculpt-sound", "modify-memory", "symbol-of-persuasion",
    "song-of-discord", "shout-greater", "weird",
  ]);
  assert.deepEqual(witch.spellGrants.map(({ minimumClassLevel }) => minimumClassLevel), levels);
  assert.ok(witch.spellGrants.every(({ mode, spellLevel, minimumClassLevel }) => mode === "known" && spellLevel * 2 === minimumClassLevel));
  assert.ok(witch.features.some(({ id }) => id === "witch-familiar-1"));
  assert.ok(witch.features.some(({ id }) => id === "witch-spellcasting-1"));
  assert.ok(witch.classSkills.includes("Perform"));
});

test("Winter Witch retains eligible familiar and patron choices and removes fire descriptors", () => {
  const witch = applyArchetype(characterClass("witch"), archetype("witch-winter-witch"), data.classes, data.spells);
  const familiar = witch.features.find(({ id }) => id === "witch-familiar-1");
  const patron = witch.features.find(({ id }) => id === "witch-patron-1");
  assert.equal(familiar.optionChoiceIds.length, 8);
  assert.equal(patron.optionChoiceIds.length, 14);
  assert.deepEqual(normalizeWitchPatronChoice(witch, { "witch-familiar-1": "wizard-familiar-lizard", "witch-patron-1": "patron-agility" }), {});
  assert.equal(witch.spellListAdditions["ray-of-frost"], 0);
  assert.ok(witch.spellListExclusions.includes("burning-hands"));
  assert.ok(witch.spellListExclusions.includes("spark"));
  assert.ok(!witch.spellListExclusions.includes("ray-of-frost"));
  assert.ok(!witch.features.some(({ id }) => id === "witch-hex-4"));
});

test("Wyrm Witch draconic patrons grant all 54 spells at their published ranks", () => {
  const wyrm = applyArchetype(characterClass("witch"), archetype("witch-wyrm-witch"), data.classes, data.spells);
  const feature = wyrm.features.find(({ id }) => id === "witch-wyrm-witch-draconic-patronage-1");
  const patrons = data.optionGroups.find(({ id }) => id === feature.optionGroupId).options;
  assert.equal(patrons.length, 6);
  for (const patron of patrons) {
    assert.deepEqual(normalizeWitchPatronChoice(wyrm, { [feature.id]: patron.id }), { [feature.id]: patron.id });
    assert.deepEqual(normalizeWitchPatronChoice(characterClass("witch"), { [feature.id]: patron.id }), {});
    assert.deepEqual(witchPatronSpells(data.spells, patron, 2).map(({ name }) => name), [patron.patronSpells[0]]);
    assert.deepEqual(witchPatronSpells(data.spells, patron, 20).map(({ name, levelByClass }) => [name, levelByClass.witch]),
      patron.patronSpells.map((name, index) => [name, index + 1]));
  }
});

test("Dimensional Occultist retains its familiar and gains the nine Dimensions spells", () => {
  const witch = applyArchetype(characterClass("witch"), archetype("witch-dimensional-occultist"), data.classes, data.spells);
  const featureIds = new Set(witch.features.map(({ id }) => id));
  assert.ok(featureIds.has("witch-familiar-1"));
  assert.ok(featureIds.has("witch-major-hex-10"));
  for (const id of ["witch-patron-1", "witch-hex-2", "witch-hex-8", "witch-major-hex-12"]) assert.ok(!featureIds.has(id));
  assert.deepEqual(witch.spellGrants.map(({ spellId }) => spellId), ["hold-portal","rope-trick","blink","dimensional-anchor","planar-binding-lesser","planar-binding","banishment","planar-binding-greater","gate"]);
  assert.deepEqual(witch.spellGrants.map(({ minimumClassLevel }) => minimumClassLevel), [2, 4, 6, 8, 10, 12, 14, 16, 18]);
});

test("Sea Witch keeps its patron choice and gains all nine replacement spells", () => {
  const selected = archetype("witch-sea-witch");
  const witch = applyArchetype(characterClass("witch"), selected, data.classes, data.spells);
  const levels = [2, 4, 6, 8, 10, 12, 14, 16, 18];
  assert.ok(witch.features.some(({ id }) => id === "witch-patron-1"));
  assert.deepEqual(witch.bonusSpellReplacementClassLevels, levels);
  assert.deepEqual(witch.spellGrants.map(({ minimumClassLevel }) => minimumClassLevel), levels);
  assert.deepEqual(witch.spellGrants.map(({ spellId }) => spellId), [
    "touch-of-the-sea", "gust-of-wind", "water-breathing", "control-water", "cloudkill",
    "control-winds", "control-weather", "vortex", "tsunami",
  ]);
  assert.equal(archetypeAutomationSummary(selected, data.feats, data.spells).manual.includes("Spells (level 1)"), false);
});

test("incomplete patron tables stay manual instead of hiding unavailable replacement spells", () => {
  const selected = archetype("witch-dreamweaver");
  const inferred = inferArchetypeSpellAdditions(selected, data.spells);
  assert.deepEqual(inferred.bonusSpellReplacementClassLevels, []);
  assert.equal(archetypeAutomationSummary(selected, data.feats, data.spells).manual.includes("Spells (level 1)"), true);
});
