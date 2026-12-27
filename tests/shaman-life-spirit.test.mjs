import test from "node:test";
import assert from "node:assert/strict";
import { shamanLifeSpirit } from "../packages/engine/src/shaman-life-spirit.js";
import { normalizeShamanChoices, shamanSpirits, unswornAnimalBonusId, unswornBondsForPreparation, unswornPendingBondId, unswornSecondSpiritId, unswornWanderingSpiritId } from "../packages/engine/src/shaman-spirit-hexes.js";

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

test("an Unsworn Shaman grants Life spirit powers at the chosen bond's thresholds", () => {
  const shaman = { features: [
    { id: unswornWanderingSpiritId, level: 2 },
    { id: unswornSecondSpiritId, level: 6 },
    { id: unswornAnimalBonusId, level: 2 },
  ] };
  const first = { [unswornWanderingSpiritId]: "shaman-spirit-life" };
  const life = (level, choices) => shamanLifeSpirit(shamanSpirits(shaman, level, choices), level, 2);
  assert.equal(life(2, first).usesPerDay, 3);
  assert.equal(life(9, first).healBonus, 0);
  assert.equal(life(10, first).healBonus, 4);
  assert.equal(life(17, first).quickHealingUses, 0);
  assert.equal(life(18, first).quickHealingUses, 2);
  const second = {
    [unswornWanderingSpiritId]: "shaman-spirit-flame",
    [unswornSecondSpiritId]: "shaman-spirit-life",
    [unswornAnimalBonusId]: "shaman-spirit-life",
  };
  assert.equal(life(5, second), undefined);
  assert.equal(life(6, second).usesPerDay, 3);
  assert.equal(life(13, second).healBonus, 0);
  assert.equal(life(14, second).healBonus, 4);
  assert.equal(life(19, second).quickHealingUses, 0);
  assert.equal(life(20, second).quickHealingUses, 2);
  assert.deepEqual(normalizeShamanChoices(shaman, 5, second, []), { [unswornWanderingSpiritId]: "shaman-spirit-flame" });
  assert.deepEqual(normalizeShamanChoices(shaman, 6, { ...second, ...first }, []), {
    ...first,
    [unswornAnimalBonusId]: "shaman-spirit-life",
  });
});

test("preparing a new wandering bond removes conflicting and out-of-level choices", () => {
  const shaman = { features: [
    { id: unswornWanderingSpiritId, level: 2 },
    { id: unswornSecondSpiritId, level: 6 },
    { id: unswornAnimalBonusId, level: 2 },
  ] };
  const selections = {
    [unswornWanderingSpiritId]: "shaman-spirit-flame",
    [unswornSecondSpiritId]: "shaman-spirit-life",
    [unswornAnimalBonusId]: "shaman-spirit-flame",
    [unswornPendingBondId(unswornWanderingSpiritId)]: "shaman-spirit-life",
  };
  const current = normalizeShamanChoices(shaman, 6, selections, []);
  assert.deepEqual(current, selections);
  assert.equal(shamanSpirits(shaman, 6, current).wandering, "shaman-spirit-flame");
  assert.deepEqual(unswornBondsForPreparation(shaman, 6, current), { [unswornWanderingSpiritId]: "shaman-spirit-life" });
  assert.deepEqual(normalizeShamanChoices(shaman, 1, selections, []), {});
});
