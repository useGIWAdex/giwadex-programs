// node check.mjs <coin address> — checks a coin launched on GIWAdex's own launchpad against Solana. Nothing is asked of giwadex.com.
import { check } from "./lock.mjs";
const RPC = process.env.SOLANA_RPC || "https://api.mainnet-beta.solana.com", mint = process.argv[2];
if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(mint || "")) { console.log("usage: node check.mjs <coin address>"); process.exit(2); }

async function accounts(list) {
  const body = { jsonrpc: "2.0", id: 1, method: "getMultipleAccounts", params: [list, { encoding: "base64", commitment: "finalized" }] };
  const r = await fetch(RPC, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }), j = await r.json();
  if (!j.result) throw new Error(j.error?.message || "HTTP " + r.status);
  return j.result.value.map((a) => a && { owner: a.owner, data: Buffer.from(a.data[0], "base64") });
}

const r = await check(accounts, mint);
console.log(`${r.name ? `${r.name} ($${r.symbol})` : "Unknown coin"}  ${mint}\n`);
for (const [what, ok] of Object.entries(r.tests)) console.log(`${ok ? "yes" : "NO "}  ${what}`);
if (r.pools.length) console.log("");
for (const p of r.pools) {
  const pct = Number((p.locked * 1000000n) / (p.liquidity || 1n)) / 10000;
  console.log(`${p.quote} pool ${p.address}\n     ${pct.toFixed(2)}% of its liquidity is locked. It stands for ${p.supplyPct.toFixed(2)}% of the supply at the opening price.`);
}
process.exit(r.ok ? 0 : 1);
