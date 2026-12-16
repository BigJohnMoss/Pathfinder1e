import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeCharacterDraft } from "../packages/engine/src/index.js";
import { resolveStabilizationCheck, updateStabilization } from "../packages/engine/src/stabilization.js";

const check = { hp: -3, constitution: 14, modifier: 2 };
const force = (die) => () => (die - 0.5) / 20;

test("stabilization uses Constitution and negative HP; failure loses exactly one HP", () => {
  const pass = resolveStabilizationCheck(check, force(11));
  assert.equal(pass.roll.total, 10);
  assert.equal(pass.stable, true);
  assert.equal(pass.hp, -3);
  const fail = resolveStabilizationCheck(check, force(10));
  assert.equal(fail.roll.total, 9);
  assert.equal(fail.stable, false);
  assert.equal(fail.hp, -4);
  const one = resolveStabilizationCheck({ hp: -1, constitution: 30, modifier: 10 }, force(1));
  assert.equal(one.stable, true, "natural 1 is not an automatic failure on this ability check");
});

test("natural 20 succeeds except during continuous damage, and threshold excludes another check", () => {
  const last = { ...check, hp: -13 };
  const natural = resolveStabilizationCheck(last, force(20));
  assert.equal(natural.roll.total, 9);
  assert.equal(natural.stable, true);
  assert.equal(natural.hp, -13);
  assert.deepEqual(resolveStabilizationCheck({ ...last, continuousDamage: true }, () => {
    throw new Error("continuous damage must not roll a die");
  }), { roll: null, stable: false, hp: -14, reachedDeathThreshold: true });
  for (const hp of [-15, -14, 0, 1]) assert.equal(resolveStabilizationCheck({ ...last, hp }, force(20)), null);
});

test("actual healing stabilizes; manual changes and fresh lethal loss do not", () => {
  const update = (previousHp, nextHp, change, stable = false) => updateStabilization({ previousHp, nextHp, change, stable, constitution: 14 });
  assert.equal(update(-3, -1, "healing"), true);
  assert.equal(update(-3, 0, "healing"), false, "no below-zero status at 0 HP");
  assert.equal(update(-3, -3, "healing"), false, "no actual healing");
  assert.equal(update(-3, -3, "damage", true), true, "no actual lethal HP damage");
  assert.equal(update(-3, -4, "damage", true), false);
  assert.equal(update(-3, -1, "manual"), false);
  assert.equal(update(-14, -12, "healing"), false, "ordinary healing is not resurrection");
});

test("only explicit stabilization below zero is persisted; old negative saves remain unmarked", () => {
  const draft = { classId: "fighter", ancestryId: "human", level: 1, currentHitPoints: -3, baseAbilities: { strength: 10, dexterity: 12, constitution: 14, intelligence: 10, wisdom: 10, charisma: 10 } };
  assert.equal(normalizeCharacterDraft(draft).stabilizedBelowZero, undefined);
  assert.equal(normalizeCharacterDraft({ ...draft, stabilizedBelowZero: true }).stabilizedBelowZero, true);
  assert.equal(normalizeCharacterDraft({ ...draft, stabilizedBelowZero: "true" }).stabilizedBelowZero, undefined);
  assert.equal(normalizeCharacterDraft({ ...draft, currentHitPoints: 0, stabilizedBelowZero: true }).stabilizedBelowZero, undefined);
});

test("save normalization retains only explicit regeneration suppression flags", () => {
  const draft = { classId: "paladin", ancestryId: "human", level: 20, currentHitPoints: -3, nonlethalDamage: 7,
    baseAbilities: { strength: 10, dexterity: 12, constitution: 14, intelligence: 10, wisdom: 10, charisma: 10 } };
  assert.equal(normalizeCharacterDraft(draft).regenerationSuppression, undefined);
  const loaded = normalizeCharacterDraft({ ...draft, regenerationSuppression: { currentRound: true, nextRound: true } });
  assert.deepEqual(loaded.regenerationSuppression, { currentRound: true, nextRound: true });
  assert.equal(loaded.nonlethalDamage, 7);
  assert.deepEqual(normalizeCharacterDraft({ ...draft, regenerationSuppression: { currentRound: "true", nextRound: true, unrelated: true } }).regenerationSuppression, { nextRound: true });
});
