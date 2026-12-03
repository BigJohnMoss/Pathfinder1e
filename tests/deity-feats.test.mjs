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
