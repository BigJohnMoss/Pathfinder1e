import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { characterCombatStats, combatSizeModifier } from "../packages/engine/src/index.js";

test("combat size adjusts AC, attacks, and maneuvers independently of base attack bonus", async () => {
  const fighter = JSON.parse(await readFile(new URL("../packages/data/src/classes/fighter.json", import.meta.url), "utf8"));
  const scores = { strength: 16, dexterity: 14, constitution: 10, intelligence: 10, wisdom: 10, charisma: 10 };
  const medium = characterCombatStats(fighter, 4, scores);
  const small = characterCombatStats(fighter, 4, scores, "Small");
  const tiny = characterCombatStats(fighter, 4, scores, "tiny");
  const large = characterCombatStats(fighter, 4, scores, "large");
  const slowHuge = characterCombatStats(fighter, 4, { ...scores, dexterity: 8 }, "huge");

  assert.deepEqual(["fine", "diminutive", "tiny", "small", "medium", "large", "huge", "gargantuan", "colossal"].map(combatSizeModifier), [8, 4, 2, 1, 0, -1, -2, -4, -8]);
  assert.equal(small.baseAttackBonus, medium.baseAttackBonus);
  assert.deepEqual(medium.armorClass, { normal: 12, touch: 12, flatFooted: 10 });
  assert.deepEqual(small.armorClass, { normal: 13, touch: 13, flatFooted: 11 });
  assert.equal(small.combatManeuverBonus, 6);
  assert.equal(small.combatManeuverDefense, 18);
  assert.equal(tiny.combatManeuverBonus, 4);
  assert.equal(tiny.combatManeuverDefense, 17);
  assert.deepEqual(large.armorClass, { normal: 11, touch: 11, flatFooted: 9 });
  assert.equal(large.combatManeuverBonus, 8);
  assert.equal(large.combatManeuverDefense, 20);
  assert.deepEqual(slowHuge.armorClass, { normal: 7, touch: 7, flatFooted: 7 });
});
