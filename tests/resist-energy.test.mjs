import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeCharacterDraft } from "../packages/engine/src/index.js";
import { activeResistEnergy, deductResistEnergyMinutes, resistEnergyAtCasterLevel, resistEnergyTypes } from "../packages/engine/src/resist-energy.js";

test("Resist Energy scales at caster levels 7 and 11 and lasts 100 rounds per caster level", () => {
  for (const energy of resistEnergyTypes) {
    for (const [level, value] of [[1, 10], [3, 10], [6, 10], [7, 20], [10, 20], [11, 30], [20, 30]]) {
      assert.deepEqual(resistEnergyAtCasterLevel(level, energy), {
        resistEnergy: { energy, value }, roundsRemaining: 100 * level,
      });
    }
  }
  assert.equal(resistEnergyAtCasterLevel(3, "sonic", true).roundsRemaining, 600);
  assert.equal(resistEnergyAtCasterLevel(0, "acid"), undefined);
  assert.equal(resistEnergyAtCasterLevel(3, "physical"), undefined);
});

test("recasts keep independent timers; different energies coexist and only the strongest matching value applies", () => {
  const high = { resistEnergy: { energy: "acid", value: 30 }, roundsRemaining: 1 };
  const low = resistEnergyAtCasterLevel(3, "acid");
  const fire = resistEnergyAtCasterLevel(7, "fire");
  assert.deepEqual(activeResistEnergy([high, low]), { acid: 30 });
  assert.deepEqual(activeResistEnergy([{ ...high, roundsRemaining: 0 }, low]), { acid: 10 });
  assert.deepEqual(activeResistEnergy([low, fire]), { acid: 10, fire: 20 });
  assert.deepEqual(activeResistEnergy([low, { ...fire, roundsRemaining: 0 }]), { acid: 10 });
  assert.deepEqual(activeResistEnergy([{ ...low, roundsRemaining: 0 }]), {});
});

test("draft normalization keeps typed values and separate timers and rejects malformed resistance", () => {
  const effect = (id, fields = {}) => ({
    id, name: "Resist Energy (acid)", target: "self", bonus: 0, description: "Energy resistance",
    ...resistEnergyAtCasterLevel(11, "acid"), ...fields,
  });
  const effects = [
    effect("older", { roundsRemaining: 2 }),
    effect("newer", { ...resistEnergyAtCasterLevel(3, "acid") }),
    effect("invalid-energy", { resistEnergy: { energy: "physical", value: 30 } }),
    effect("invalid-value", { resistEnergy: { energy: "acid", value: 100 } }),
    effect("allies", { target: "allies" }),
  ];
  const draft = {
    classId: "cleric", ancestryId: "oread", level: 11,
    baseAbilities: { strength: 10, dexterity: 10, constitution: 12, intelligence: 10, wisdom: 18, charisma: 10 },
    activeEffects: effects,
  };
  const saved = normalizeCharacterDraft(JSON.parse(JSON.stringify(draft))).activeEffects;
  assert.deepEqual(saved.slice(0, 2), effects.slice(0, 2));
  assert.ok(saved.slice(2).every(({ resistEnergy }) => !resistEnergy));
});

test("deducting minutes ages only Resist Energy and keeps each cast's timer", () => {
  const stronger = { ...resistEnergyAtCasterLevel(7, "fire"), roundsRemaining: 200 };
  const weaker = { ...resistEnergyAtCasterLevel(3, "fire"), roundsRemaining: 210 };
  const haste = { name: "Haste", roundsRemaining: 5 };
  const effects = [stronger, weaker, haste];
  for (const invalid of [-1, 0, 1.5, Infinity, NaN, 10001]) {
    assert.equal(deductResistEnergyMinutes(effects, invalid), effects);
  }
  const elapsed = deductResistEnergyMinutes(effects, 20);
  assert.deepEqual(elapsed, [{ ...weaker, roundsRemaining: 10 }, haste]);
  assert.equal(elapsed[1], haste);
  assert.deepEqual(activeResistEnergy(elapsed), { fire: 10 });
  assert.deepEqual(deductResistEnergyMinutes(elapsed, 2), [haste]);
  assert.equal(stronger.roundsRemaining, 200);
});
