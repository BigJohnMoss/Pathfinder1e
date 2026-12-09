import test from "node:test";
import assert from "node:assert/strict";
import { characterLandSpeed, hasteMovementBonus } from "../packages/engine/src/index.js";

const speed = (base, armor = "none", load = "light", options = {}, lameLevel = 0) =>
  characterLandSpeed(base, armor, load, [], {}, lameLevel, { ...options, haste: true });

test("Haste adds up to 30 ft. without doubling more than an existing speed", () => {
  assert.deepEqual([0, 15, 20, 25, 30, 60].map(hasteMovementBonus), [0, 15, 20, 25, 30, 30]);
  assert.equal(speed(0).speed, 0);
});

test("Haste uses the pre-equipment speed and respects speed penalties and immobility from load", () => {
  assert.equal(speed(30).speed, 60);
  assert.equal(speed(30, "medium").speed, 40);
  assert.equal(speed(30, "none", "heavy").speed, 40);
  assert.equal(speed(20, "medium", "light", { ignoreArmorAndLoadReduction: true }).speed, 40);
  assert.equal(speed(30, "none", "overloaded").speed, 0);
  assert.equal(speed(30, "none", "light", {}, 1).speed, 40);
  assert.equal(speed(30, "none", "light", { situationalBeforeReductionBonus: { bonus: 10, source: "Sprinter" } }, 1).speed, 50);
});

test("Haste replaces only a smaller enhancement bonus and stacks with separate speed bonuses", () => {
  const enhancement = (bonus) => ({ bonus, source: "Monk Fast Movement" });
  const result = speed(30, "none", "light", { enhancement: enhancement(10) });
  assert.equal(result.speed, 60);
  assert.deepEqual(result.adjustments.map(({ source, bonus }) => [source, bonus]), [["Haste", 30]]);
  for (const bonus of [30, 60]) {
    const result = speed(30, "none", "light", { enhancement: enhancement(bonus) });
    assert.equal(result.speed, 30 + bonus);
    assert.deepEqual(result.adjustments.map(({ source, bonus }) => [source, bonus]), [["Monk Fast Movement", bonus]]);
  }
  assert.equal(speed(30, "none", "light", { beforeReductionBonus: { bonus: 20, source: "Ki speed" } }).speed, 80);
});
