import test from "node:test";
import assert from "node:assert/strict";
import { confirmCriticalThreat, parseCriticalThreatRange, parseDiceExpression, resolveAttackRoll, rollD20Check, rollDice, rollDiceExpression } from "../packages/engine/src/index.js";

test("rolls bounded dice and applies modifiers", () => {
  assert.deepEqual(rollDice(3, 6, 2, () => 0.5), {
    count: 3, sides: 6, modifier: 2, rolls: [4, 4, 4], subtotal: 12, total: 14,
  });
});

test("parses common damage expressions and adds an external modifier", () => {
  assert.deepEqual(parseDiceExpression("2d8 + 3"), { count: 2, sides: 8, modifier: 3 });
  assert.equal(rollDiceExpression("1d6-1", 2, () => 0).total, 2);
  assert.throws(() => parseDiceExpression("fireball"), /must look like/);
});

test("labels natural d20 results without discarding the calculated total", () => {
  assert.deepEqual(rollD20Check(7, () => 0), {
    count: 1, sides: 20, modifier: 7, rolls: [1], subtotal: 1, total: 8, natural: 1, outcome: "natural-1",
  });
  assert.equal(rollD20Check(-2, () => 0.999).outcome, "natural-20");
});

test("rejects unsafe dice sizes and modifiers", () => {
  assert.throws(() => rollDice(0, 6), /Dice count/);
  assert.throws(() => rollDice(1, 1), /Die sides/);
  assert.throws(() => rollDice(1, 20, 1000), /Modifier/);
});

test("resolves attacks against Armor Class and weapon threat ranges", () => {
  const roll = (natural, total = natural) => ({ natural, total, count: 1, sides: 20, modifier: total - natural, rolls: [natural], subtotal: natural, outcome: "normal" });
  assert.deepEqual(parseCriticalThreatRange("19-20/x2"), { minimum: 19, multiplier: 2 });
  assert.deepEqual(parseCriticalThreatRange("×3"), { minimum: 20, multiplier: 3 });
  assert.deepEqual(parseCriticalThreatRange("x4"), { minimum: 20, multiplier: 4 });
  assert.equal(resolveAttackRoll(roll(20), 30, "×3").criticalMultiplier, 3);
  assert.equal(resolveAttackRoll(roll(10, 17), 18).hit, false);
  assert.equal(resolveAttackRoll(roll(12, 18), 18).hit, true);
  assert.equal(resolveAttackRoll(roll(1, 30), 10).hit, false);
  assert.equal(resolveAttackRoll(roll(20, 18), 30).hit, true);
  assert.equal(resolveAttackRoll(roll(19, 24), 20, "19-20/x2").criticalThreat, true);
  assert.throws(() => resolveAttackRoll(roll(10), 0), /Armor Class/);
});

test("confirms only threatened critical hits against the same Armor Class", () => {
  const roll = (natural, total = natural) => ({ natural, total, count: 1, sides: 20, modifier: total - natural, rolls: [natural], subtotal: natural, outcome: "normal" });
  const ordinaryHit = resolveAttackRoll(roll(14, 20), 18, "19-20/x2");
  assert.deepEqual(confirmCriticalThreat(ordinaryHit, roll(20, 25)), { attempted: false, confirmed: false, confirmation: null });
  const threat = resolveAttackRoll(roll(19, 24), 18, "19-20/x2");
  assert.equal(confirmCriticalThreat(threat, roll(8, 13)).confirmed, false);
  assert.equal(confirmCriticalThreat(threat, roll(12, 18)).confirmed, true);
  assert.equal(confirmCriticalThreat(threat, roll(20, 15)).confirmed, true);
});
