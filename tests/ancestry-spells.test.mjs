import test from "node:test";
import assert from "node:assert/strict";
import compact from "../generated/pf1e-data.mjs";
import fullSpells from "../generated/pf1e-spells.mjs";
import { spellIsAvailableToAncestry, spellsAvailableToClass } from "../packages/engine/src/index.js";

test("both spell catalogues preserve ancestry eligibility separately from class and rank", () => {
  const races = new Map(compact.races.map((race) => [race.id, race]));
  for (const catalogue of [compact.spells, fullSpells]) {
    const spells = new Map(catalogue.map((spell) => [spell.id, spell]));
    const eligible = (id, ancestry) => spellIsAvailableToAncestry(spells.get(id), races.get(ancestry));
    assert.deepEqual(spells.get("whispering-lore").requiredAncestryIds, ["elf"]);
    assert.ok(eligible("whispering-lore", "elf"));
    assert.ok(eligible("whispering-lore", "half-elf"));
    assert.ok(!eligible("whispering-lore", "human"));
    assert.ok(eligible("linebreaker", "half-orc"));
    assert.ok(!eligible("linebreaker", "human"));
    assert.ok(eligible("groundswell", "dwarf"));
    assert.ok(eligible("blessing-of-luck-and-resolve", "halfling"));
    assert.ok(eligible("wing-bounty", "gathlain"));
    assert.ok(!eligible("wooden-wing-shield", "elf"));
    assert.ok(eligible("entangle", "human"));
    assert.ok(eligible("paragon-surge", "half-elf"));
    assert.ok(!eligible("paragon-surge", "elf"));
    assert.ok(eligible("bestow-insight", "half-elf"));
    assert.ok(!eligible("bestow-insight", "gnome"));
    assert.ok(eligible("jitterbugs", "gnome"));
    assert.ok(!eligible("jitterbugs", "halfling"));
    assert.ok(eligible("ghost-wolf", "half-orc"));
    assert.ok(!eligible("ghost-wolf", "human"));
    assert.ok(eligible("ironbeard", "dwarf"));
    assert.ok(eligible("mass-blessing-of-luck-and-resolve", "halfling"));
    assert.ok(eligible("improve-trap", "kobold"));
    assert.ok(!eligible("improve-trap", "gnome"));
    for (const id of ["alchemical-tinkering", "delay-disease", "sickening-strikes"]) {
      assert.ok(eligible(id, "ratfolk"), id);
      assert.ok(!eligible(id, "ifrit"), id);
    }
    for (const id of ["chains-of-fire", "death-candle", "firestream", "fury-of-the-sun", "healing-warmth", "scorching-ash-form", "touch-of-combustion"]) {
      assert.ok(eligible(id, "ifrit"), id);
      assert.ok(!eligible(id, "ratfolk"), id);
    }

    const elfSpells = catalogue.filter((spell) => spellIsAvailableToAncestry(spell, races.get("elf")));
    const hasLore = (classId, maxRank) => spellsAvailableToClass(elfSpells, classId, maxRank)
      .some((spell) => spell.id === "whispering-lore");
    assert.ok(hasLore("druid", 1));
    assert.ok(!hasLore("cleric", 1));
    assert.ok(hasLore("cleric", 2));
    assert.ok(!hasLore("wizard", 9));
  }
});
