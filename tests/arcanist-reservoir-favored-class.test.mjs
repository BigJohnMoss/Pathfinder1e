import { test } from "node:test";
import assert from "node:assert/strict";
import { arcaneReservoir, arcanistReservoirFavoredRewards, normalizeCharacterDraft } from "../packages/engine/src/index.js";

const { capacity, daily } = arcanistReservoirFavoredRewards;
const reservoir = (ancestryId, allocations, favoredClassId = "arcanist") =>
  arcaneReservoir(6, { ancestryId, favoredClassId, allocations });

test("Elf and Half-Elf allocations raise the cap, not daily refresh", () => {
  for (const ancestryId of ["elf", "half-elf"]) {
    assert.deepEqual(reservoir(ancestryId, { [capacity.id]: 2 }), { maximum: 11, dailyRefresh: 6 });
  }
  assert.deepEqual(reservoir("human", { [capacity.id]: 2 }), { maximum: 9, dailyRefresh: 6 });
  assert.deepEqual(reservoir("elf", { [capacity.id]: 2 }, "wizard"), { maximum: 9, dailyRefresh: 6 });
});

test("Gnome allocations round down and only affect daily recovery", () => {
  assert.deepEqual(reservoir("gnome", { [daily.id]: 5 }), { maximum: 9, dailyRefresh: 6 });
  assert.deepEqual(reservoir("gnome", { [daily.id]: 6 }), { maximum: 9, dailyRefresh: 7 });
});

test("draft normalization discards ineligible allocations before enforcing the favored-class budget", () => {
  const draft = {
    classId: "arcanist", ancestryId: "half-elf", level: 6, arcaneReservoir: 0,
    baseAbilities: { strength: 10, dexterity: 14, constitution: 12, intelligence: 18, wisdom: 10, charisma: 14 },
    favoredClassHitPoints: 2, favoredClassSkillRanks: 1,
    favoredClassAlternateBonuses: { [daily.id]: 6, [capacity.id]: 9 },
  };
  const normalized = normalizeCharacterDraft(draft);
  assert.deepEqual(normalized.favoredClassAlternateBonuses, { [capacity.id]: 3 });
  assert.equal(normalized.arcaneReservoir, 0);
  assert.deepEqual(normalizeCharacterDraft({ ...draft, ancestryId: "human" }).favoredClassAlternateBonuses, {});
  assert.deepEqual(normalizeCharacterDraft({ ...draft, classId: "wizard" }).favoredClassAlternateBonuses, {});
});
