// npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import * as K from "./dmcrypto.js";

const A = "11111111111111111111111111111111", B = "So11111111111111111111111111111111111111112"; // any two addresses

test("keys: one signature gives the same key on every device; a different wallet or signature doesn't", async () => {
  const sig = K.rand(64), a1 = await K.keysOf(await K.seedOf(sig, A)), a2 = await K.keysOf(await K.seedOf(sig, A));
  assert.equal(K.b64.to(a1.pk), K.b64.to(a2.pk)); assert.equal(a1.pk.length, K.PK_LEN); assert.ok(K.pkOk(K.b64.to(a1.pk)));
  assert.notEqual(K.b64.to((await K.keysOf(await K.seedOf(sig, B))).pk), K.b64.to(a1.pk));
  assert.notEqual(K.b64.to((await K.keysOf(await K.seedOf(K.rand(64), A))).pk), K.b64.to(a1.pk));
  assert.match(K.KEYMSG(A), /giwadex\.com/); assert.ok(K.KEYMSG(A).includes(A)); assert.equal(K.KEYMSG(A), K.KEYMSG(A));
});

test("a message opens only with its key, conversation, epoch and side — any change fails", async () => {
  const a = await K.keysOf(K.rand(32)), b = await K.keysOf(K.rand(32)), x = await K.keysOf(K.rand(32)), { ck, kid } = K.newConvKey();
  const wa = await K.wrapFor(a.pk, ck, "c1", 1), wb = await K.wrapFor(b.pk, ck, "c1", 1);
  assert.ok(K.wrapOk(wa) && K.wrapOk(wb));
  assert.deepEqual([...(await K.unwrap(wa, a, "c1", 1))], [...ck]); assert.deepEqual([...(await K.unwrap(wb, b, "c1", 1))], [...ck]);
  await assert.rejects(K.unwrap(wa, x, "c1", 1)); await assert.rejects(K.unwrap(wa, a, "c2", 1)); await assert.rejects(K.unwrap(wa, a, "c1", 2));
  const enc = await K.encMsg(ck, { x: "안녕 — gm" }, { cid: "c1", e: 1, kid, side: "a" });
  assert.ok(K.encOk(enc)); assert.deepEqual(await K.decMsg(ck, enc, { cid: "c1", side: "a" }), { x: "안녕 — gm" });
  assert.deepEqual(await K.decMsg(ck, await K.encMsg(ck, { s: "gm" }, { cid: "c1", e: 1, kid, side: "b" }), { cid: "c1", side: "b" }), { s: "gm" });
  await assert.rejects(K.decMsg(ck, enc, { cid: "c1", side: "b" }));       // moved to the other side
  await assert.rejects(K.decMsg(ck, enc, { cid: "c9", side: "a" }));       // moved to another conversation
  await assert.rejects(K.decMsg(K.rand(32), enc, { cid: "c1", side: "a" }));
  const c = K.b64.from(enc.c); c[3] ^= 1; await assert.rejects(K.decMsg(ck, { ...enc, c: K.b64.to(c) }, { cid: "c1", side: "a" }));
  const big = await K.encMsg(ck, { x: "😀".repeat(500) }, { cid: "c1", e: 1, kid, side: "a" }); assert.ok(K.encOk(big), "the longest message fits");
});

test("a conversation key carries its maker's proof: both sides accept it, nobody else can make one", async () => {
  const a = await K.keysOf(K.rand(32)), b = await K.keysOf(K.rand(32)), srv = await K.keysOf(K.rand(32)), { ck, kid } = K.newConvKey(), v = { cid: "c1", e: 3, kid, by: "a" };
  const au = await K.authConv(a, b.pk, ck, v); assert.ok(K.proofOk(au));
  assert.equal(await K.authOk(b, a.pk, ck, v, au), true); assert.equal(await K.authOk(a, b.pk, ck, v, au), true, "the maker reads its own on another device");
  for (const [w, c, x] of [["another key", K.rand(32), v], ["another epoch", ck, { ...v, e: 4 }], ["another conversation", ck, { ...v, cid: "c2" }], ["another id", ck, { ...v, kid: "zzzzzzzz" }], ["the other side's name", ck, { ...v, by: "b" }]]) assert.equal(await K.authOk(b, a.pk, c, x, au), false, w);
  // the server knows both public keys but no secret: whatever it signs with its own key fails on both screens
  for (const p of [await K.authConv(srv, b.pk, ck, v), await K.authConv(srv, a.pk, ck, v), "", undefined, "A".repeat(43) + "="]) { assert.equal(await K.authOk(b, a.pk, ck, v, p), false); assert.equal(await K.authOk(a, b.pk, ck, v, p), false); }
});

test("the safety number: the same on both screens, different when either key was swapped", async () => {
  const a = await K.keysOf(K.rand(32)), b = await K.keysOf(K.rand(32)), m = await K.keysOf(K.rand(32)), n = await K.safetyNumber(a.pk, b.pk, "c1");
  assert.equal(n.length, 12); assert.ok(n.every((x) => /^\d{5}$/.test(x))); assert.deepEqual(await K.safetyNumber(b.pk, a.pk, "c1"), n);
  assert.notDeepEqual(await K.safetyNumber(a.pk, m.pk, "c1"), n); assert.notDeepEqual(await K.safetyNumber(m.pk, b.pk, "c1"), n); assert.notDeepEqual(await K.safetyNumber(a.pk, b.pk, "c2"), n);
});
