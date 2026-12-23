import test from "node:test";
import assert from "node:assert/strict";
import data from "../generated/pf1e-data.mjs";
import { featBonuses, prerequisitesMet, normalizeSelectedAlternateRacialTraits } from "../packages/engine/src/index.js";
import { validatePrerequisites } from "../packages/data/src/validation.js";
import { featNameMatch } from "../tools/scripts/feat-name-match.mjs";

const feat = (id) => data.feats.find((entry) => entry.id === id);
const can = (id, context) => prerequisitesMet(feat(id).prerequisites, context);

test("the importer matches complete feat names without extracting substrings of race names", () => {
  for (const word of ["Halfling", "tiefling", "Halfling Jinx trait", "fearless and halfling luck racial traits"]) assert.equal(featNameMatch(word, "fling"), null);
  assert.equal(featNameMatch("Fling, Str 13", "fling")[0], "Fling");
  assert.equal(featNameMatch("Weapon Focus (longsword)", "weapon focus")[0], "Weapon Focus");
  assert.equal(featNameMatch("Improved Initiative", "initiative")[0], "Initiative");
  assert.equal(featNameMatch("Critical Focus", "critical focus")[0], "Critical Focus");
  assert.equal(featNameMatch("Weapon Focus (longsword)", "weapon focus (longsword)")[0], "Weapon Focus (longsword)");
});

test("the imported Halfling, Tiefling, and Jinx prerequisites no longer require a fictitious Fling feat", () => {
  const counts = { halfling: 0, tiefling: 0, jinx: 0 };
  for (const item of data.feats) {
    assert.equal(item.prerequisites.some((rule) => rule.type === "feat" && rule.id === "fling"), false, item.id);
    assert.equal(item.prerequisites.some((rule) => rule.type === "rule" && /^(hal|tie|hal jinx trait|fearless and hal luck racial traits)$/i.test(rule.description)), false, item.id);
    if (item.prerequisites.some((rule) => rule.type === "ancestry" && rule.id === "halfling")) counts.halfling++;
    if (item.prerequisites.some((rule) => rule.type === "ancestry" && rule.id === "tiefling")) counts.tiefling++;
    if (item.prerequisites.some((rule) => rule.type === "racial-trait" && rule.id === "halfling-jinx")) { counts.jinx++; assert.equal(prerequisitesMet(item.prerequisites,{ancestryId:"halfling"}), false); }
  }
  assert.equal(counts.halfling,19);
  assert.equal(counts.tiefling,19);
  assert.equal(counts.jinx,11);
  assert.deepEqual(feat("cautious-fighter").prerequisites,[{type:"ancestry",id:"halfling"}]);
  assert.deepEqual(feat("armor-of-the-pit").prerequisites,[{type:"ancestry",id:"tiefling"}]);
  assert.deepEqual(validatePrerequisites(feat("relentless-cheer").prerequisites), []);
  assert.equal(can("risky-striker",{ancestryId:"halfling",baseAttackBonus:0}),false);
  assert.equal(can("risky-striker",{ancestryId:"halfling",baseAttackBonus:1}),true);
});

test("base and alternate racial-trait gates enforce actual choices and other prerequisites", () => {
  const halfling = data.races.find(({id}) => id === "halfling");
  const base = { ancestryId:"halfling", racialTraitIds:halfling.traits.map(({id})=>id) };
  assert.equal(can("relentless-cheer",base),true);
  assert.equal(can("distant-jinx",base),false);
  assert.equal(can("relentless-cheer",{...base,racialTraitIds:["halfling-fearless","halfling-jinx"]}),false);
  assert.equal(can("distant-jinx",{...base,racialTraitIds:["halfling-jinx"]}),true);
  for (const id of ["great-fortitude", "iron-will", "lightning-reflexes"]) {
    assert.equal(can("bolster-jinx",{...base,racialTraitIds:["halfling-jinx"],selectedIds:[id]}),true);
    assert.equal(can("bolster-jinx",{...base,selectedIds:[id]}),false);
  }
  assert.equal(can("bolster-jinx",{...base,racialTraitIds:["halfling-jinx"]}),false);
  assert.equal(can("fortunate-one",{...base,racialTraitIds:["halfling-adaptable-luck"]}),true);
  assert.equal(can("adaptive-fortune",{...base,racialTraitIds:["halfling-adaptable-luck"],selectedIds:["fortunate-one"],classLevel:9}),false);
  assert.equal(can("adaptive-fortune",{...base,racialTraitIds:["halfling-adaptable-luck"],selectedIds:["fortunate-one"],classLevel:10}),true);
  assert.equal(can("courageous-resolve",{ancestryId:"halfling",racialTraitIds:["halfling-craven"]}),true);
  assert.equal(can("courageous-resolve",{ancestryId:"halfling",racialTraitIds:[]}),false);
  assert.equal(can("sure-and-fleet",{ancestryId:"halfling",racialTraitIds:["halfling-fleet-of-foot"]}),true);
  assert.deepEqual(featBonuses(["sure-and-fleet"],data.feats).skillBonuses,{Acrobatics:2,Climb:2});
  assert.deepEqual(normalizeSelectedAlternateRacialTraits(["halfling-jinx","halfling-adaptable-luck"],halfling.alternateTraits),["halfling-jinx"]);
  assert.equal(can("improved-low-blow",{ancestryId:"halfling",racialTraitIds:["halfling-low-blow"],baseAttackBonus:3}),false);
  assert.equal(can("improved-low-blow",{ancestryId:"halfling",racialTraitIds:["halfling-low-blow"],baseAttackBonus:4}),true);
});

test("Tiefling has base resistances and physical trait eligibility with Planar Heritage restricted to identity", () => {
  const tiefling=data.races.find(({id})=>id==="tiefling");
  assert.deepEqual(tiefling.abilityModifiers.fixed,{dexterity:2,intelligence:2,charisma:-2});
  assert.deepEqual(tiefling.traits.flatMap(t=>t.energyResistance?[t.energyResistance]:[]),[{energy:"cold",value:5},{energy:"electricity",value:5},{energy:"fire",value:5}]);
  const base={ancestryId:"tiefling",racialTraitIds:tiefling.traits.map(({id})=>id)};
  assert.equal(can("fiendish-darkness",base),true);
  assert.equal(can("shadow-shroud",{...base,selectedIds:["combat-reflexes"]}),true);
  assert.equal(can("shadow-shroud",base),false);
  assert.equal(can("improved-fiendish-sorcery",base),true);
  assert.equal(can("blinding-sneak-attack",{...base,baseAttackBonus:5,featureIds:["sneak-attack"]}),true);
  assert.equal(can("blinding-sneak-attack",{...base,baseAttackBonus:4,featureIds:["sneak-attack"]}),false);
  const heritage={ancestryId:"human",selectedIds:["planar-heritage"],selectedFeatChoices:{"planar-heritage":"tiefling"}};
  assert.equal(can("armor-of-the-pit",heritage),true);
  assert.equal(can("fiendish-darkness",heritage),false);
  assert.equal(can("hydraulic-maneuver",{ancestryId:"undine",racialTraitIds:["undine-hydraulic-push"]}),true);
  assert.equal(can("triton-portal",{ancestryId:"undine",racialTraitIds:["undine-hydraulic-push"],classLevel:5}),true);
});
