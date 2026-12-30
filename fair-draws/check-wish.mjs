// node check-wish.mjs — repeats the New Year Wish Tiles draw from public data and compares it with the published winners
import { WISH, winners } from "./draws.mjs";
import { firstBlockAt } from "./block-at.mjs";
const RPC = process.env.SOLANA_RPC || "https://api.mainnet-beta.solana.com", wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function rpc(method, params) {
  for (let i = 0; ; i++) {
    const r = await fetch(RPC, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) }), j = await r.json().catch(() => ({}));
    if (r.ok && !j.error) return j.result;
    if (i >= 6) throw new Error(`${method}: ${j.error?.message || "HTTP " + r.status}`);
    await wait(1500 * (i + 1));
  }
}
const s = await (await fetch("https://giwadex.com/api/event?wish=state")).json(), d = s.draw;
if (!d) { console.log(`Not drawn yet. The seed is the first Solana block at or after ${WISH.DRAW_AT}. ${s.entered} of ${s.total} wishes have entered so far.`); process.exit(0); }
const b = await firstBlockAt(rpc, Date.parse(WISH.DRAW_AT) / 1000), mine = winners(b.blockhash, d.ns, s.places);
const line = (what, ok) => console.log(`${ok ? "same     " : "DIFFERENT"}  ${what}`), okB = b.blockhash === d.seed && b.slot === d.slot, okW = JSON.stringify(mine) === JSON.stringify(d.won);
line(`seed: block ${b.slot}, ${b.blockhash}`, okB);
line(`winners from ${d.ns.length} entries: ${mine.map((n) => "#" + String(n).padStart(4, "0")).join(" ")}`, okW);
if (d.left?.length) console.log(`left out because their words were hidden: ${d.left.join(", ")}`);
process.exit(okB && okW ? 0 : 1);
