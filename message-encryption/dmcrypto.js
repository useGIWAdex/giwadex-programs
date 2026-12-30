// dmcrypto.js — end-to-end encryption for GIWAdex 1:1 messages.
// Runs in the browser (and in node for the tests). Once both sides turn it on, the server stores ciphertext only. The one time a
// conversation's keys leave a device is when a participant reports the conversation (see README).
//   my key      one wallet signature over KEYMSG(w) → HKDF-SHA256 → a 32-byte seed → X-Wing (ML-KEM-768 + X25519,
//               draft-connolly-cfrg-xwing-kem; vendor/pq2.js = @noble/post-quantum 0.8.0) key pair. The seed stays on this device
//               (localStorage gw.dm.k); the public key (1216 bytes) is stored on the server (dmk/<w>). A wallet that signs the same
//               text the same way gets the same key on every device.
//   a conversation key   a random AES-256 key per conversation and epoch, wrapped for each side's public key:
//               X-Wing encapsulate → HKDF(shared secret) → AES-GCM over the key (bound to cid · epoch · the key's fingerprint)
//   a message   AES-GCM with the conversation key, a fresh 12-byte nonce, bound to cid · epoch · key id · the sender's side
//               (the server can't move a message to the other side or into another conversation without it failing to open)
//   the proof on a conversation key   HMAC under a secret only the two sides can work out (X25519 between their keys), so a
//               conversation key slipped in by the server is refused (authConv / authOk)
//   the safety number   60 digits from both public keys: the same on both screens only when nobody swapped a key (safetyNumber)
// Nothing here talks to the network.
const te = new TextEncoder(), td = new TextDecoder();
const subtle = () => globalThis.crypto.subtle;
let PQ = null;
const lib = async () => (PQ = PQ || (await import("./vendor/pq2.js")));
const pq = async () => (await lib()).xwing;

export const PK_LEN = 1216, CT_LEN = 1120;
export const b64 = {
  to(u8) { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s); },
  from(s) { const b = atob(String(s || "")); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; },
};
const url = (s) => s.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const rand = (n) => globalThis.crypto.getRandomValues(new Uint8Array(n));

/// the text a wallet signs once to make its message key (fixed — the same text gives the same key on every device)
export const KEYMSG = (w) => `GIWAdex Messages — create my message key\nWallet: ${w}\nVersion: 1\nThis makes the key that encrypts my 1:1 messages on giwadex.com. Sign it only on giwadex.com. It costs nothing and moves nothing.`;

async function hkdf(ikm, salt, info, len = 32) {
  const k = await subtle().importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await subtle().deriveBits({ name: "HKDF", hash: "SHA-256", salt: te.encode(salt), info: te.encode(info) }, k, len * 8));
}
/// signature (64 bytes) → the 32-byte seed of this wallet's key
export const seedOf = (sig, w) => hkdf(sig, "giwadex-dm-key-v1", "xwing-seed|" + w);
/// seed → { pk: Uint8Array(1216), sk: Uint8Array(32) }
export async function keysOf(seed) { const x = await pq(); const k = x.keygen(seed); return { pk: k.publicKey, sk: k.secretKey }; }
/// a public key's fingerprint (the same on the server: base64url of the first 12 bytes of its SHA-256)
export async function fpOf(pk) { return url(b64.to(new Uint8Array(await subtle().digest("SHA-256", pk)).subarray(0, 12))); }

const gcmKey = (raw, use) => subtle().importKey("raw", raw, "AES-GCM", false, use);
async function seal(raw, plain, aad) { const n = rand(12); const c = new Uint8Array(await subtle().encrypt({ name: "AES-GCM", iv: n, additionalData: te.encode(aad) }, await gcmKey(raw, ["encrypt"]), plain)); return { n: b64.to(n), c: b64.to(c) }; }
async function open(raw, n, c, aad) { return new Uint8Array(await subtle().decrypt({ name: "AES-GCM", iv: b64.from(n), additionalData: te.encode(aad) }, await gcmKey(raw, ["decrypt"]), b64.from(c))); }

