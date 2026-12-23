import test from "node:test";
import assert from "node:assert/strict";
import { validatePrerequisites } from "../packages/data/src/validation.js";
import { normalizeCharacterDraft, prerequisitesMet } from "../packages/engine/src/index.js";
import data from "../generated/pf1e-data.mjs";

test("the selectable deity feats require their specific published deity, not a class", () => {
  for (const [id, deityId, wrongDeity] of [
    ["potion-glutton", "deity-urgathoa", "deity-gozreh"],
    ["wave-master", "deity-gozreh", "deity-urgathoa"],
  ]) {
    const { prerequisites } = data.feats.find((feat) => feat.id === id);
    assert.deepEqual(prerequisites, [{ type: "deity", id: deityId }]);
    assert.deepEqual(validatePrerequisites(prerequisites), []);
    assert.equal(prerequisitesMet(prerequisites, {}), false);
    assert.equal(prerequisitesMet(prerequisites, { classId: "cleric", deityId: wrongDeity }), false);
    assert.equal(prerequisitesMet(prerequisites, { classId: "fighter", deityId }), true);
  }
  assert.notDeepEqual(validatePrerequisites([{ type: "deity", id: "urgathoa" }]), []);
});

test("character drafts preserve a valid worship choice and accept legacy saves", () => {
  const draft = { classId: "fighter", level: 1, baseAbilities: {
    strength: 10, dexterity: 10, constitution: 10, intelligence: 10, wisdom: 10, charisma: 10,
  } };
  assert.equal(normalizeCharacterDraft(draft).worshippedDeityId, undefined);
  assert.equal(normalizeCharacterDraft({ ...draft, worshippedDeityId: "deity-gozreh" }).worshippedDeityId, "deity-gozreh");
  assert.equal(normalizeCharacterDraft({ ...draft, worshippedDeityId: "arbitrary ID" }).worshippedDeityId, undefined);
});

const feat = (id) => ({ type: "feat", id });
const weaponFocus = (weapon) => ({ type: "choice-value", featId: "weapon-focus", key: "weapon", value: weapon });
const classLevel = (classId, minimum) => ({ type: "class-level", classId, minimum });
const worshipCases = [
  ["measured-response", "abadar", [{ type: "bab", minimum: 1 }],
    { baseAttackBonus: 1 }, [{ baseAttackBonus: 0 }]],
  ["devilish-pride", "asmodeus", [feat("iron-will")],
    { selectedIds: ["iron-will"] }, [{ selectedIds: [] }]],
  ["butterflys-sting", "desna", [feat("combat-expertise")],
    { selectedIds: ["combat-expertise"] }, [{ selectedIds: [] }]],
  ["to-the-last", "gorum", [feat("diehard"), feat("endurance")],
    { selectedIds: ["diehard", "endurance"] }, [{ selectedIds: ["diehard"] }, { selectedIds: ["endurance"] }]],
  ["steady-engagement", "irori", [feat("combat-reflexes"), feat("stand-still")],
    { selectedIds: ["combat-reflexes", "stand-still"] }, [{ selectedIds: ["combat-reflexes"] }, { selectedIds: ["stand-still"] }]],
  ["breaker-of-barriers", "rovagug", [{ type: "ability", key: "strength", minimum: 17 }],
    { abilities: { strength: 17 } }, [{ abilities: { strength: 16 } }]],
  ["merciless-rush", "rovagug", [feat("improved-bull-rush")],
    { selectedIds: ["improved-bull-rush"] }, [{ selectedIds: [] }]],
  ["squash-flat", "rovagug", [feat("improved-bull-rush"), feat("merciless-rush")],
    { selectedIds: ["improved-bull-rush", "merciless-rush"] }, [{ selectedIds: ["improved-bull-rush"] }, { selectedIds: ["merciless-rush"] }]],
  ["disciple-of-the-sword", "iomedae", [feat("weapon-focus"), weaponFocus("longsword"), {
    type: "any", prerequisites: [classLevel("cleric", 4), classLevel("inquisitor", 4)],
  }],
    { classLevels: { cleric: 4 }, selectedIds: ["weapon-focus"], selectedFeatChoices: { "weapon-focus": "Longsword" } },
    [{ classLevels: { cleric: 3, inquisitor: 3 } }, { classLevels: { fighter: 4 } }, { selectedIds: [] }, { selectedFeatChoices: { "weapon-focus": "Scimitar" } }]],
  ["sun-striker", "sarenrae", [feat("critical-focus"), feat("weapon-focus"), weaponFocus("scimitar"), { type: "level", minimum: 7 }],
    { classLevel: 9, selectedIds: ["critical-focus", "weapon-focus"], selectedFeatChoices: { "weapon-focus": "Scimitar" } },
    [{ classLevel: 6 }, { selectedIds: ["critical-focus"] }, { selectedIds: ["weapon-focus"] }, { selectedFeatChoices: { "weapon-focus": "Longsword" } }]],
];

