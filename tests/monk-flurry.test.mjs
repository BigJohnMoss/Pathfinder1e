import assert from "node:assert/strict";
import test from "node:test";
import { monkFlurryAttackOffsets } from "../packages/engine/src/index.js";

test("Core Monk flurry combines full-BAB iteratives with Monk-level extra attacks", () => {
  assert.deepEqual(monkFlurryAttackOffsets(1, 1), [-2, -2]);
  assert.deepEqual(monkFlurryAttackOffsets(1, 6), [-2, -2, -7]);
  assert.deepEqual(monkFlurryAttackOffsets(7, 7), [-2, -2, -7]);
  assert.deepEqual(monkFlurryAttackOffsets(8, 8), [-2, -2, -7, -7]);
  assert.deepEqual(monkFlurryAttackOffsets(15, 15), [-2, -2, -7, -7, -12, -12]);
  assert.deepEqual(monkFlurryAttackOffsets(16, 16, true), [-2, -2, -2, -7, -7, -12, -12, -17]);
});

test("Haste adds a highest-bonus attack to Core Monk flurry independently of ki", () => {
  assert.deepEqual(monkFlurryAttackOffsets(8, 8, false, false), [-2, -2, -7, -7]);
  assert.deepEqual(monkFlurryAttackOffsets(8, 8, true, false), [-2, -2, -2, -7, -7]);
  assert.deepEqual(monkFlurryAttackOffsets(8, 8, false, true), [-2, -2, -2, -7, -7]);
  assert.deepEqual(monkFlurryAttackOffsets(8, 8, true, true), [-2, -2, -2, -2, -7, -7]);
});
