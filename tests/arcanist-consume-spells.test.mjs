import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { spellcastingProgression } from "../packages/engine/src/index.js";
import { consumeArcanistSlot } from "../packages/engine/src/arcanist-consume-spells.js";
import { apgClassResourceMaximums, normalizeClassResourcesByClass } from "../packages/engine/src/apg-class-resources.js";

const before = { level: 3, slotsAvailable: 2, usesSpent: 0, dailyLimit: 2, reservoirPoints: 6, reservoirMaximum: 9 };
test("Consume Spells spends a daily use and gains reservoir points equal to the slot level, capped at maximum", () => {
  assert.deepEqual(consumeArcanistSlot(before), { reservoirPoints: 9, pointsGained: 3, usesSpent: 1 });
  assert.deepEqual(consumeArcanistSlot({ ...before, reservoirPoints: 8 }), { reservoirPoints: 9, pointsGained: 1, usesSpent: 1 });
  assert.deepEqual(consumeArcanistSlot({ ...before, reservoirPoints: 9 }), { reservoirPoints: 9, pointsGained: 0, usesSpent: 1 });
  assert.deepEqual(consumeArcanistSlot({ ...before, level: 1 }), { reservoirPoints: 7, pointsGained: 1, usesSpent: 1 });
});
test("Consume Spells refuses cantrips, unavailable slots, and spent daily uses", () => {
  for (const patch of [{ level: 0 }, { level: 1.5 }, { level: 10 }, { slotsAvailable: 0 }, { usesSpent: 2 }]) {
    assert.equal(consumeArcanistSlot({ ...before, ...patch }), null);
  }
});
test("Consume Spells has a minimum of one daily use and normalizes as an Arcanist resource", () => {
  assert.equal(apgClassResourceMaximums("arcanist", 6, { charisma: -1 }).consumeSpells, 1);
  assert.equal(apgClassResourceMaximums("arcanist", 6, { charisma: 3 }).consumeSpells, 3);
  assert.deepEqual(normalizeClassResourcesByClass({ arcanist: { consumeSpells: 2 } }, [
    { classId: "wizard", level: 1 }, { classId: "arcanist", level: 6 },
  ], { charisma: 2 }), { arcanist: { consumeSpells: 2 } });
});

test("Arcanist Intelligence bonus slots only exist at unlocked spell levels", async () => {
  const arcanist = JSON.parse(await readFile(new URL("../packages/data/src/classes/arcanist.json", import.meta.url), "utf8"));
  const atLevel = (level, abilityScore = 18) => spellcastingProgression(arcanist, level, { abilityScore });
  assert.deepEqual(atLevel(1).slots.map(({ level, count }) => [level, count]), [[1, 3]]);
  assert.deepEqual(atLevel(5).slots.map(({ level, count }) => [level, count]), [[1, 5], [2, 4]]);
  assert.deepEqual(atLevel(6).slots.find(({ level }) => level === 3), { level: 3, base: 2, bonus: 1, count: 3 });
  assert.deepEqual(atLevel(6).prepared.find(({ level }) => level === 3), { level: 3, count: 1 });
  for (const [index, unlock] of [1, 4, 6, 8, 10, 12, 14, 16, 18].entries()) {
    const spellLevel = index + 1;
    if (unlock > 1) assert.equal(atLevel(unlock - 1, 30).slots.some(({ level }) => level === spellLevel), false);
    assert.ok(atLevel(unlock, 30).slots.some(({ level, bonus }) => level === spellLevel && bonus > 0));
  }
});
