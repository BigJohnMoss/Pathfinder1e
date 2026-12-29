import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import spells from "../generated/pf1e-spells.mjs";
import { normalizeWitchPatronChoice, witchPatronFromChoices, witchPatronSpells } from "../packages/engine/src/witch-patrons.js";
import { eligibleSpecificPatrons, specificPatronAlignmentKey, specificPatronKey, specificPatronSuspension, witchSpecificPatrons }
  from "../packages/engine/src/witch-specific-patrons.js";

const read = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
const { options: patrons } = await read("../packages/data/src/options/witch-patrons.json");
const { options: hexes } = await read("../packages/data/src/options/witch-hexes.json");
const witch = await read("../packages/data/src/classes/witch.json");

test("all written specific patrons grant their hex and replace the correct spells for all four themes", () => {
  assert.equal(witchSpecificPatrons.length, 9);
  for (const patron of witchSpecificPatrons) {
    assert.equal(patron.themes.length, 4);
    assert.ok(hexes.some(({ id }) => id === patron.hexId), patron.name);
    for (const theme of patron.themes) {
      const choices = { "witch-patron-1": `patron-${theme}`, [specificPatronKey]: patron.id };
      const modified = witchPatronFromChoices(patrons, choices);
      assert.ok(modified, `${patron.name} · ${theme}`);
      const grants = witchPatronSpells(spells, modified, 20);
      assert.deepEqual(grants.map((spell) => spell.levelByClass.witch), [1, 2, 3, 4, 5, 6, 7, 8, 9], `${patron.name} · ${theme}`);
      for (const [level, spell] of Object.entries(patron.spells)) {
        const grant = grants[Number(level) - 1];
        assert.equal(grant.name, spell, `${patron.name} · ${theme}`);
      }
    }
  }
});

test("restricted themes, original alignment, and granted bonus hex are independent of normal choices", () => {
  assert.deepEqual(eligibleSpecificPatrons("patron-portents", "neutral"), []);
  assert.equal(eligibleSpecificPatrons("patron-portents", "neutral-good")[0].id, "celestial-agenda");
  const celestial = witchPatronFromChoices(patrons, { "witch-patron-1": "patron-light", [specificPatronKey]: "celestial-agenda" });
  assert.match(witchPatronSpells(spells, celestial, 20)[7].summary, /only good outsiders/);
  const choices = { "witch-patron-1": "patron-time", [specificPatronKey]: "condition-of-all",
    [specificPatronAlignmentKey]: "neutral", "witch-hex-1": "hex-scar", "witch-hex-2": "hex-cackle" };
  assert.deepEqual(normalizeWitchPatronChoice(witch, choices), {
    "witch-patron-1": "patron-time", [specificPatronKey]: "condition-of-all",
    [specificPatronAlignmentKey]: "neutral", "witch-hex-2": "hex-cackle",
  });
  const condition = witchSpecificPatrons.find((patron) => patron.id === "condition-of-all");
  assert.ok(specificPatronSuspension(condition, choices, "lawful-neutral"));
  assert.equal(specificPatronSuspension(condition, choices, "neutral"), undefined);
  const seasonal = { ...choices, "witch-patron-1": "patron-light", "witch-season-witch-season-of-the-witch-su-1": "witch-season-winter", [specificPatronKey]: "celestial-agenda" };
  assert.equal(witchPatronFromChoices(patrons, seasonal).id, "patron-winter");
});
