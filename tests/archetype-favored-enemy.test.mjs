import test from "node:test";
import assert from "node:assert/strict";
import archetypes from "../generated/pf1e-archetypes.mjs";
import feats from "../generated/pf1e-feats.mjs";
import data from "../generated/pf1e-data.mjs";
import { apgClassResourceMaximums, applyArchetype, applyArchetypeResourceAdjustments, archetypeAutomationSummary, inferArchetypeFavoredEnemyChoices, normalizeCharacterDraft, normalizeClassResourcesByClass } from "../packages/engine/src/index.js";

const archetype = (id) => archetypes.find((item) => item.id === id);
const choices = (id) => inferArchetypeFavoredEnemyChoices(archetype(id));

test("saved Hateful Rage reloads through the shared Barbarian tracker", () => {
  const savedRage = { roundsSpent: 3, extraRounds: 1, defeated: ["Skeleton"], canAttackOtherTargets: false };
  const draft = normalizeCharacterDraft({
    version: 1, level: 9, classId: "barbarian", ancestryId: "half-orc",
    baseAbilities: { strength: 10, dexterity: 10, constitution: 10, intelligence: 10, wisdom: 10, charisma: 10 },
    activeEffects: [{
      id: "barbarian-hateful-rager-rage", name: "Hateful Rage", description: "Active Rage.",
      target: "self", roundsRemaining: 1, untilEnded: true, bonus: 0, hatefulRage: savedRage,
    }],
  }, { classIds: ["barbarian"], ancestryIds: ["half-orc"] });
  assert.deepEqual(draft?.activeEffects?.[0]?.barbarianRage, { ...savedRage, defeated: ["skeleton"] });
});

test("Hateful Rager changes Rage growth and keeps its other Barbarian features", () => {
  const hatefulRager = archetype("barbarian-hateful-rager");
  const barbarian = data.classes.find(({ id }) => id === "barbarian");
  const features = new Set(applyArchetype(barbarian, hatefulRager).features.map(({ id }) => id));
  for (const id of ["rage-1", "uncanny-dodge-2", "trap-sense-3", "greater-rage-11", "tireless-rage-17", "mighty-rage-20"]) {
    assert.ok(features.has(id), id);
  }
  assert.ok(!features.has("improved-uncanny-dodge-5"));
  for (let level = 2; level <= 20; level += 2) {
    assert.equal(features.has(`rage-power-${level}`), ![2, 8, 14, 20].includes(level));
  }
  const barbarianRage = { constitution: -1, extraRounds: 2 };
  const combatModifiers = { constitution: 6 };
  const capacity = (level) => applyArchetypeResourceAdjustments(
    apgClassResourceMaximums("barbarian", level, combatModifiers), [hatefulRager], level, combatModifiers, { barbarianRage },
  ).rageRounds;
  assert.equal(capacity(1), 5);
  assert.equal(capacity(8), 12);
  assert.equal(capacity(20), 24);
  assert.deepEqual(normalizeClassResourcesByClass({ barbarian: { rageRounds: 13 } },
    [{ classId: "barbarian", level: 8 }], combatModifiers, { barbarian: [hatefulRager] }, { barbarian: { barbarianRage } }),
  { barbarian: { rageRounds: 12 } });
});

test("favored-enemy archetypes expose exact selection schedules", () => {
  assert.deepEqual(choices("barbarian-hateful-rager").map(({ feature }) => feature.level), [2, 8, 14, 20]);
  assert.deepEqual(choices("inquisitor-royal-accuser").map(({ feature }) => feature.level), [3, 9, 15]);
  assert.deepEqual(choices("ranger-nirmathi-irregular").map(({ feature }) => feature.level), [1]);
});

test("fixed and restricted favored enemies filter every selector", () => {
  assert.deepEqual(choices("ranger-galvanic-saboteur")[0].feature.optionChoiceIds, ["ranger-enemy-construct"]);
  assert.deepEqual(choices("ranger-tanglebriar-demonslayer")[0].feature.optionChoiceIds, ["ranger-enemy-outsider-evil"]);
  assert.deepEqual(choices("inquisitor-royal-accuser")[0].feature.optionChoiceIds, [
    "ranger-enemy-aberration", "ranger-enemy-dragon", "ranger-enemy-humanoid-orc", "ranger-enemy-humanoid-other", "ranger-enemy-undead",
  ]);
});

test("applied non-ranger archetypes receive usable favored-enemy selectors", () => {
  const inquisitor = data.classes.find((item) => item.id === "inquisitor");
  const applied = applyArchetype(inquisitor, archetype("inquisitor-royal-accuser"));
  const selectors = applied.features.filter((feature) => feature.optionGroupId === "ranger-favored-enemies");
  assert.deepEqual(selectors.map((feature) => feature.level), [3, 9, 15]);
  assert.ok(selectors.every((feature) => feature.choiceRequired && feature.optionChoiceIds.length === 5));
});

test("pure favored-enemy rules leave the manual queue without hiding composite mechanics", () => {
  for (const id of ["inquisitor-royal-accuser", "ranger-galvanic-saboteur", "ranger-nirmathi-irregular"])
    assert.ok(!archetypeAutomationSummary(archetype(id), feats).manual.some((entry) => /Favored Enemy|Focused Enemy/.test(entry)), id);
  assert.deepEqual(archetypeAutomationSummary(archetype("barbarian-hateful-rager"), feats).manual, []);
  assert.ok(archetypeAutomationSummary(archetype("ranger-tanglebriar-demonslayer"), feats).manual.includes("Favored Enemy (Ex) (level 1)"));
});

test("favored-enemy inference stays bounded and unique across the catalogue", () => {
  for (const item of archetypes) {
    const inferred = inferArchetypeFavoredEnemyChoices(item);
    assert.equal(new Set(inferred.map(({ feature }) => feature.id)).size, inferred.length, item.id);
    assert.ok(inferred.every(({ feature }) => feature.level >= 1 && feature.level <= 20 && feature.optionChoiceIds.length), item.id);
  }
});
