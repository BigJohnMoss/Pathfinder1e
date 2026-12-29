import assert from "node:assert/strict";
import { test } from "node:test";
import { rollReincarnationForm } from "../packages/engine/src/reincarnation.js";

function dice(...faces) {
  return () => (faces.shift() - 0.5) / 100;
}

test("reincarnation rolls cover the Core table at every range transition", () => {
  const ranges = [
    [1, 1, "Bugbear"], [2, 13, "Dwarf"], [14, 25, "Elf"], [26, 26, "Gnoll"], [27, 38, "Gnome"],
    [39, 42, "Goblin"], [43, 52, "Half-elf"], [53, 62, "Half-orc"], [63, 74, "Halfling"],
    [75, 89, "Human"], [90, 93, "Kobold"], [94, 94, "Lizardfolk"], [95, 98, "Orc"], [99, 99, "Troglodyte"],
  ];
  for (const [minimum, maximum, name] of ranges) {
    for (let roll = minimum; roll <= maximum; roll++) {
      assert.equal(rollReincarnationForm("core", dice(roll)).name, name);
    }
  }
  assert.deepEqual(rollReincarnationForm("core", dice(100)), { rolls: [100] });
  assert.deepEqual(rollReincarnationForm("core", dice(90)), {
    rolls: [90], name: "Kobold", strength: -4, dexterity: 0, constitution: -2,
  });
});

test("Inner Sea reincarnation keeps distinct modifiers and rolls the second table only on 90–99", () => {
  assert.deepEqual(rollReincarnationForm("inner-sea", dice(89)), {
    rolls: [89], name: "Human", strength: 0, dexterity: 0, constitution: 2,
  });
  assert.deepEqual(rollReincarnationForm("inner-sea", dice(90, 24)), {
    rolls: [90, 24], name: "Goblin", strength: -2, dexterity: 4, constitution: 0,
  });
  assert.equal(rollReincarnationForm("inner-sea", dice(90, 56)).name, "Oread");
  assert.deepEqual(rollReincarnationForm("inner-sea", dice(99, 100)), { rolls: [99, 100] });
  assert.deepEqual(rollReincarnationForm("inner-sea", dice(100)), { rolls: [100] });
});
