import test from "node:test";
import assert from "node:assert/strict";
import generatedData from "../generated/pf1e-data.mjs";
import generatedArchetypes from "../generated/pf1e-archetypes.mjs";
import { applyArchetype, archetypeAutomationSummary } from "../packages/engine/src/index.js";

const record = (id) => generatedArchetypes.find((archetype) => archetype.id === id);
const characterClass = (id) => generatedData.classes.find((candidate) => candidate.id === id);

test("arcane armor archetypes replace class casting permissions at their exact levels", () => {
  const duelist = applyArchetype(characterClass("bard"), record("bard-arcane-duelist"));
  assert.deepEqual(duelist.arcaneSpellFailure.ignoredArmorCategories, [
    { category: "light", minimumLevel: 1 },
    { category: "medium", minimumLevel: 10 },
    { category: "heavy", minimumLevel: 16 },
  ]);
  assert.deepEqual(duelist.spellcasting.arcaneSpellFailure, duelist.arcaneSpellFailure);

  const geisha = applyArchetype(characterClass("bard"), record("bard-geisha"));
  assert.deepEqual(geisha.arcaneSpellFailure.ignoredArmorCategories, []);
  assert.ok(!archetypeAutomationSummary(record("bard-geisha")).manual.includes("Weapon and Armor Proficiency (level 1)"));

  const steelblood = applyArchetype(characterClass("bloodrager"), record("bloodrager-steelblood"));
  assert.ok(steelblood.arcaneSpellFailure.ignoredArmorCategories.some(({ category, minimumLevel }) => category === "heavy" && minimumLevel === 1));

  const skirnir = applyArchetype(characterClass("magus"), record("magus-skirnir"));
  assert.equal(skirnir.arcaneSpellFailure.ignoreShieldsAtLevel, 1);
});

test("Magus archetypes replace the armor class features they trade away", () => {
  for (const id of ["deep-marshal", "esoteric", "kensai", "sigilus", "staff-magus"]) {
    const derived = applyArchetype(characterClass("magus"), record(`magus-${id}`));
    assert.ok(!derived.features.some(({ id: featureId }) => ["magus-medium-armour-7", "magus-heavy-armour-13"].includes(featureId)), id);
    const heavyArmorPermission = derived.arcaneSpellFailure.ignoredArmorCategories.find(({ category }) => category === "heavy");
    assert.equal(heavyArmorPermission?.minimumLevel, id === "deep-marshal" ? 9 : undefined, id);
  }
});
