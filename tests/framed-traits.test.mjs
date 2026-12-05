import test from "node:test";
import assert from "node:assert/strict";
import { normalizeSelectedTraits, traitBonuses } from "../packages/engine/src/index.js";
import data from "../generated/pf1e-data.mjs";

test("the 2016 Framed alternatives are mutually exclusive and do not stack trait bonuses", () => {
  for (const [variant, skill, overlapping] of [
    ["framed-dropout", "Spellcraft", "classically-schooled"],
    ["framed-family-honor", "Bluff", "fast-talker"],
  ]) {
    const trait = data.traits.find(({ id }) => id === variant);
    assert.equal(trait.category, "campaign");
    assert.match(trait.source.title, /2016/);
    const effects = traitBonuses([variant, overlapping], data.traits);
    assert.deepEqual(effects.skillBonuses, { [skill]: 1 });
    assert.deepEqual(effects.classSkills, [skill]);
  }
  assert.deepEqual(normalizeSelectedTraits(["framed-dropout", "framed-family-honor", "reactionary"], data.traits),
    ["framed-dropout", "reactionary"]);
});
