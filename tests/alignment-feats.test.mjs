
import test from "node:test";
import assert from "node:assert/strict";
import { characterAlignments, prerequisitesMet } from "../packages/engine/src/index.js";
import { validatePrerequisites } from "../packages/data/src/validation.js";
import { mergeAlignmentAlternatives, parseAlignmentClause } from "../tools/scripts/feat-alignment-prerequisites.mjs";
import data from "../generated/pf1e-data.mjs";

const alignmentGate = (id) => data.feats.find((feat) => feat.id === id).prerequisites.find((item) => item.type === "alignment");
const alignmentCases = [
  ["champion-of-balance", ["neutral"]],
  ["champion-of-righteousness", ["lawful-good"]],
  ["summon-good-monster", ["lawful-good", "neutral-good", "chaotic-good"]],
  ["summon-neutral-monster", ["lawful-neutral", "neutral", "chaotic-neutral"]],
  ["summon-evil-monster", ["lawful-evil", "neutral-evil", "chaotic-evil"]],
  ["wilding", ["neutral-good", "lawful-neutral", "neutral", "chaotic-neutral", "neutral-evil"]],
  ["lantern-style", ["lawful-good", "neutral-good", "chaotic-good", "lawful-neutral", "lawful-evil"]],
  ["deadhand-style", ["lawful-neutral", "neutral", "chaotic-neutral", "lawful-evil", "neutral-evil", "chaotic-evil"]],
  ["spirit-oni-master", ["lawful-neutral", "lawful-evil", "neutral-evil"]],
  ["conceal-aura", characterAlignments.filter((entry) => entry !== "neutral")],
  ["trick-spell", ["chaotic-neutral"]],
];

for (const [id, allowed] of alignmentCases) {
  test(id + " checks each of the nine alignments against the published requirement", () => {
    const gate = alignmentGate(id);
    assert.deepEqual(gate, { type: "alignment", allowed });
    assert.deepEqual(validatePrerequisites([gate]), []);
    assert.equal(prerequisitesMet([gate], {}), false);
    for (const alignment of characterAlignments) {
      assert.equal(prerequisitesMet([gate], { alignment }), allowed.includes(alignment), alignment);
    }
  });
}

test("alignment validation rejects empty, duplicate, or invalid choices", () => {
  for (const allowed of [[], ["lawful-good", "lawful-good"], ["invalid"], undefined]) {
    assert.notDeepEqual(validatePrerequisites([{ type: "alignment", allowed }]), []);
  }
  assert.equal(prerequisitesMet([{ type: "alignment", allowed: ["invalid"] }], { alignment: "invalid" }), false);
});

test("all migrated alignment gates are valid and preserve other prerequisites", () => {
  const withAlignment = data.feats.filter((feat) => feat.prerequisites.some(({ type }) => type === "alignment"));
  assert.equal(withAlignment.length, 64);
  for (const feat of withAlignment) {
    assert.deepEqual(validatePrerequisites(feat.prerequisites), [], feat.id);
  }
  const spirit = data.feats.find(({ id }) => id === "spirit-oni-master");
  assert.equal(prerequisitesMet(spirit.prerequisites, { alignment: "lawful-evil", skillRanks: { "Knowledge (planes)": 2 } }), false);
  assert.equal(prerequisitesMet(spirit.prerequisites, { alignment: "lawful-evil", skillRanks: { "Knowledge (planes)": 3 } }), true);
  const crisis = data.feats.find(({ id }) => id === "crisis-of-conscience");
  assert.ok(crisis.prerequisites.some(({ type, description }) => type === "rule" && description.includes("shifted from either good or evil")));
  assert.equal(prerequisitesMet(crisis.prerequisites, { alignment: "neutral" }), false);
});

test("the normalizer keeps exact alignments and treats comma-separated options as alternatives", () => {
  assert.deepEqual(parseAlignmentClause("any nonlawful alignment").allowed, characterAlignments.filter((entry) => !entry.startsWith("lawful")));
  assert.equal(parseAlignmentClause("alignment must match that of your deity"), undefined);
  const input = [
    { type: "skill", key: "Knowledge (planes)", minimum: 3 },
    { type: "rule", description: "Lawful neutral" },
    { type: "rule", description: "lawful evil" },
    { type: "rule", description: "or neutral evil" },
  ];
  assert.deepEqual(mergeAlignmentAlternatives(input), [input[0], alignmentGate("spirit-oni-master")]);
  assert.deepEqual(mergeAlignmentAlternatives([
    { type: "rule", description: "Lawful neutral" },
    { type: "rule", description: "neutral" },
    { type: "rule", description: "or chaotic neutral alignment. Previous alignment required." },
  ]), [alignmentGate("summon-neutral-monster"), { type: "rule", description: "Previous alignment required." }]);
});
