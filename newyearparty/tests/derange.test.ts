import { test } from "node:test";
import assert from "node:assert/strict";
import { checkMatching, derange } from "../lib/derange.ts";

const ids = (n: number) => Array.from({ length: n }, (_, i) => "m" + String(i + 1).padStart(2, "0"));

test("every size from 2 to 40 gives a valid derangement", () => {
  for (let n = 2; n <= 40; n++) {
    for (let k = 0; k < 50; k++) {
      const p = ids(n);
      const pairs = derange(p);
      const c = checkMatching(p, pairs);
      assert.ok(c.ok, `n=${n} ${JSON.stringify(c)}`);
      assert.equal(pairs.length, n);
      assert.equal(new Set(pairs.map(x => x.receiver)).size, n);
      assert.ok(pairs.every(x => x.giver !== x.receiver));
    }
  }
});

test("rejects too few or duplicate participants", () => {
  assert.throws(() => derange(["a"]));
  assert.throws(() => derange(["a", "a", "b"]));
});

test("roughly uniform: each giver reaches every other person", () => {
  const p = ids(5);
  const seen = new Map<string, Set<string>>();
  for (let k = 0; k < 2000; k++) for (const x of derange(p)) {
    if (!seen.has(x.giver)) seen.set(x.giver, new Set());
    seen.get(x.giver)!.add(x.receiver);
  }
  for (const g of p) assert.equal(seen.get(g)!.size, 4);
});

test("checkMatching flags broken matchings without naming anyone", () => {
  const p = ids(4);
  const bad = checkMatching(p, [
    { giver: "m01", receiver: "m01" },
    { giver: "m02", receiver: "m03" },
    { giver: "m03", receiver: "m03" },
    { giver: "zz", receiver: "m04" },
  ]);
  assert.equal(bad.ok, false);
  assert.equal(bad.selfMatches, 2);
  assert.ok(bad.duplicateReceivers >= 1);
  assert.ok(bad.strangers >= 1);
  assert.ok(bad.missingGivers >= 1);
  for (const v of Object.values(bad)) assert.notEqual(typeof v, "string");
});
