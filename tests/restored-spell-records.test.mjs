import assert from "node:assert/strict";
import test from "node:test";
import spells from "../generated/pf1e-spells.mjs";

const byId = new Map(spells.map((spell) => [spell.id, spell]));

test("shared missing spells have rules details and retain their published class ranks", () => {
  for (const [id, ranks] of [
    ["venomous-bite", { alchemist: 2, ranger: 2, summoner: 2 }],
    ["entice-fey-lesser", { bard: 4, druid: 5, medium: 3 }],
    ["blistering-invective", { alchemist: 2, bard: 2, mesmerist: 2 }],
    ["heroic-fortune", { oracle: 2, paladin: 3, skald: 2 }],
    ["murderous-command", { cleric: 1, medium: 1, psychic: 1 }],
    ["curse-water", { cleric: 1, oracle: 1, warpriest: 1 }],
    ["desecrate", { cleric: 2, oracle: 2, warpriest: 2 }],
    ["glyph-of-warding", { inquisitor: 3, oracle: 3, witch: 3 }],
  ]) {
    const spell = byId.get(id);
    assert.ok(spell?.description && spell.components?.length && spell.source?.url, id);
    for (const [classId, rank] of Object.entries(ranks)) {
      assert.equal(spell.levelByClass[classId], rank, `${id} ${classId}`);
    }
  }
});

test("high-rank divine and occult spells retain the printed ranks and spell variants", () => {
  for (const [id, ranks] of [
    ["glyph-of-warding-greater", { cleric: 6, inquisitor: 6, oracle: 6, warpriest: 6 }],
    ["forbiddance", { cleric: 6, occultist: 6 }],
    ["blasphemy", { cleric: 7, inquisitor: 6 }],
    ["dictum", { inquisitor: 6, oracle: 7 }],
    ["word-of-chaos", { cleric: 7, oracle: 7 }],
    ["cloak-of-chaos", { cleric: 8, oracle: 8 }],
    ["shield-of-law", { cleric: 8, oracle: 8 }],
    ["prognostication", { medium: 4, oracle: 6, spiritualist: 6 }],
  ]) {
    const spell = byId.get(id);
    assert.ok(spell?.description && spell.source?.url, id);
    for (const [classId, rank] of Object.entries(ranks)) {
      assert.equal(spell.levelByClass[classId], rank, `${id} ${classId}`);
    }
  }
  assert.ok(byId.get("glyph-of-warding-greater").components.some((entry) => entry.includes("400 gp")));
  assert.notEqual(byId.get("prognostication").levelByClass.oracle, byId.get("divination").levelByClass.oracle);
});

test("divine support spells have sourced casting details and separate holy and unholy variants", () => {
  for (const [id, ranks] of [
    ["sun-metal", { cleric: 1, paladin: 1, ranger: 1 }],
    ["crusaders-edge", { cleric: 4, inquisitor: 4, paladin: 4 }],
    ["symbol-of-healing", { cleric: 3, occultist: 3, paladin: 4, witch: 4 }],
    ["blessing-of-fervor", { cleric: 4, oracle: 4, warpriest: 4 }],
    ["holy-ice-weapon", { cleric: 2, oracle: 2 }],
    ["unholy-ice-weapon", { cleric: 2, oracle: 2 }],
    ["holy-ice", { cleric: 5, warpriest: 5 }],
    ["unholy-ice", { cleric: 5, warpriest: 5 }],
  ]) {
    const spell = byId.get(id);
    assert.ok(spell?.description && spell.source?.url, id);
    for (const [classId, rank] of Object.entries(ranks)) {
      assert.equal(spell.levelByClass[classId], rank, `${id} ${classId}`);
    }
  }
  assert.deepEqual(byId.get("holy-ice-weapon").descriptors, ["cold", "good", "water"]);
  assert.deepEqual(byId.get("unholy-ice-weapon").descriptors, ["cold", "evil", "water"]);
});

test("restored companion spells and wards have distinct catalogue IDs and sourced ranks", () => {
  for (const [id, classId, rank] of [
    ["cup-of-dust", "mesmerist", 3], ["feast-of-ashes", "psychic", 2],
    ["call-animal", "ranger", 1], ["raise-animal-companion", "druid", 5],
    ["spell-hex-ward", "witch", 1], ["daybreak-arrow", "paladin", 3],
    ["companion-mind-link", "hunter", 3], ["threefold-aspect", "witch", 4],
  ]) {
    const spell = byId.get(id);
    assert.equal(spell?.levelByClass[classId], rank, id);
    assert.ok(spell.description && spell.components?.length && spell.source?.url, id);
  }
  assert.equal(byId.get("raise-animal-companion").levelByClass.ranger, 4);
  assert.equal(byId.get("threefold-aspect").levelByClass.druid, 5);
});

test("restored summoning and recovery spells preserve the class ranks of their variants", () => {
  for (const [id, classId, rank] of [
    ["soulseeker", "medium", 4], ["rite-of-bodily-purity", "ranger", 1],
    ["cave-fangs", "druid", 5], ["reincarnate-spy", "witch", 7],
    ["kiss-of-the-first-world", "bard", 4], ["alleviate-corruption", "spiritualist", 6],
    ["pox-pustules", "hunter", 2], ["entice-fey", "druid", 7],
    ["entice-fey-greater", "shaman", 9], ["heroic-fortune-mass", "oracle", 5],
  ]) {
    const spell = byId.get(id);
    assert.equal(spell?.levelByClass[classId], rank, id);
    assert.ok(spell.description && spell.components?.length && spell.source?.url, id);
  }
  assert.match(byId.get("entice-fey-greater").effect, /18 Hit Dice/);
  assert.equal(byId.get("heroic-fortune-mass").levelByClass.bard, 4);
});

test("restored utility and high-rank spells keep class-specific ranks and distinct identifiers", () => {
  for (const [id, classId, rank] of [
    ["curative-distillation", "alchemist", 2], ["elude-time", "psychic", 7],
    ["undetectable-trap", "ranger", 2], ["spell-abeyance", "cleric", 2],
    ["preserve-grace", "paladin", 1], ["ghost-brand", "occultist", 3],
    ["contact-nalfeshnee", "arcanist", 6], ["judgment-undone", "oracle", 9],
  ]) {
    const spell = byId.get(id);
    assert.equal(spell?.levelByClass[classId], rank, id);
    assert.ok(spell.description && spell.components?.length && spell.source?.url, id);
  }
  assert.equal(byId.get("curative-distillation").levelByClass.cleric, 3);
  assert.equal(byId.get("undetectable-trap").levelByClass.occultist, 3);
  assert.ok(byId.get("judgment-undone").components.some(component => component.includes("50,000 gp")));
});
