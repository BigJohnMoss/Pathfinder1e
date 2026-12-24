import assert from "node:assert/strict";
import test from "node:test";
import { resolveAttackConcealment } from "../packages/engine/src/attack-concealment.js";

test("concealment separates attack miss chance from permission to roll precision damage", () => {
  assert.deepEqual(resolveAttackConcealment("partial", { melee: true }), {
    missChance: 20, reroll: false, allowsPrecision: false,
  });
  assert.deepEqual(resolveAttackConcealment("partial", { melee: true, feats: ["blind-fight", "shadow-strike"] }), {
    missChance: 20, reroll: true, allowsPrecision: true,
  });
  assert.deepEqual(resolveAttackConcealment("total", { melee: true, feats: ["shadow-strike"] }), {
    missChance: 50, reroll: false, allowsPrecision: false,
  });
  assert.deepEqual(resolveAttackConcealment("total", {
    melee: true, feats: ["improved-blind-fight"], precisionThroughTotal: true,
  }), { missChance: 50, reroll: true, allowsPrecision: true });
  assert.deepEqual(resolveAttackConcealment("partial", { melee: true, feats: ["improved-blind-fight"] }), {
    missChance: 0, reroll: false, allowsPrecision: false,
  });
  assert.deepEqual(resolveAttackConcealment("total", {
    melee: true, feats: ["greater-blind-fight"], precisionThroughTotal: true,
  }), { missChance: 20, reroll: true, allowsPrecision: true });
  assert.deepEqual(resolveAttackConcealment("total", {
    melee: false, feats: ["greater-blind-fight"], precisionThroughTotal: true,
  }), { missChance: 50, reroll: false, allowsPrecision: true });
  assert.deepEqual(resolveAttackConcealment("total", { melee: true, bypass: true }), {
    missChance: 0, reroll: false, allowsPrecision: true,
  });
});
