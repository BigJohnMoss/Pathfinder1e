import test from "node:test";
import assert from "node:assert/strict";
import { singleWeaponFullAttack } from "../packages/engine/src/full-attack.js";

const offsets = (bonus, options) => singleWeaponFullAttack(bonus, options).map(({ offset }) => offset);
test("single-weapon iteratives follow the four BAB brackets in descending order", () => {
  for (const [bab, expected] of [[0, [0]], [5, [0]], [6, [0, -5]], [10, [0, -5]], [11, [0, -5, -10]], [15, [0, -5, -10]], [16, [0, -5, -10, -15]], [20, [0, -5, -10, -15]]])
    assert.deepEqual(offsets(bab), expected);
});
test("Haste and Speed grant only one extra strike at the highest bonus, even below BAB 6", () => {
  assert.deepEqual(offsets(1, { hasted: true }), [0, 0]);
  assert.deepEqual(offsets(6, { hasted: true, speedWeapon: true }), [0, 0, -5]);
  assert.deepEqual(offsets(6, { speedWeapon: true }), [0, 0, -5]);
  assert.deepEqual(singleWeaponFullAttack(6, { hasted: true }).map(({ id }) => id), ["base", "extra", "iterative-5"]);
});
