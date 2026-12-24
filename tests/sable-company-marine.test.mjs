import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import test from "node:test";
import { applyArchetype, classProgression, multiclassProgression } from "../packages/engine/src/index.js";
import { hippogriffCompanionProfile, normalizeSableCompanyMarineChoices } from "../packages/engine/src/sable-company-marine.js";

const readData = async (path) => JSON.parse(await readFile(new URL(`../packages/data/src/${path}`, import.meta.url), "utf8"));
const [ranger, fighter, archetype] = await Promise.all([
  readData("classes/ranger.json"),
  readData("classes/fighter.json"),
  readData("archetypes/ranger-sable-company-marine.json"),
]);
const marine = applyArchetype(ranger, archetype);
const mount = "ranger-sable-company-marine-monstrous-mount";
const mastery = "ranger-sable-company-marine-monstrous-mount-mastery";
const bond = "ranger-hunters-bond-4";

test("Sable Company Marine blocks Hunter's Bond only for a valid style mount choice", () => {
  const choices = {
    "ranger-combat-style-feat-2": mount,
    "ranger-combat-style-feat-6": mount,
    "ranger-combat-style-feat-10": mastery,
    [bond]: "ranger-hunters-bond-animal",
  };
  assert.deepEqual(normalizeSableCompanyMarineChoices(marine, 8, true, choices), {
    "ranger-combat-style-feat-2": mount,
  });
  assert.deepEqual(normalizeSableCompanyMarineChoices(ranger, 8, false, choices), {
    [bond]: "ranger-hunters-bond-animal",
  });
  assert.deepEqual(normalizeSableCompanyMarineChoices(marine, 8, true, {
    "ranger-combat-style-feat-2": mastery,
    "ranger-combat-style-feat-6": mount,
  }), { "ranger-combat-style-feat-6": mount });
  const selectedOptionIds = [mount];
  assert.ok(classProgression(marine, 4).features.some(({ id }) => id === bond));
  assert.ok(!classProgression(marine, 4, { selectedOptionIds }).features.some(({ id }) => id === bond));
  const multiclass = multiclassProgression([fighter, marine], [
    { classId: "fighter", level: 4 },
    { classId: "ranger", level: 4 },
  ], { selectedOptionIds });
  assert.ok(!multiclass.features.some(({ id }) => id === bond));
});

test("hippogriff progression separates early advancement from flight with a rider", () => {
  assert.equal(hippogriffCompanionProfile(3, 1, true).flySpeed, 60);
  assert.equal(hippogriffCompanionProfile(4, 1, true).abilityScores.strength, 18);
  assert.equal(hippogriffCompanionProfile(6, 2, true).mountedFlySpeed, null);
  assert.equal(hippogriffCompanionProfile(7, 2, false).mountedFlySpeed, null);
  assert.equal(hippogriffCompanionProfile(7, 2, true).mountedFlySpeed, 50);
});
