import assert from "node:assert/strict";
import test from "node:test";

import {
  advanceRemedyDay, remedyCapacity, remedyInventory, remedyRecipientKey, resolveRemedy, storeRemedyInventory,
} from "../packages/engine/src/witch-herb-lore.js";

test("Herbal remedy supply carries set-aside remedies against the Witch's current capacity", () => {
  assert.equal(remedyCapacity(-4), 1);
  assert.equal(remedyCapacity(3), 6);
  assert.deepEqual(remedyInventory({}, 5), { held: 0, away: 0 });
  const stock = storeRemedyInventory({}, { held: 2, away: 2 });
  assert.deepEqual(remedyInventory(stock, 5), { held: 2, away: 2 });
  assert.deepEqual(remedyInventory(stock, 3), { held: 1, away: 2 });
  assert.deepEqual(remedyInventory(stock, 1), { held: 0, away: 1 });
  const ally = remedyRecipientKey(" MARSH   Warden ");
  const self = remedyRecipientKey("", true);
  assert.equal(ally, remedyRecipientKey("marsh warden"));
  assert.notEqual(self, remedyRecipientKey("self"));
  assert.deepEqual(advanceRemedyDay({ ...stock, [ally]: "Marsh Warden", [self]: "Self" }), stock);
});

test("Herbal remedies distinguish failed checks, suppression, and the ten-point level-10 threshold", () => {
  const ordinary = { witchLevel: 4, kind: "poison", allowsSave: true, permanent: false, total: 15, dc: 15 };
  assert.equal(resolveRemedy({ ...ordinary, total: 14 }), "failed");
  assert.equal(resolveRemedy(ordinary), "suppressed");
  assert.equal(resolveRemedy({ ...ordinary, total: 40 }), "suppressed");
  assert.equal(resolveRemedy({ ...ordinary, witchLevel: 10, total: 24 }), "suppressed");
  assert.equal(resolveRemedy({ ...ordinary, witchLevel: 10, total: 25 }), "removed");
  assert.equal(resolveRemedy({ ...ordinary, kind: "disease", total: 40, allowsSave: false }), "ineffective");
  const permanent = { ...ordinary, kind: "condition", allowsSave: false, permanent: true, total: 35, dc: 25 };
  assert.equal(resolveRemedy(permanent), "permanent");
  assert.equal(resolveRemedy({ ...permanent, permanent: false }), "removed");
  assert.equal(resolveRemedy({ ...permanent, witchLevel: 10, total: 34 }), "permanent");
  assert.equal(resolveRemedy({ ...permanent, witchLevel: 10 }), "removed");
});
