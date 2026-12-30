// draws.mjs — how GIWAdex events pick their winners. The site and its server use these same rules.
import { createHash } from "node:crypto";
export const sha256 = (s) => createHash("sha256").update(s).digest("hex");

// ---------- New Year Wish Tiles: 10 winners ----------
// The seed is the hash of the first Solana block at or after DRAW_AT. Nobody chooses it, and nobody knows it before that moment.
export const WISH = { DRAW_AT: "2027-01-02T00:00:00Z", WINNERS: 10 };
/// every entry (a tile number), ranked by sha256(seed + "|" + number), low first
export const drawOrder = (seed, entries) => [...new Set(entries.map(Number))].map((n) => [sha256(`${seed}|${n}`), n]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1])).map((x) => x[1]);
export const winners = (seed, entries, places = WISH.WINNERS) => drawOrder(seed, entries).slice(0, places);

// ---------- Giwa Kiln Challenge: a 1 in 10 chance each try ----------
// Before play the server shows sha256(secret). At the end the player's browser adds its own random value (seed), then the secret is
// shown. The server can't change the secret after the fingerprint, and the player can't know it before choosing the seed.
export const KILN = { ODDS: 1000, OF: 10000 };
export const kilnRoll = (secret, seed, run) => parseInt(sha256(`${secret}|${seed}|${run}`).slice(0, 12), 16) % KILN.OF;
export const kilnWin = (roll) => roll < KILN.ODDS;