for (const [id, deity, otherPrerequisites, context, incompleteContexts] of worshipCases) {
  test(`${id} requires its named worship and every other printed prerequisite`, () => {
    const deityId = `deity-${deity}`;
    const { prerequisites } = data.feats.find((entry) => entry.id === id);
    assert.deepEqual(prerequisites, [...otherPrerequisites, { type: "deity", id: deityId }]);
    assert.deepEqual(validatePrerequisites(prerequisites), []);
    assert.ok(data.optionGroups.find((group) => group.id === "cleric-deities").options.some((option) => option.id === deityId));
    assert.equal(prerequisitesMet(prerequisites, context), false, "missing deity");
    assert.equal(prerequisitesMet(prerequisites, { ...context, deityId: "deity-gozreh" }), false, "wrong deity");
    assert.equal(prerequisitesMet(prerequisites, { ...context, deityId }), true, "all requirements");
    for (const incomplete of incompleteContexts) {
      assert.equal(prerequisitesMet(prerequisites, { ...context, ...incomplete, deityId }), false, JSON.stringify(incomplete));
    }
    if (id === "disciple-of-the-sword") {
      assert.equal(prerequisitesMet(prerequisites, { ...context, classLevels: { inquisitor: 4 }, deityId }), true);
    }
  });
}

const additionalWorshipCases = [
  ["deity-abadar", ["divine-dignity", "perfect-casting"]],
  ["deity-asmodeus", ["conversion-channel", "diabolical-negotiator", "firebrand-feat", "verify"]],
  ["deity-calistria", ["bloody-vengeance", "curse-of-vengeance", "seductive-channel", "trick-spell", "wasp-familiar"]],
  ["deity-cayden-cailean", ["bravery-in-action", "courage-in-a-bottle", "drunken-brawler", "drunken-gods-blessings", "liberation-channel", "unbound-bravery", "undaunted-bravery"]],
  ["deity-desna", ["guided-star", "trailblazing-channel"]],
  ["deity-erastil", ["erastils-blessing", "nimble-natural-summons", "saviors-arrow", "thicket-channel"]],
  ["deity-gorum", ["channel-viciousness", "ironbound-master"]],
  ["deity-gozreh", ["channel-endurance", "riptide-attack"]],
  ["deity-iomedae", ["hands-of-valor", "protective-channel"]],
  ["deity-irori", ["ki-channel", "master-of-knowledge"]],
  ["deity-lamashtu", ["destroy-identity", "fearsome-finish", "nightmare-scars"]],
  ["deity-nethys", ["arcane-insight", "forceful-channel", "magical-epiphany"]],
  ["deity-norgorber", ["poisoners-channel", "reject-poison", "shadow-dodge"]],
  ["deity-pharasma", ["eerie-sense", "fateful-channel", "messenger-of-fate"]],
  ["deity-rovagug", ["oath-of-the-unbound"]],
  ["deity-sarenrae", ["bestow-hope", "dawns-blessing", "glorious-heat"]],
  ["deity-shelyn", ["bladed-brush", "clarifying-channel", "divine-expression", "persuasive-performer"]],
  ["deity-torag", ["blessed-hammer", "steelskin-channel", "stone-strider"]],
  ["deity-urgathoa", ["bolster-undead", "shatter-resolve"]],
  ["deity-zon-kuthon", ["bloodletting", "cruelty", "flagellant", "welcome-pain"]],
];

test("all exact named worship clauses for the selectable deities use structured prerequisites", () => {
  for (const [deityId, featIds] of additionalWorshipCases) {
    for (const id of featIds) {
      const entry = data.feats.find((feat) => feat.id === id);
      assert.ok(entry, id);
      const gate = entry.prerequisites.find((prerequisite) => prerequisite.type === "deity");
      assert.deepEqual(gate, { type: "deity", id: deityId }, id);
      assert.deepEqual(validatePrerequisites(entry.prerequisites), [], id);
      assert.equal(prerequisitesMet([gate], {}), false, id);
      assert.equal(prerequisitesMet([gate], { deityId: "deity-invalid" }), false, id);
      assert.equal(prerequisitesMet([gate], { deityId, classId: "fighter" }), true, id);
      assert.equal(prerequisitesMet(entry.prerequisites, { deityId: "deity-invalid" }), false, id);
    }
  }
});

test("representative additional worship feats retain their other eligibility rules", () => {
  const check = (id, context) => prerequisitesMet(data.feats.find((feat) => feat.id === id).prerequisites, context);

  assert.equal(check("bloodletting", { deityId: "deity-zon-kuthon" }), true);
  assert.equal(check("bloodletting", { deityId: "deity-abadar" }), false);
  assert.equal(check("bladed-brush", {
    deityId: "deity-shelyn", selectedIds: ["weapon-focus"], selectedFeatChoices: { "weapon-focus": "Glaive" },
  }), true);
  assert.equal(check("bladed-brush", {
    deityId: "deity-shelyn", selectedIds: ["weapon-focus"], selectedFeatChoices: { "weapon-focus": "Longsword" },
  }), false);
  assert.equal(check("flagellant", { deityId: "deity-zon-kuthon", classLevel: 6, selectedIds: ["endurance"] }), false);
  assert.equal(check("flagellant", { deityId: "deity-zon-kuthon", classLevel: 7, selectedIds: ["endurance"] }), true);

  const channel = data.feats.find(({ id }) => id === "channel-endurance");
  assert.deepEqual(channel.prerequisites, [
    { type: "rule", description: "Channel positive energy 3d6" },
    { type: "deity", id: "deity-gozreh" },
  ]);
  assert.equal(check("channel-endurance", { deityId: "deity-gozreh" }), false);
  assert.ok(data.feats.find(({ id }) => id === "beacon-of-hope").prerequisites.some(
    ({ type, description }) => type === "rule" && description === "worshiper of Milani",
  ));
});
