// solana.mjs — the few Solana address helpers the check needs, with nothing to install
import { createHash } from "node:crypto";
const A = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
export function b58d(s) { let n = 0n; for (const c of s) { const i = A.indexOf(c); if (i < 0) throw new Error("b58"); n = n * 58n + BigInt(i); } const out = []; while (n > 0n) { out.unshift(Number(n & 255n)); n >>= 8n; } for (const c of s) { if (c !== "1") break; out.unshift(0); } return Uint8Array.from(out); }
export function b58e(b) { let n = 0n; for (const x of b) n = (n << 8n) + BigInt(x); let s = ""; while (n > 0n) { s = A[Number(n % 58n)] + s; n /= 58n; } for (const x of b) { if (x !== 0) break; s = "1" + s; } return s; }
const P = 2n ** 255n - 19n;
const pw = (b, e) => { let r = 1n; b %= P; while (e > 0n) { if (e & 1n) r = (r * b) % P; b = (b * b) % P; e >>= 1n; } return r; };
const D = (((-121665n * pw(121666n, P - 2n)) % P) + P) % P;
// a 32-byte value is a valid ed25519 point when y < p and x² = (y² − 1)/(d·y² + 1) has a square root
export function onCurve(b) { let y = 0n; for (let i = 31; i >= 0; i--) y = (y << 8n) + BigInt(i === 31 ? b[i] & 127 : b[i]); if (y >= P) return false; const y2 = (y * y) % P, x2 = (((y2 - 1n + P) % P) * pw((D * y2 + 1n) % P, P - 2n)) % P; return x2 === 0n || pw(x2, (P - 1n) / 2n) === 1n; }
/// a program-derived address of seeds (strings are UTF-8, others raw bytes) under a program
export function pda(seeds, prog) {
  const ss = seeds.map((x) => (typeof x === "string" ? Buffer.from(x) : x)), pid = b58d(prog);
  for (let bump = 255; bump >= 0; bump--) { const h = createHash("sha256"); ss.forEach((x) => h.update(x)); h.update(Uint8Array.of(bump)); h.update(pid); h.update(Buffer.from("ProgramDerivedAddress")); const d = h.digest(); if (!onCurve(d)) return b58e(d); }
  throw new Error("no pda");
}
