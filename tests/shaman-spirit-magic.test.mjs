import assert from "node:assert/strict";
import test from "node:test";
import archetypes from "../generated/pf1e-archetypes.mjs";
import data from "../generated/pf1e-data.mjs";
import { applyArchetype } from "../packages/engine/src/index.js";
import { normalizeSpiritMagicUses, shamanFluidMagicSpells, shamanSpiritMagic } from "../packages/engine/src/shaman-spirit-magic.js";

const shaman = data.classes.find(({ id }) => id === "shaman");
const spirits = data.optionGroups.find(({ id }) => id === "shaman-spirits").options;
const draconic = applyArchetype(shaman, archetypes.find(({ id }) => id === "shaman-draconic-shaman"));
const available = (entry, level, maximum, primary, wandering) => shamanSpiritMagic(entry, level, maximum, {
  "shaman-spirit-1": primary && `shaman-spirit-${primary}`,
  "shaman-wandering-spirit-4": wandering && `shaman-spirit-${wandering}`,
}, spirits, data.spells);

test("spirit magic slots follow spell level and active spirit features", () => {
  assert.equal(available(draconic, 3, 2, "battle", "flame"), undefined);
  const initial = available(shaman, 1, 1, "battle", "flame");
  assert.deepEqual(initial.slots, [{ level: 1, base: 1, bonus: 0, count: 1 }]);
  assert.deepEqual(initial.spells.map(({ baseSpellId }) => baseSpellId), ["enlarge-person"]);
  const bonded = available(draconic, 4, 2, "battle", "flame");
  assert.deepEqual(bonded.spells.map(({ baseSpellId }) => baseSpellId), ["burning-hands", "resist-energy"]);
  const advanced = available(shaman, 17, 9, "battle", "flame");
  assert.equal(advanced.slots.length, 9);
  assert.equal(advanced.spells.filter(({ baseSpellId }) => baseSpellId === "wall-of-fire").length, 1);
  assert.match(advanced.spells.find(({ baseSpellId }) => baseSpellId === "summon-monster-v").summary, /^Fire elementals only/);
  assert.deepEqual(available(shaman, 1, 0, "battle").slots, []);
  for (const spirit of spirits)
    assert.equal(available(shaman, 17, 9, spirit.id.replace("shaman-spirit-", "")).spells.length, 9);
});

test("saved spirit magic uses contain only expended single slots", () => {
  assert.deepEqual(normalizeSpiritMagicUses({ 0: 1, 1: 1, 2: 2, 3: 0, 5: 1, 9: "1", 10: 1 }), { 1: 1, 5: 1 });
});

test("Verdant Magic replaces only Grasping Vine's primary list", () => {
  const graspingVine = applyArchetype(shaman, archetypes.find(({ id }) => id === "shaman-grasping-vine"));
  const verdant = available(graspingVine, 17, 9, "battle");
  assert.deepEqual(verdant.spells.map(({ baseSpellId }) => baseSpellId), [
    "entangle", "barkskin", "later-spell-thorny-entanglement", "command-plants", "wall-of-thorns",
    "fire-seeds", "animate-plants", "horrid-wilting", "shambler",
  ]);
  const combined = available(graspingVine, 4, 2, "battle", "flame");
  assert.equal(combined.slots.length, 2);
  assert.deepEqual(combined.spells.map(({ baseSpellId }) => baseSpellId).sort(),
    ["barkskin", "burning-hands", "entangle", "resist-energy"]);
});

test("A separate grant of Fluid Magic still requires active Spirit Magic spells", () => {
  const options = { "shaman-spirit-1": "shaman-spirit-flame" };
  const expected = shamanFluidMagicSpells(shaman, 1, 1, options, spirits, data.spells, true);
  assert.deepEqual(expected.map(({ baseSpellId }) => baseSpellId), ["burning-hands"]);
  assert.deepEqual(shamanFluidMagicSpells(draconic, 1, 1, options, spirits, data.spells, true), []);
  const witch = data.classes.find(({ id }) => id === "witch");
  assert.deepEqual(shamanFluidMagicSpells(witch, 1, 1, options, spirits, data.spells, true), []);
});

test("Fluid Magic prepares active spirit spells at their spirit levels only while the hex is active", () => {
  const choices = {
    "shaman-spirit-1": "shaman-spirit-waves",
    "shaman-wandering-spirit-4": "shaman-spirit-battle",
    "shaman-hex-2": "shaman-spirit-hex-fluid-magic",
  };
  const prepare = (entry, level, options) => shamanFluidMagicSpells(entry, level, 2, options, spirits, data.spells);
  const primary = prepare(shaman, 4, choices);
  assert.deepEqual(primary.find(({ baseSpellId }) => baseSpellId === "enlarge-person").levelByClass, { shaman: 1 });
  assert.equal(primary.find(({ baseSpellId }) => baseSpellId === "enlarge-person").name, "Enlarge Person (Fluid Magic)");
  assert.ok(!prepare(shaman, 4, { ...choices, "shaman-wandering-spirit-4": "shaman-spirit-bones" }).some(({ baseSpellId }) => baseSpellId === "enlarge-person"));
  assert.deepEqual(prepare(draconic, 4, { ...choices, "shaman-wandering-spirit-4": "shaman-spirit-waves" }), []);
  assert.ok(prepare(draconic, 6, {
    "shaman-wandering-spirit-4": "shaman-spirit-waves",
    "shaman-wandering-hex-6": "shaman-spirit-hex-fluid-magic",
  }).some(({ baseSpellId }) => baseSpellId === "slipstream"));
});
