import test from "node:test";
import assert from "node:assert/strict";
import data from "../generated/pf1e-data.mjs";
import { archetypeEligibilityIssues, prerequisitesMet } from "../packages/engine/src/index.js";

const race = (id) => data.races.find((entry) => entry.id === id);
const feat = (id) => data.feats.find((entry) => entry.id === id);
const eligible = (id, context) => prerequisitesMet(feat(id).prerequisites, context);

test("the two geniekin have the published base traits and resistance", () => {
  const sylph = race("sylph");
  const undine = race("undine");
  for (const ancestry of [sylph, undine]) {
    assert.equal(ancestry.type, "outsider");
    assert.deepEqual(ancestry.subtypes, ["native"]);
    assert.equal(ancestry.size, "medium");
    assert.equal(ancestry.speed, 30);
    assert.deepEqual(ancestry.traits.find((trait) => trait.sense).sense, { kind: "darkvision", range: 60 });
  }
  assert.deepEqual(sylph.abilityModifiers.fixed, { dexterity: 2, intelligence: 2, constitution: -2 });
  assert.deepEqual(undine.abilityModifiers.fixed, { dexterity: 2, wisdom: 2, strength: -2 });
  assert.deepEqual(sylph.traits.find((trait) => trait.energyResistance).energyResistance, { energy: "electricity", value: 5 });
  assert.deepEqual(undine.traits.find((trait) => trait.energyResistance).energyResistance, { energy: "cold", value: 5 });
  assert.equal(undine.swimSpeed, 30);
  assert.deepEqual(undine.traits.find((trait) => trait.id === "undine-swimmer").classSkills, ["Swim"]);
  assert.deepEqual(undine.traits.find((trait) => trait.id === "undine-swimmer").skillBonuses, { Swim: 8 });
  assert.equal(sylph.swimSpeed, undefined);
});

test("the nine previously manual geniekin ancestry clauses use structured gates", () => {
  for (const [ancestryId, ids] of [
    ["sylph", ["airy-step", "cloud-gazer", "inner-breath", "wings-of-air"]],
    ["undine", ["aquatic-ancestry", "hydraulic-maneuver", "steam-caster", "triton-portal", "water-skinned"]],
  ]) {
    for (const id of ids) {
      assert.deepEqual(feat(id).prerequisites.find((rule) => rule.type === "ancestry"), { type: "ancestry", id: ancestryId });
      assert.equal(eligible(id, { ancestryId: "human", classLevel: 20, casterLevel: 20, selectedIds: ["airy-step"] }), false);
    }
    assert.equal(eligible("elemental-strike", { ancestryId }), true);
  }
  assert.equal(eligible("airy-step", { ancestryId: "sylph" }), true);
  assert.equal(eligible("wings-of-air", { ancestryId: "sylph", classLevel: 9, selectedIds: ["airy-step"] }), true);
  assert.equal(eligible("wings-of-air", { ancestryId: "sylph", classLevel: 8, selectedIds: ["airy-step"] }), false);
  assert.equal(eligible("wings-of-air", { ancestryId: "sylph", classLevel: 9 }), false);
  assert.equal(eligible("water-skinned", { ancestryId: "undine" }), true);
  assert.equal(eligible("triton-portal", { ancestryId: "undine", classLevel: 5 }), false);
});

test("half-elves and half-orcs meet ancestry requirements of both parents", () => {
  for (const [ancestryId, allowed] of [["half-elf", ["half-elf", "elf", "human"]], ["half-orc", ["half-orc", "orc", "human"]]]) {
    for (const id of ["half-elf", "half-orc", "human", "elf", "orc", "dwarf"]) {
      assert.equal(prerequisitesMet([{ type: "ancestry", id }], { ancestryId }), allowed.includes(id));
    }
    assert.equal(eligible("defiant-luck", { ancestryId }), true);
  }
  assert.equal(eligible("elven-accuracy", { ancestryId: "half-elf" }), true);
  assert.equal(eligible("grudge-fighter", { ancestryId: "half-orc" }), true);
  const elfArchetype = { requirements: [{ type: "ancestry", id: "elf" }] };
  assert.deepEqual(archetypeEligibilityIssues(elfArchetype, { ancestryId: "half-elf" }), []);
  assert.equal(archetypeEligibilityIssues(elfArchetype, { ancestryId: "half-orc" }).length, 1);
  assert.equal(eligible("elven-accuracy", { ancestryId: "human" }), false);
});
