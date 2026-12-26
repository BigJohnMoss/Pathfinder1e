import test from "node:test";
import assert from "node:assert/strict";
import { shamanLifeSpirit } from "../packages/engine/src/shaman-life-spirit.js";

test("Life spirit scales channel energy and gates its greater and true powers by bond", () => {
  const primary = { primary: "shaman-spirit-life" };
  const wandering = { wandering: "shaman-spirit-life" };
  assert.equal(shamanLifeSpirit(wandering, 3, 2), undefined);
  assert.deepEqual(shamanLifeSpirit(primary, 7, 2), { dice: 4, saveDC: 15, usesPerDay: 3, healBonus: 0, quickHealingUses: 0 });
  assert.equal(shamanLifeSpirit(primary, 8, 2).healBonus, 4);
  assert.equal(shamanLifeSpirit(wandering, 11, 2).healBonus, 0);
  assert.equal(shamanLifeSpirit(wandering, 12, 2).healBonus, 4);
  assert.equal(shamanLifeSpirit(primary, 16, 2).quickHealingUses, 2);
  assert.equal(shamanLifeSpirit(wandering, 19, 2).quickHealingUses, 0);
  assert.equal(shamanLifeSpirit(wandering, 20, 2).quickHealingUses, 2);
  assert.equal(shamanLifeSpirit(primary, 20, -2).usesPerDay, 0);
  const resonance = { ...wandering, suppressWanderingAbility: true };
  assert.equal(shamanLifeSpirit(resonance, 11, 2), undefined);
  const greater = shamanLifeSpirit(resonance, 12, 2);
  assert.equal(greater.usesPerDay, 0);
  assert.equal(greater.healBonus, 4);
  assert.equal(shamanLifeSpirit(resonance, 20, 2).quickHealingUses, 2);
});
