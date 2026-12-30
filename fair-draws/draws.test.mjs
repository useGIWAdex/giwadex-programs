import { test } from "node:test";
import assert from "node:assert/strict";
import { sha256, drawOrder, winners, kilnRoll, kilnWin, KILN } from "./draws.mjs";
import { firstBlockAt } from "./block-at.mjs";

test("wish draw: the same seed and entries always give the same winners, in any order of entry", () => {
  const ns = Array.from({ length: 40 }, (_, i) => i + 1), w = winners("seed", ns); assert.equal(w.length, 10);
  assert.deepEqual(winners("seed", [...ns].reverse()), w); assert.deepEqual(winners("seed", [...ns, 1, 1]), w, "a repeated entry counts once"); assert.notDeepEqual(winners("other", ns), w);
  const o = drawOrder("seed", ns); for (let i = 1; i < o.length; i++) assert.ok(sha256("seed|" + o[i - 1]) < sha256("seed|" + o[i]));
});
test("wish draw: every entry has the same chance", () => {
  const hit = new Array(20).fill(0), N = 4000; for (let k = 0; k < N; k++) for (const n of winners("s" + k, Array.from({ length: 20 }, (_, i) => i), 5)) hit[n]++;
  for (const h of hit) assert.ok(Math.abs(h / N - 0.25) < 0.035, String(h / N));
});
test("kiln: about 1 in 10", () => { let w = 0; const N = 20000; for (let i = 0; i < N; i++) if (kilnWin(kilnRoll("secret" + i, "seed", "run"))) w++; assert.ok(Math.abs(w / N - KILN.ODDS / KILN.OF) < 0.01, String(w / N)); });
test("the seed block: the first one at or after the moment, across gaps", async () => {
  const b = []; for (let s = 0, t = 1000; s < 9000; s++) { if (s % 3) t += s % 2; b.push(s % 7 ? t : null); }
  const rpc = async (m, p) => (m === "getSlot" ? b.length - 1 : m === "getBlockTime" ? b[p[0]] : m === "getBlock" ? { blockhash: "h" + p[0] } : [b.findIndex((x, i) => i >= p[0] && x != null)].filter((x) => x >= 0));
  for (const t of [1100, 2000, 3333]) { const want = b.findIndex((x) => x != null && x >= t); assert.equal((await firstBlockAt(rpc, t)).slot, want); }
  await assert.rejects(firstBlockAt(rpc, 1e9), /early/);
});
