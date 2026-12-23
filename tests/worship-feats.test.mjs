import test from "node:test";
import assert from "node:assert/strict";
import { characterAlignments, prerequisitesMet } from "../packages/engine/src/index.js";
import { validatePrerequisites } from "../packages/data/src/validation.js";
import data from "../generated/pf1e-data.mjs";

const prerequisites = (id) => data.feats.find((feat) => feat.id === id).prerequisites;
const check = (id, context) => prerequisitesMet(prerequisites(id), context);
const worshipCases = [
  ["any", ["deific-obedience", "divination-guide"]],
  ["good-deity", ["hymn-singer", "potent-holy-symbol"]],
  ["matching-alignment", ["channel-deific-essence", "diverse-obedience", "divine-communion", "minor-miracle", "reward-of-the-faithful"]],
  ["within-one-step", ["believers-boon", "believers-hands", "blessed-striker"]],
];

for (const [requirement, feats] of worshipCases) {
  test(`${requirement} worship clauses use the selected deity and preserve every other prerequisite`, () => {
    for (const id of feats) {
      const rules = prerequisites(id);
      assert.deepEqual(rules.find((rule) => rule.type === "worship"), { type: "worship", requirement }, id);
      assert.deepEqual(validatePrerequisites(rules), [], id);
      assert.equal(check(id, { alignment: "lawful-good" }), false, id);
    }
  });
}

test("deity alignment relationships check every alignment pair and reject missing choices", () => {
  const oneStep = {
    "lawful-good": ["lawful-good", "neutral-good", "lawful-neutral"],
    "neutral-good": ["neutral-good", "lawful-good", "chaotic-good", "neutral"],
    "chaotic-good": ["chaotic-good", "neutral-good", "chaotic-neutral"],
    "lawful-neutral": ["lawful-neutral", "lawful-good", "neutral", "lawful-evil"],
    neutral: ["neutral", "lawful-neutral", "chaotic-neutral", "neutral-good", "neutral-evil"],
    "chaotic-neutral": ["chaotic-neutral", "chaotic-good", "neutral", "chaotic-evil"],
    "lawful-evil": ["lawful-evil", "neutral-evil", "lawful-neutral"],
    "neutral-evil": ["neutral-evil", "lawful-evil", "chaotic-evil", "neutral"],
    "chaotic-evil": ["chaotic-evil", "neutral-evil", "chaotic-neutral"],
  };
  for (const deityAlignment of characterAlignments) {
    const testRule = (requirement, alignment) => prerequisitesMet([{ type: "worship", requirement }], { alignment, deityAlignment });
    for (const alignment of characterAlignments) {
      assert.equal(testRule("any", alignment), true);
      assert.equal(testRule("good-deity", alignment), deityAlignment.endsWith("-good"));
      assert.equal(testRule("matching-alignment", alignment), deityAlignment === alignment);
      assert.equal(testRule("within-one-step", alignment), oneStep[deityAlignment].includes(alignment));
    }
    assert.equal(testRule("matching-alignment", undefined), false);
    assert.equal(testRule("within-one-step", undefined), false);
  }
  for (const [requirement] of worshipCases) {
    assert.equal(prerequisitesMet([{ type: "worship", requirement }], { deityAlignment: "invalid" }), false);
  }
  assert.notDeepEqual(validatePrerequisites([{ type: "worship", requirement: "invalid" }]), []);
});

test("religious feats also enforce ability scores, skills, features, and previous feats", () => {
  const context = { alignment: "lawful-good", deityAlignment: "lawful-good", abilities: { wisdom: 13 } };
  assert.equal(check("believers-boon", context), true);
  assert.equal(check("believers-boon", { ...context, deityAlignment: "chaotic-good" }), false);
  assert.equal(check("believers-boon", { ...context, abilities: { wisdom: 12 } }), false);
  assert.equal(check("believers-hands", context), false);
  assert.equal(check("believers-hands", { ...context, selectedIds: ["believers-boon"] }), true);
  assert.equal(check("believers-hands", { ...context, alignment: "neutral-good", selectedIds: ["believers-boon"] }), false);
  assert.equal(check("divine-communion", { ...context, deityAlignment: "neutral-good" }), false);
  assert.equal(check("divine-communion", context), true);
  assert.equal(check("deific-obedience", context), false);
  assert.equal(check("deific-obedience", { ...context, skillRanks: { "Knowledge (religion)": 3 } }), true);
  assert.equal(check("hymn-singer", { ...context, featureIds: ["bardic-performance"] }), true);
  assert.equal(check("hymn-singer", { ...context, deityAlignment: "lawful-evil", featureIds: ["bardic-performance"] }), false);
  assert.equal(check("divination-guide", context), false);
});

test("alternative exact worship phrasing and alignment conditions preserve the named deity", () => {
  for (const [id, deityId] of [
    ["glorious-blaze", "deity-sarenrae"], ["iomedaean-sword-oath", "deity-iomedae"],
    ["lamashtus-mark", "deity-lamashtu"], ["sacred-pyromania", "deity-sarenrae"],
    ["shade-of-the-uskwood", "deity-zon-kuthon"],
  ]) {
    const rules = prerequisites(id);
    assert.deepEqual(rules.find((rule) => rule.type === "deity"), { type: "deity", id: deityId });
    assert.deepEqual(validatePrerequisites(rules), []);
  }
  assert.equal(check("shade-of-the-uskwood", { deityId: "deity-zon-kuthon", alignment: "neutral-evil" }), true);
  assert.equal(check("shade-of-the-uskwood", { deityId: "deity-zon-kuthon", alignment: "lawful-evil" }), false);
  assert.equal(check("shade-of-the-uskwood", { deityId: "deity-norgorber", alignment: "neutral-evil" }), false);
  assert.equal(check("secret-of-steel-shattering-spirit", { alignment: "lawful-neutral", baseAttackBonus: 6, selectedIds: ["improved-unarmed-strike"] }), true);
  assert.equal(data.optionGroups.find((group) => group.id === "kraken-caller-deity").options[0].alignment, "chaotic-neutral");
});
