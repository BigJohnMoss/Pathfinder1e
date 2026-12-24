import test from "node:test";
import assert from "node:assert/strict";
import data from "../generated/pf1e-data.mjs";
import { prerequisitesMet } from "../packages/engine/src/index.js";
import { validatePrerequisites } from "../packages/data/src/validation.js";

const race = (id) => data.races.find((item) => item.id === id);
const feat = (id) => data.feats.find((item) => item.id === id);
const can = (id, context) => prerequisitesMet(feat(id).prerequisites, context);
const context = (ancestryId, classLevel = 1) => ({ ancestryId, classLevel, racialTraitIds: race(ancestryId).traits.filter((trait) => classLevel >= (trait.minimumLevel ?? 1)).map(({id})=>id) });

test("the five new ancestries carry the published base statistics and traits", () => {
  const expected = {
    drow: {dexterity:2,charisma:2,constitution:-2},
    tengu: {dexterity:2,wisdom:2,constitution:-2},
    fetchling: {dexterity:2,charisma:2,wisdom:-2},
    aphorite: {strength:2,intelligence:2,dexterity:-2},
    duskwalker: {dexterity:2,constitution:-2,wisdom:2},
  };
  for(const [id,fixed] of Object.entries(expected)){
    assert.deepEqual(race(id).abilityModifiers.fixed,fixed);
    assert.equal(race(id).size,"medium");
    assert.equal(race(id).speed,30);
  }
  assert.deepEqual(race("drow").traits.find(t=>t.id==="drow-spell-resistance").defense,{kind:"spellResistance",value:6,perLevel:1,qualifier:"spells and spell-like abilities"});
  assert.equal(race("drow").traits.find(t=>t.sense).sense.range,120);
  assert.deepEqual(race("tengu").traits.find(t=>t.id==="tengu-sneaky").skillBonuses,{Perception:2,Stealth:2});
  assert.deepEqual(race("tengu").traits.find(t=>t.id==="tengu-gifted-linguist").skillBonuses,{Linguistics:4});
  assert.equal(race("fetchling").traits.find(t=>t.id==="fetchling-shadow-walk").minimumLevel,9);
  assert.equal(race("fetchling").traits.find(t=>t.id==="fetchling-plane-shift").minimumLevel,13);
  assert.deepEqual(race("duskwalker").traits.find(t=>t.id==="duskwalker-skilled").skillBonuses,{"Knowledge (religion)":2,Heal:2});
});

test("published race requirements and alternate ancestry lists are enforced", () => {
  for (const [ancestryId,count] of [["drow",12],["tengu",7],["fetchling",8],["aphorite",9],["duskwalker",12]]) {
    const feats=data.feats.filter(f=>f.prerequisites.some(p=>p.type==="ancestry"&&p.id===ancestryId));
    assert.equal(feats.length,count,ancestryId);
    for (const f of feats){
      assert.deepEqual(validatePrerequisites(f.prerequisites),[],f.id);
      assert.equal(prerequisitesMet(f.prerequisites,{ancestryId:"human",classLevel:20,baseAttackBonus:20}),false,f.id);
    }
  }
  const alternative=feat("shrouded-in-mystery").prerequisites.at(-1);
  assert.deepEqual(alternative,{type:"any",prerequisites:["kitsune","nagaji","samsaran","tengu","wayang"].map(id=>({type:"ancestry",id}))});
  assert.equal(can("shrouded-in-mystery",{...context("tengu"),skillRanks:{Bluff:1,Disguise:1}}),true);
  assert.equal(can("shrouded-in-mystery",{...context("tengu"),skillRanks:{Bluff:1}}),false);
});

test("racial trait and level prerequisites preserve their other requirements",()=>{
  assert.equal(can("drow-nobility",context("drow")),true);
  assert.equal(can("drow-nobility",{ancestryId:"drow"}),false);
  assert.equal(can("blood-beak",{...context("tengu",5),baseAttackBonus:5}),true);
  assert.equal(can("blood-beak",{...context("tengu",4),baseAttackBonus:4}),false);
  assert.equal(can("extra-crystalline-dust",context("aphorite")),true);
  assert.equal(can("extra-crystalline-dust",{ancestryId:"aphorite"}),false);
  assert.equal(can("crystalline-cloud",context("aphorite",4)),false);
  assert.equal(can("crystalline-cloud",context("aphorite",5)),true);
  assert.equal(can("ghost-hunting-team",context("duskwalker")),true);
  assert.equal(can("ghost-hunting-team",{ancestryId:"duskwalker"}),false);
  assert.equal(can("shadow-ghost",context("fetchling",8)),false);
  assert.equal(can("shadow-ghost",context("fetchling",9)),true);
  assert.equal(can("shadow-shroud",{...context("drow"),selectedIds:["combat-reflexes"]}),true);
});
