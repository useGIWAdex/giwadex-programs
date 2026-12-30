// node check-kiln.mjs <fingerprint> <secret> <your value> <try id> — the four values under "Check the draw" after a Kiln Challenge try
import { sha256, kilnRoll, kilnWin, KILN } from "./draws.mjs";
const [print, secret, seed, run] = process.argv.slice(2);
if (!run) { console.log("usage: node check-kiln.mjs <fingerprint> <secret> <your value> <try id>"); process.exit(2); }
const ok = sha256(secret) === print.toLowerCase(), roll = kilnRoll(secret, seed, run);
console.log(`${ok ? "same     " : "DIFFERENT"}  the secret matches the fingerprint shown before play`);
console.log(`number: ${roll} of ${KILN.OF}, a win is under ${KILN.ODDS} → ${kilnWin(roll) ? "win" : "no win"}`);
process.exit(ok ? 0 : 1);
