import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeCharacterDraft } from "../packages/engine/src/index.js";

test("drafts preserve signed integer current HP without making temporary HP or nonlethal damage signed", () => {
  const draft = {
    classId: "fighter", ancestryId: "human", level: 1,
    baseAbilities: { strength: 10, dexterity: 12, constitution: 12, intelligence: 10, wisdom: 10, charisma: 10 },
    temporaryHitPoints: -2, nonlethalDamage: -4,
  };
  for (const [currentHitPoints, expected] of [[-3, -3], [0, 0], [8, 8], [-10000, -9999], [10000, 9999], [null, null], [-1.5, null]]) {
    const saved = normalizeCharacterDraft(JSON.parse(JSON.stringify({ ...draft, currentHitPoints })));
    assert.equal(saved.currentHitPoints, expected);
    assert.equal(saved.temporaryHitPoints, 0);
    assert.equal(saved.nonlethalDamage, 0);
  }
});
