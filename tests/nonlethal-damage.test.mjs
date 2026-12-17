import { test } from "node:test";
import assert from "node:assert/strict";
import { splitNonlethalDamage } from "../packages/engine/src/nonlethal-damage.js";

const split = (existing, incoming = 4, regenerating = false) => splitNonlethalDamage({ existing, incoming, maximumHp: 20, regenerating });

test("only new nonlethal damage beyond maximum HP becomes lethal", () => {
  assert.deepEqual(split(15), { nonlethalAdded: 4, lethalOverflow: 0 });
  assert.deepEqual(split(16), { nonlethalAdded: 4, lethalOverflow: 0 });
  assert.deepEqual(split(19), { nonlethalAdded: 1, lethalOverflow: 3 });
  assert.deepEqual(split(20), { nonlethalAdded: 0, lethalOverflow: 4 });
  assert.deepEqual(split(22), { nonlethalAdded: 0, lethalOverflow: 4 });
  assert.deepEqual(split(22, 0), { nonlethalAdded: 0, lethalOverflow: 0 });
});

test("working regeneration allows additional nonlethal damage above maximum HP", () => {
  assert.deepEqual(split(19, 4, true), { nonlethalAdded: 4, lethalOverflow: 0 });
  assert.deepEqual(split(22, 4, true), { nonlethalAdded: 4, lethalOverflow: 0 });
});
