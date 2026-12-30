// node verify.mjs — reads the race program from both chains and compares it with the files in bin/
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const PROGRAM = "Eshtt4oPhzcxeTTy9nPuAQVZw6Uyv1K2ZtYhqowRfCbk", A = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const sha = (b) => createHash("sha256").update(b).digest("hex");
const b58 = (b) => { let n = BigInt("0x" + b.toString("hex")), s = ""; while (n) { s = A[Number(n % 58n)] + s; n /= 58n; } return s; };
async function account(url, key) {
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getAccountInfo", params: [key, { encoding: "base64" }] }) });
  const j = await r.json(); if (!j.result?.value) throw new Error(j.error?.message || `${key} not found`);
  return Buffer.from(j.result.value.data[0], "base64");
}
let ok = true;
for (const [chain, url, file] of [["Solana", "https://api.mainnet-beta.solana.com", "race-v3.so"], ["Solana Classic", "https://solanaclassic.io/rpc", "race-v2.so"]]) {
  const want = readFileSync(new URL(`./bin/${file}`, import.meta.url));
  const data = await account(url, b58((await account(url, PROGRAM)).subarray(4, 36))); // program → its program data account
  const live = data.subarray(45), same = live.subarray(0, want.length).equals(want) && live.subarray(want.length).every((x) => x === 0), frozen = data[12] === 0;
  if (!same || !frozen) ok = false;
  console.log(`${chain}: ${same ? "same as" : "DIFFERENT from"} bin/${file} · ${frozen ? "no upgrade authority" : "still upgradeable"} · sha256 ${sha(want)}`);
}
process.exit(ok ? 0 : 1);
