import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { check, decodeMetadata, metadataOf, poolOf, QUOTES } from "./lock.mjs";
// launches made with the real Meteora, Metaplex and token programs in a local Solana (LiteSVM)
const F = JSON.parse(readFileSync(new URL("./fixtures.json", import.meta.url)));
const reader = (acc) => async (list) => list.map((k) => acc[k] && { owner: acc[k].owner, data: Buffer.from(acc[k].data, "base64") });
const edit = (c, k, f) => { const acc = structuredClone(c.acc), d = Buffer.from(acc[k].data, "base64"); f(d); acc[k].data = d.toString("base64"); return acc; };

test("real launches pass, with the share of the supply each pool got", async () => {
  for (const c of F) {
    const r = await check(reader(c.acc), c.mint);
    assert.equal(r.ok, true, JSON.stringify(r.tests));
    assert.deepEqual(Object.fromEntries(r.pools.map((p) => [p.quote, Math.round(p.supplyPct)])), c.shares);
  }
});
test("liquidity that isn't fully locked fails", async () => {
  const c = F[0], k = Object.keys(QUOTES).map((q) => poolOf(c.mint, QUOTES[q])).find((x) => c.acc[x]);
  const r = await check(reader(edit(c, k, (d) => { d[552] ^= 1; })), c.mint);
  assert.equal(r.ok, false);
  assert.equal(r.tests["all liquidity is locked for good"], false);
  assert.equal(r.tests["nobody can mint more"], true);
});
test("a mint or freeze authority fails", async () => {
  const c = F[0], run = async (at) => (await check(reader(edit(c, c.mint, (d) => d.writeUInt32LE(1, at))), c.mint)).tests;
  assert.equal((await run(0))["nobody can mint more"], false);
  assert.equal((await run(46))["nobody can freeze a wallet"], false);
});
test("a name that can still change fails", async () => {
  const c = F[0], k = metadataOf(c.mint), b = Buffer.from(c.acc[k].data, "base64");
  let at = -1;
  for (let i = 65; i < b.length && at < 0; i++) if (b[i] === 0) { b[i] = 1; const m = decodeMetadata(b); if (m?.mutable && m.name === c.name) at = i; b[i] = 0; }
  assert.ok(at > 0);
  const r = await check(reader(edit(c, k, (d) => { d[at] = 1; })), c.mint);
  assert.equal(r.tests["name, ticker and picture link can't change"], false);
});
test("a coin that isn't there fails", async () => {
  const r = await check(reader({}), F[0].mint);
  assert.equal(r.ok, false);
  assert.equal(r.pools.length, 0);
});
