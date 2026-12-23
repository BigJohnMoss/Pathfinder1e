import test from "node:test";
import assert from "node:assert/strict";
import data from "../generated/pf1e-data.mjs";
import { archetypeEligibilityIssues, normalizeSelectedFeatChoices, normalizeSelectedFeats, prerequisitesMet } from "../packages/engine/src/index.js";
import { validatePrerequisites } from "../packages/data/src/validation.js";

const feat = (id) => data.feats.find((entry) => entry.id === id);
const can = (id, context) => prerequisitesMet(feat(id).prerequisites, context);
const ancestryGate = (id, context) => prerequisitesMet([{ type: "ancestry", id }], context);

test("heritage choices enforce the actual creature types and the selectable race identity", () => {
  const expectedRacial = [...data.races.filter((race) => race.type === "humanoid" && race.id !== "human").map(({ id }) => id), "orc"].sort();
  const expectedPlanar = data.races.filter((race) => race.type === "outsider" && race.subtypes.includes("native")).map(({ id }) => id).sort();
  for (const [id, expected] of [["racial-heritage", expectedRacial], ["planar-heritage", expectedPlanar]]) {
    assert.deepEqual(feat(id).choice.options.map((option) => option.id).sort(), expected);
    assert.deepEqual(validatePrerequisites(feat(id).prerequisites), []);
    for (const ancestryId of expected) {
      const context = { ancestryId: "human", selectedIds: [id], selectedFeatChoices: { [id]: ancestryId } };
      assert.equal(ancestryGate(ancestryId, context), true, `${id}: ${ancestryId}`);
      assert.equal(ancestryGate(ancestryId, { ...context, selectedIds: [] }), false);
      assert.equal(ancestryGate(ancestryId, { ...context, ancestryId: "gathlain" }), false);
      assert.equal(ancestryGate(ancestryId, { ...context, selectedFeatChoices: {} }), false);
    }
  }
  const invalid = { ancestryId: "human", selectedIds: ["racial-heritage"], selectedFeatChoices: { "racial-heritage": "aasimar" } };
  assert.equal(ancestryGate("aasimar", invalid), false);
  assert.deepEqual(normalizeSelectedFeatChoices(invalid.selectedFeatChoices, invalid.selectedIds, data.feats), {});
  assert.equal(ancestryGate("gathlain", { ...invalid, selectedFeatChoices: { "racial-heritage": "gathlain" } }), false);
  assert.equal(ancestryGate("elf", { ancestryId: "human", selectedIds: ["planar-heritage"], selectedFeatChoices: { "planar-heritage": "elf" } }), false);
});

test("selected heritage unlocks feat and archetype ancestry without satisfying other prerequisites", () => {
  const context = { ancestryId: "human", selectedIds: ["racial-heritage"], selectedFeatChoices: { "racial-heritage": "elf" } };
  assert.equal(can("elven-accuracy", context), true);
  assert.equal(can("defiant-luck", context), true);
  assert.equal(can("black-cat", context), false);
  assert.deepEqual(archetypeEligibilityIssues({ requirements: [{ type: "ancestry", id: "elf" }] }, context), []);
  assert.equal(archetypeEligibilityIssues({ requirements: [{ type: "ancestry", id: "elf" }] }, { ...context, selectedIds: [] }).length, 1);
  const planar = { ancestryId: "human", selectedIds: ["planar-heritage"], selectedFeatChoices: { "planar-heritage": "aasimar" } };
  assert.equal(can("celestial-servant", planar), false);
  assert.equal(can("celestial-servant", { ...planar, featureIds: ["familiar"] }), true);
  assert.equal(can("triton-portal", { ...planar, selectedFeatChoices: { "planar-heritage": "undine" }, classLevel: 20 }), false);
});

test("Planar Heritage checks earlier feat slots and invalid dependencies are removed from drafts", () => {
  assert.equal(can("planar-heritage", { ancestryId: "human", selectedIds: ["racial-heritage"], priorSelectedIds: ["racial-heritage"] }), false);
  assert.equal(can("planar-heritage", { ancestryId: "human", selectedIds: ["racial-heritage"], priorSelectedIds: [] }), true);
  assert.equal(can("planar-heritage", { ancestryId: "human", grantedFeatIds: ["racial-heritage"] }), false);
  const context = { ancestryId: "human", selectedFeatChoices: { "racial-heritage": "catfolk", "planar-heritage": "undine" } };
  const normalize = (ids, extra = {}) => normalizeSelectedFeats(ids, data.feats, { ...context, ...extra }, 4, [1, 1, 3, 5]);
  assert.deepEqual(normalize(["racial-heritage", "black-cat"]), ["racial-heritage", "black-cat"]);
  assert.deepEqual(normalize(["racial-heritage", "black-cat"], { selectedFeatChoices: { "racial-heritage": "elf" } }), ["racial-heritage"]);
  assert.deepEqual(normalize(["racial-heritage", "planar-heritage", "water-skinned"]), ["racial-heritage"]);
  assert.deepEqual(normalize(["planar-heritage", "racial-heritage", "water-skinned", "black-cat"]), ["planar-heritage", "racial-heritage", "water-skinned", "black-cat"]);
});
