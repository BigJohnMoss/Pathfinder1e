import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import spells from "../generated/pf1e-spells.mjs";
import { classProgression, spellcastingProgression, spellsAvailableToClass, witchPatronSpells } from "../packages/engine/src/index.js";

const witch=JSON.parse(await readFile(new URL("../packages/data/src/classes/witch.json",import.meta.url),"utf8"));
const hexes=JSON.parse(await readFile(new URL("../packages/data/src/options/witch-hexes.json",import.meta.url),"utf8"));

test("Witch reaches level 20 with eleven hex selections",()=>{
 const progression=classProgression(witch,20);
 assert.equal(progression.baseAttackBonus,10);
 assert.equal(progression.features.filter(feature=>feature.progressionKey==="witch-hexes").length,11);
 assert.ok(hexes.options.some(option=>option.minimumLevel===10));
 assert.ok(hexes.options.some(option=>option.minimumLevel===18));
});

test("Witch prepares all nine spell levels from its imported familiar list",()=>{
 const casting=spellcastingProgression(witch,20,{abilityScore:20});
 assert.equal(casting.maximumSpellLevel,9);
  assert.equal(spellsAvailableToClass(spells,"witch",9).length,1159);
});

test("each standard Witch patron grants nine familiar spells at the correct levels",async()=>{
 const patrons=JSON.parse(await readFile(new URL("../packages/data/src/options/witch-patrons.json",import.meta.url),"utf8"));
 assert.equal(patrons.options.length,53);
 for(const patron of patrons.options) {
  const grants = witchPatronSpells(spells, patron, 20);
  assert.deepEqual(grants.map((spell) => spell.levelByClass.witch), [1,2,3,4,5,6,7,8,9], patron.name);
 }
 const winter = patrons.options.find(({ id }) => id === "patron-winter");
 assert.equal(witchPatronSpells(spells, winter, 4)[1].restrictedEnergyType, "cold");
 const water = patrons.options.find(({ id }) => id === "patron-water-curse-water");
 assert.equal(witchPatronSpells(spells, water, 2)[0].id, "curse-water");
 assert.match(witchPatronSpells(spells, water, 14)[6].summary, /Water elemental form only/);
});
