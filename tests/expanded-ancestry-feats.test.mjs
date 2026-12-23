import test from "node:test";
import assert from "node:assert/strict";
import data from "../generated/pf1e-data.mjs";
import { prerequisitesMet } from "../packages/engine/src/index.js";
import { validatePrerequisites } from "../packages/data/src/validation.js";

const prerequisites = (id) => data.feats.find((feat) => feat.id === id).prerequisites;
const check = (id, context) => prerequisitesMet(prerequisites(id), context);
const expectedCounts = { aasimar: 16, catfolk: 5, gathlain: 17, goblin: 22, grippli: 4, hobgoblin: 12, ifrit: 5, kobold: 16, oread: 6, ratfolk: 7, vanara: 1 };

test("all isolated supported non-Core ancestry clauses have structured gates", () => {
  for (const [ancestryId, count] of Object.entries(expectedCounts)) {
    assert.ok(data.races.some((race) => race.id === ancestryId));
    const feats = data.feats.filter((feat) => feat.prerequisites.some((rule) => rule.type === "ancestry" && rule.id === ancestryId));
    assert.equal(feats.length, count, ancestryId);
    for (const feat of feats) {
      assert.deepEqual(validatePrerequisites(feat.prerequisites), [], feat.id);
      const gate = feat.prerequisites.find((rule) => rule.type === "ancestry" && rule.id === ancestryId);
      assert.equal(prerequisitesMet([gate], { ancestryId }), true, feat.id);
      assert.equal(prerequisitesMet(feat.prerequisites, { ancestryId: "human" }), false, feat.id);
      assert.equal(prerequisitesMet([gate], {}), false, feat.id);
    }
  }
});

test("race and other prerequisites work together", () => {
  assert.equal(check("black-cat", { ancestryId: "catfolk" }), true);
  assert.equal(check("agile-tongue", { ancestryId: "grippli" }), true);
  assert.equal(check("glorious-blaze", { ancestryId: "goblin", deityId: "deity-sarenrae" }), true);
  assert.equal(check("glorious-blaze", { ancestryId: "goblin", deityId: "deity-desna" }), false);
  assert.equal(check("redeemed-kobold", { ancestryId: "kobold", alignment: "neutral-good" }), true);
  assert.equal(check("redeemed-kobold", { ancestryId: "kobold", alignment: "neutral" }), false);
  assert.equal(check("advanced-gathlain-magic", { ancestryId: "gathlain", classLevel: 3, abilities: { charisma: 13 } }), true);
  assert.equal(check("advanced-gathlain-magic", { ancestryId: "gathlain", classLevel: 2, abilities: { charisma: 13 } }), false);
  assert.equal(check("advanced-gathlain-magic", { ancestryId: "gathlain", classLevel: 3, abilities: { charisma: 12 } }), false);
  assert.equal(check("celestial-servant", { ancestryId: "aasimar", featureIds: ["familiar"] }), true);
  assert.equal(check("celestial-servant", { ancestryId: "aasimar", featureIds: [] }), false);
  assert.equal(check("scurrying-swarmer", { ancestryId: "ratfolk" }), false);
});

test("elemental feats require one of all four published ancestry alternatives", () => {
  const allowed = ["ifrit", "oread", "sylph", "undine"];
  const gate = { type: "any", prerequisites: allowed.map((id) => ({ type: "ancestry", id })) };
  assert.deepEqual(prerequisites("elemental-strike"), [gate]);
  assert.deepEqual(prerequisites("elemental-jaunt"), [{ type: "level", minimum: 15 }, gate]);
  assert.deepEqual(prerequisites("flow-of-elements"), [{ type: "caster-level", minimum: 1 }, gate]);
  for (const ancestryId of allowed) {
    assert.equal(check("elemental-strike", { ancestryId }), true);
    assert.equal(check("elemental-jaunt", { ancestryId, classLevel: 15 }), true);
    assert.equal(check("elemental-jaunt", { ancestryId, classLevel: 14 }), false);
    assert.equal(check("flow-of-elements", { ancestryId, casterLevel: 1 }), true);
    assert.equal(check("flow-of-elements", { ancestryId, casterLevel: 0 }), false);
  }
  for (const id of ["elemental-strike", "elemental-jaunt", "flow-of-elements"]) {
    assert.deepEqual(validatePrerequisites(prerequisites(id)), []);
    assert.equal(check(id, { ancestryId: "human", casterLevel: 20, classLevel: 20 }), false);
  }
});