/// a new conversation key + its id
export const newConvKey = () => ({ ck: rand(32), kid: url(b64.to(rand(6))) });
/// wrap a conversation key for one public key → { c (X-Wing ciphertext), n, w }
export async function wrapFor(pkRaw, ck, cid, e) {
  const x = await pq(), fp = await fpOf(pkRaw), { cipherText, sharedSecret } = x.encapsulate(pkRaw);
  const wk = await hkdf(sharedSecret, "giwadex-dm-wrap-v1", `${cid}|${e}|${fp}`), s = await seal(wk, ck, `gwdm-wrap|${cid}|${e}|${fp}`);
  return { c: b64.to(cipherText), n: s.n, w: s.c };
}
/// open a wrap with my keys → the conversation key (Uint8Array 32), or throws
export async function unwrap(wrap, my, cid, e) {
  const x = await pq(), fp = await fpOf(my.pk), ss = x.decapsulate(b64.from(wrap.c), my.sk);
  const wk = await hkdf(ss, "giwadex-dm-wrap-v1", `${cid}|${e}|${fp}`); return open(wk, wrap.n, wrap.w, `gwdm-wrap|${cid}|${e}|${fp}`);
}
// ---------- who made a conversation key ----------
// A wrap needs only a public key, so anyone (the server too) could make one. Every new conversation key therefore carries a proof:
// an HMAC under a key both sides derive from X25519(my secret, their public) — X-Wing's own X25519 halves (the draft's
// expandDecapsulationKey: SHAKE256(seed, 96) = 64 bytes ML-KEM ‖ 32 bytes X25519; the public key ends with the X25519 half).
async function authKey(my, theirPk, cid) {
  const { x25519, shake256 } = await lib(), sk = shake256(my.sk, { dkLen: 96 }).subarray(64), ss = x25519.getSharedSecret(sk, theirPk.subarray(PK_LEN - 32));
  const h = async (pk) => b64.to(new Uint8Array(await subtle().digest("SHA-256", pk))), pair = [await h(my.pk), await h(theirPk)].sort().join("|"), raw = await hkdf(ss, "giwadex-dm-auth-v1", `${cid}|${pair}`);
  return subtle().importKey("raw", raw, { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}
const authMsg = (ck, { cid, e, kid, by }) => { const h = te.encode(`gwdm-auth|${cid}|${e}|${kid}|${by}|`), m = new Uint8Array(h.length + ck.length); m.set(h); m.set(ck, h.length); return m; };
/// the proof for a conversation key I made (by = my side) → base64
export const authConv = async (my, theirPk, ck, v) => b64.to(new Uint8Array(await subtle().sign("HMAC", await authKey(my, theirPk, v.cid), authMsg(ck, v))));
/// was this conversation key made by one of the two of us?
export async function authOk(my, theirPk, ck, v, proof) {
  if (!proofOk(proof) || (v.by !== "a" && v.by !== "b")) return false;
  try { return await subtle().verify("HMAC", await authKey(my, theirPk, v.cid), b64.from(proof), authMsg(ck, v)); } catch { return false; }
}
export const proofOk = (s) => /^[A-Za-z0-9+/]{43}=$/.test(String(s || ""));

/// the safety number of a conversation: 12 groups of 5 digits, the same for both sides (SHA-512 over the two public keys, in order)
export async function safetyNumber(pk1, pk2, cid) {
  const [x, y] = [b64.to(pk1), b64.to(pk2)].sort(), d = new Uint8Array(await subtle().digest("SHA-512", te.encode(`giwadex-safety-v1|${cid}|${x}|${y}`)));
  return Array.from({ length: 12 }, (_, i) => { let n = 0; for (let j = 0; j < 5; j++) n = n * 256 + d[i * 5 + j]; return String(n % 100000).padStart(5, "0"); });
}

const msgAad = (cid, e, kid, side) => `gwdm1|${cid}|${e}|${kid}|${side}`;
/// a message body { x } or { s } → enc { e, k, n, c }
export async function encMsg(ck, body, { cid, e, kid, side }) { const s = await seal(ck, te.encode(JSON.stringify(body)), msgAad(cid, e, kid, side)); return { e, k: kid, n: s.n, c: s.c }; }
/// enc → { x } or { s } (throws when it doesn't open: wrong key, changed, moved)
export async function decMsg(ck, enc, { cid, side }) {
  const j = JSON.parse(td.decode(await open(ck, enc.n, enc.c, msgAad(cid, enc.e, enc.k, side))));
  return j && typeof j.s === "string" ? { s: j.s } : { x: String((j && j.x) || "") };
}
export const ENC = { MAX_C: 3000, EPOCHS: 16 };
/// the shape the server accepts (it can't read it; only sizes and forms)
export const encOk = (v) => !!v && Number.isInteger(v.e) && v.e >= 1 && v.e < 1e6 && /^[A-Za-z0-9_-]{8}$/.test(String(v.k || ""))
  && /^[A-Za-z0-9+/]{16}$/.test(String(v.n || "")) && typeof v.c === "string" && v.c.length >= 24 && v.c.length <= ENC.MAX_C && /^[A-Za-z0-9+/]+=*$/.test(v.c);
export const wrapOk = (v) => !!v && /^[A-Za-z0-9+/]+=*$/.test(String(v.c || "")) && String(v.c).length === 1496 && /^[A-Za-z0-9+/]{16}$/.test(String(v.n || "")) && /^[A-Za-z0-9+/]{64}$/.test(String(v.w || ""));
export const pkOk = (s) => typeof s === "string" && s.length === 1624 && /^[A-Za-z0-9+/]+=*$/.test(s);
export const fpOk = (s) => /^[A-Za-z0-9_-]{16}$/.test(String(s || ""));
