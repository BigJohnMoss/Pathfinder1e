import assert from "node:assert/strict";
import test from "node:test";
import spells from "../generated/pf1e-spells.mjs";
import printedSpellIds from "../packages/data/src/primal-warden-spells.json" with { type: "json" };

test("the printed Primal Warden pool has a unique, available spell for each possible roll", () => {
  const expected = { 2: 47, 3: 46, 4: 41, 5: 30, 6: 22, 7: 22, 8: 18, 9: 14 };
  const registeredSpells = new Set(spells.map(({ id }) => id));
  assert.deepEqual(Object.keys(printedSpellIds), Object.keys(expected));
  for (const [level, ids] of Object.entries(printedSpellIds)) {
    assert.equal(ids.length, expected[level]);
    assert.equal(new Set(ids).size, expected[level]);
    for (const id of ids) assert.ok(registeredSpells.has(id), `Missing ${id} in spell level ${level}`);
  }
});
