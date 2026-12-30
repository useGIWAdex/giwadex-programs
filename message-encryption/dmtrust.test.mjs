// dmtrust.js: the keys this device remembers, a change, the "I compared it" mark, the first proof
import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "./dmtrust.js";

test("the first key is kept; another one, or none, is a change until I accept it", () => {
  assert.equal(T.judge(null, ""), "none"); assert.equal(T.judge(null, "K1"), "first");
  let all = T.keep({}, "me", "c1", "K1", 1); const p = () => T.pinOf(all, "me", "c1");
  assert.equal(T.judge(p(), "K1"), "same"); assert.equal(T.judge(p(), "K2"), "changed"); assert.equal(T.judge(p(), ""), "gone");
  assert.equal(T.keep(all, "me", "c1", "K1", 9), all, "nothing to write when it is the same");
  all = T.mark(all, "me", "c1", "12345 67890"); assert.ok(T.checked(p(), "12345 67890")); assert.ok(!T.checked(p(), "99999 67890"), "the mark is for that number only");
  all = T.keep(all, "me", "c1", "K2", 5); assert.equal(T.judge(p(), "K2"), "same"); assert.deepEqual(p().old, ["K1"]); assert.deepEqual(p().ch, [5]); assert.equal(p().ok, "", "a new key needs a new comparison");
  assert.equal(T.pinOf(all, "other", "c1"), null, "each of my wallets has its own");
  for (let i = 3; i < 9; i++) all = T.keep(all, "me", "c1", "K" + i, i); assert.equal(p().old.length, T.OLD_MAX);
});

test("a conversation key without a proof is suspect only after the first one that had it", () => {
  let all = T.keep({}, "me", "c1", "K1", 1); const p = () => T.pinOf(all, "me", "c1");
  assert.equal(T.suspect(p(), 2, false), false, "before proofs existed nothing can be said");
  all = T.firstProof(all, "me", "c1", 3); all = T.firstProof(all, "me", "c1", 7); assert.equal(p().e0, 3);
  assert.equal(T.suspect(p(), 2, false), false); assert.equal(T.suspect(p(), 4, false), true); assert.equal(T.suspect(p(), 4, true), false);
});

test("the list stays small", () => { let all = {}; for (let i = 0; i < T.CONV_MAX + 5; i++) all = T.keep(all, "me", "c" + i, "K", i); assert.equal(Object.keys(all.me).length, T.CONV_MAX); assert.ok(all.me["c" + (T.CONV_MAX + 4)]); assert.ok(!all.me.c0); });
